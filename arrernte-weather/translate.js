// Translation layer: OpenWeather current-weather response -> Arrernte terms.
// All matching rules live in arrernte-weather.json. This file only reads them.
//
// usage as a module:  import { translate } from './translate.js';
// usage from the CLI: node translate.js sample-openweather.json
// (ES module, because the repo's package.json has "type": "module")

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const data = JSON.parse(readFileSync(new URL('./arrernte-weather.json', import.meta.url), 'utf8'));

const pad = (n) => String(n).padStart(2, '0');

function inRange(value, min, max) {
  // min inclusive, max exclusive, null means unbounded
  return (min == null || value >= min) && (max == null || value < max);
}

function inDegrees(deg, from, to) {
  // from inclusive, to exclusive, wraps past 360
  return from <= to ? deg >= from && deg < to : deg >= from || deg < to;
}

function inSeason(md, from, to) {
  // md, from and to are "MM-DD" strings. Ranges can wrap the new year.
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}

function moonPhase(utcMs) {
  const jd = utcMs / 86400000 + 2440587.5;
  const p = ((jd - 2451550.1) / 29.530588853) % 1;
  return p < 0 ? p + 1 : p;
}

const illumination = (phase) => (1 - Math.cos(2 * Math.PI * phase)) / 2;

function windToKph(speed, unit) {
  if (speed == null) return null;
  if (unit === 'kph') return speed;
  if (unit === 'mph') return speed * 1.609344;
  return speed * 3.6; // OpenWeather metric returns m/s
}

// What the app shows for an item. Uses the fallback when there is no Arrernte term yet.
function view(item, items) {
  if (!item) return null;
  let shown = item;
  if (!item.arrernte && item.fallback_id) {
    shown = items.find((i) => i.id === item.fallback_id) || item;
  }
  return {
    id: item.id,
    english: item.english,
    arrernte: shown.arrernte || null,
    artwork_note: shown.artwork_note || null,
    image: shown.image || null,
    audio: shown.audio || null
  };
}

export function translate(owm, opts = {}) {
  const windUnit = opts.windUnit || 'ms';
  const dt = owm.dt != null ? owm.dt : Math.floor(Date.now() / 1000);
  const utcMs = dt * 1000;

  // Local date at the location
  const local = new Date((dt + (owm.timezone || 0)) * 1000);
  const month = local.getUTCMonth() + 1;
  const md = `${pad(month)}-${pad(local.getUTCDate())}`;

  // Season
  const seasonItem = data.seasons.items.find((i) => i.match && inSeason(md, i.match.from, i.match.to));

  // Moon
  const phase = opts.moonPhase != null ? opts.moonPhase : moonPhase(utcMs);
  const ill = illumination(phase);
  const moonItem = data.moon_phases.items.find(
    (i) => i.match && inRange(ill, i.match.illumination_min, i.match.illumination_max)
  );

  // Temperature: highest matching band wins
  const temp = owm.main ? owm.main.temp : null;
  let tempItem = null;
  if (temp != null) {
    const hits = data.temperature.items.filter(
      (i) =>
        i.match &&
        (i.match.above_c == null || temp > i.match.above_c) &&
        (i.match.up_to_c == null || temp <= i.match.up_to_c)
    );
    hits.sort((a, b) => (b.match.above_c ?? -Infinity) - (a.match.above_c ?? -Infinity));
    tempItem = hits[0] || null;
  }

  // Wind
  const w = owm.wind || {};
  const speedKph = windToKph(w.speed, windUnit);
  const gustKph = windToKph(w.gust, windUnit);
  const speedItem =
    speedKph == null
      ? null
      : data.winds.items.find(
          (i) =>
            i.match &&
            i.match.speed_kph_min != null &&
            inRange(speedKph, i.match.speed_kph_min, i.match.speed_kph_max)
        );
  const gustItem =
    gustKph == null
      ? null
      : data.winds.items.find(
          (i) => i.match && i.match.gust_kph_min != null && gustKph >= i.match.gust_kph_min
        );
  const calm = speedItem && speedItem.id === 'calm';
  const dirItem =
    w.deg == null || calm
      ? null
      : data.winds.items.find(
          (i) => i.match && i.match.deg_from != null && inDegrees(w.deg, i.match.deg_from, i.match.deg_to)
        );

  // Conditions
  const wx = (owm.weather && owm.weather[0]) || {};
  const sys = owm.sys || {};
  const isDay = sys.sunrise != null && sys.sunset != null ? dt >= sys.sunrise && dt < sys.sunset : null;
  const condHits = data.conditions.items.filter((i) => {
    const m = i.match;
    if (!m) return false;
    let hit = (m.owm_ids && m.owm_ids.includes(wx.id)) || (m.temp_up_to_c != null && temp != null && temp <= m.temp_up_to_c);
    if (hit && m.daytime != null && isDay != null && m.daytime !== isDay) hit = false;
    return !!hit;
  });

  // Seasonal indicators
  const indicators = data.seasonal_indicators.items.filter((i) => i.match && i.match.months.includes(month));

  return {
    place: owm.name || null,
    local_date: `${local.getUTCFullYear()}-${md}`,
    season: view(seasonItem, data.seasons.items),
    moon: { phase: Number(phase.toFixed(3)), illumination: Number(ill.toFixed(3)), term: view(moonItem, data.moon_phases.items) },
    temperature: { value_c: temp, term: view(tempItem, data.temperature.items) },
    wind: {
      speed_kph: speedKph == null ? null : Math.round(speedKph),
      gust_kph: gustKph == null ? null : Math.round(gustKph),
      deg: w.deg ?? null,
      direction: view(dirItem, data.winds.items),
      speed: view(speedItem, data.winds.items),
      gusty: view(gustItem, data.winds.items)
    },
    condition: view(condHits[0], data.conditions.items),
    also_conditions: condHits.slice(1).map((i) => view(i, data.conditions.items)),
    seasonal_indicators: indicators.map((i) => view(i, data.seasonal_indicators.items)),
    // The English OpenWeather description, so the app can show something when no Arrernte match exists
    openweather: { id: wx.id ?? null, main: wx.main ?? null, description: wx.description ?? null }
  };
}

// Run directly from the command line
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node translate.js <openweather-response.json>');
    process.exit(1);
  }
  const owm = JSON.parse(readFileSync(file, 'utf8'));
  console.log(JSON.stringify(translate(owm), null, 2));
}
