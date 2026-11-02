# Arrernte weather bot: project plan

Draft only. Nothing here has been pushed to GitHub. Each "###" heading is one issue. The three sections are the board columns.

## MVP goal

A person messages the bot on Messenger, shares their location, and gets back a card with:
- today's weather from OpenWeather
- the matching Arrernte terms (season, temperature, condition, moon)
- placeholder artist imagery for the weather
- a seasonal creature or plant image where one matches
- buttons that play the audio for a term

Out of scope for the MVP: wind, Instagram, the approval step between the sheet and the bot, and Meta app review.

---

## Done

### Term list and match rules
- [x] Flatten the Google Sheet into `arrernte-weather.json`
- [x] Add match rules keyed to OpenWeather fields
- [x] Drop Warlpiri for now

### Translation layer (`translate.js`)
- [x] OpenWeather response in, Arrernte terms out
- [x] Tested on a sample payload and edge cases

### Meta app created
- [x] App created with the Messenger use case

---

## Doing

### Put the files in a repo
- [ ] Decide: new repo, or a folder in `weatherapp` (currently a React/Vite app on Heroku)
- [ ] Add `arrernte-weather.json`, `translate.js` and the sample payload
- [ ] Add `.env` to `.gitignore` before anything else

---

## Todo (MVP, in order)

### 1. OpenWeather key and test call
- [ ] Sign up and get a free API key
- [ ] Call current weather with `units=metric` for one location and compare the response with the sample payload
- [ ] Run it through `translate.js` by hand

### 2. `/v1/weather` route with one hour cache
- [ ] Express route taking `lat` and `lon`
- [ ] Cache keyed by lat and lon rounded to 2 decimals, expiring after 1 hour
- [ ] Return the output of `translate()`
- [ ] Add `/v1/terms` returning the JSON as is
- [ ] Check it in a browser, with no Meta involved

### 3. Messenger Page and token
- [ ] Create or choose an unpublished test Facebook Page
- [ ] Connect it in the Messenger API settings and generate the Page access token
- [ ] Copy the App secret from App settings, Basic
- [ ] Choose a verify token
- [ ] Put all three in `.env`

### 4. Webhook live through ngrok
- [ ] Install ngrok and claim the free static domain
- [ ] Add `GET /webhook` (verification) and `POST /webhook` (messages)
- [ ] Register the ngrok URL in Meta and subscribe to `messages` and `messaging_postbacks`
- [ ] Add the Indigemoji team as testers in App roles, so they can message the Page

### 5. Echo bot
- [ ] Message the Page and get the same text back
- [ ] Proves the pipeline works end to end

### 6. Location flow
- [ ] Bot asks for a location when someone says hello
- [ ] Accept a shared location pin (the webhook sends coordinates)
- [ ] Accept typed text and turn it into coordinates with OpenWeather's geocoding API
- [ ] Say something friendly when the place can't be found

### 7. Weather card
- [ ] Messenger generic template: image, title, subtitle, up to 3 buttons (title and subtitle are limited to about 80 characters each)
- [ ] Title: the main Arrernte condition. Subtitle: English, temperature and season
- [ ] Image: placeholder for the matched condition
- [ ] Follow-up message with the season and moon terms if they don't fit

### 8. Audio buttons
- [ ] Buttons send a postback naming the term
- [ ] Bot replies with an audio attachment from the term's `audio` URL
- [ ] Say something friendly when the audio is still empty
- [ ] Audio and image URLs must be public https links, so decide where the team uploads files

### 9. Creature and plant imagery
- [ ] Use `seasonal_indicators` for the current month
- [ ] Send one image message for a matching indicator (for example cicadas or baby dingoes)
- [ ] Placeholder images for now

### 10. Team can add audio and images
- [ ] Agree where files live (Drive folder, GitHub, or a bucket)
- [ ] Agree how a URL gets into the JSON (manual for the MVP)
- [ ] Short note for the team on how to add one

---

## Decisions to make

- [ ] Where does the API live: a new repo or inside `weatherapp`?
- [ ] How do sheet edits reach the JSON? Manual export for the MVP, automated later
- [ ] Hosting after ngrok (Railway, Render or Fly.io)
- [ ] OpenWeather code mapping: check which rain and cloud terms should match which codes
- [ ] Mid-March treated as 15 March for the season boundary
- [ ] Which of season, temperature, condition and moon go on the card, and which go in the follow-up

---

## Later (parked)

- Wind direction and speed (the thresholds are placeholders, so it is switched off for the MVP)
- Instagram
- Approval step: sheet change goes to a staging state, an approver confirms, then the bot updates
- Meta app review so the public can message the bot
- Forecast-based terms (slight chance of a shower, sky clearing)
- Moon phase from OpenWeather One Call 3.0 instead of the local calculation
- Time of day terms from sunrise and sunset
- Warlpiri
