# Project Brief — Singapore "Right Now" App

_Last updated: 2 Dec 2026_

## In one sentence

A web app for anyone in Singapore that answers one question: **"What's it like where I'm going, right now?"** Pick a place and see live weather, buses, taxis, parking and traffic there on a single screen.

## Why this exists

This is a **learning project**. The goal is to build something real and polished on top of live public APIs: maps, real-time data, combining several feeds into one view. Success means it was built well and you learned from it, not that a group of users depends on it.

## Decisions so far

| # | Decision | Choice |
|---|---|---|
| 1 | Route planner, or "how should I go right now?" advisor? | Advisor. No routing engine. |
| 2 | Weather prediction | Current readings shown as **fact**, the 2-hour area forecast shown as a **hint**. Labelled differently in the app. No home-made rain prediction. |
| 3 | How people use it | They open it themselves: a mobile web app saved to the home screen. Notifications are out of scope for now. |
| 4 | Who it's for | Everyone, with **one question on the home screen** (above). Groups with special needs get filters, e.g. "accessible buses only". |
| 5 | Purpose | Personal learning project. |

## Ideas that were tested and dropped

- **"When to leave," with yourself as the first user (Bedok to NUS, bus 196).** Dropped because knowing more in advance wouldn't have changed what you did ("I mostly just get wet"). Your own commute is not the reason this app exists.
- **Taxi as the bad-weather fallback for long trips.** Bedok to NUS by taxi is too expensive to be a realistic daily option.
- **A home screen that's just a map with every layer switched on.** This is the main risk to the project. Every feature has to help answer the one question above.

## Data sources

| Source | Gives | Refresh | Locations | Status |
|---|---|---|---|---|
| arrivelah2.busrouter.sg `?id=<stopCode>` | Next buses at a stop: `load`, `feature` (WAB = wheelchair accessible), `type`, `duration_ms`, bus lat/lng | Live | Bus GPS when tracked (`monitored`) | ✅ Fields checked |
| HDB Carpark Availability (`/v1/transport/carpark-availability`) | `carpark_number`, `lots_available`, `total_lots` by `lot_type` (C/Y/H) | ~1 min | ❌ None | ✅ Fields checked |
| Traffic Images (`/v1/transport/traffic-images`) | Camera JPG URL, `camera_id` | Live | ✅ lat/lng | ✅ Fields checked |
| Taxi Availability (LTA) | Probably the positions of free taxis | Live | Probably | ⚠️ Not checked |
| Rainfall (NEA) | Readings per weather station | 5 min | Probably station coordinates | ⚠️ Not checked |
| Flood Alerts (PUB) | Live flood alert events | Live | ? | ⚠️ Not checked |
| Lightning Observation (NEA) | Lightning strikes, ~200 m–2 km accuracy | 2 min, a few minutes' delay | ? | ⚠️ Not checked |
| 2-hour Weather Forecast (NEA) | Forecast per area | ~30 min | Area centre points | ⚠️ Not yet added: confirm it exists on data.gov.sg |

## What you still need to find out

### Missing pieces in the data (these could block the idea)
1. **Where carparks are.** Availability only gives carpark numbers. You need HDB's *Carpark Information* dataset (addresses and coordinates). Its coordinates may be in SVY21, Singapore's local grid, which you'd convert to normal latitude/longitude.
2. **Where bus stops are.** arrivelah2 needs a stop code, so "buses near this place" needs a list of all stops with coordinates. Check whether busrouter.sg publishes one; otherwise use LTA DataMall's BusStops, which needs a free API key.
3. **Turning typed places into coordinates.** Users type "NUS" or a postal code, so you need a geocoder. OneMap's search API is the obvious choice to check.
4. **Exact fields and coordinates** for taxi, rainfall, flood and lightning: call each endpoint once and save a sample response.

### Reliability and limits
5. **arrivelah2 is community-run, not an official LTA service.** Check whether it works from a browser without CORS errors, and whether it has rate limits or ever goes down. The official alternative is LTA DataMall, which needs an API key and a small backend to keep the key hidden.
6. **data.gov.sg rate limits and API keys.** Check current limits and whether a key is now needed for regular use.
7. **Traffic camera image URLs.** Check whether they expire, and how far a typical place is from the nearest camera.

### Design questions
8. **What "near" means.** Choose a radius for each feed (for example: bus stops 400 m, carparks 500 m, lightning 5 km, taxis 1 km) and check with real places that it gives sensible results.
9. **What happens with no data.** A place may have no carpark, a camera that's offline, or a stale feed. Decide how the screen shows that honestly.
10. **What you want to learn.** Choose 1–3 skills to focus on (for example: mapping, real-time updates, a mobile-first UI, deployment). That tells you where to spend effort.

## Findings from live checks (2 Dec 2026)

Tested with real calls around 12:50pm SGT.

| Check | Result |
|---|---|
| **Taxi Availability** `api.data.gov.sg/v1/transport/taxi-availability` | ✅ GeoJSON MultiPoint, one [lng, lat] per free taxi (5,040 at test time). Gives `taxi_count` and `timestamp`. No taxi IDs, so you count them, not track them. |
| **Rainfall** `api-open.data.gov.sg/v2/real-time/api/rainfall` | ✅ 87 stations, each with `latitude`/`longitude`. Readings are **mm over 5 minutes** per `stationId`. |
| **2-hour forecast** `api-open.data.gov.sg/v2/real-time/api/two-hr-forecast` | ✅ Exists. 47 areas with label coordinates, text forecast per area (e.g. "Partly Cloudy (Day)") and a `valid_period`. Pick the nearest area to a place. |
| **Lightning** `api-open.data.gov.sg/v2/real-time/api/weather?api=lightning` | ⚠️ Works, but `readings` was **empty** (no lightning at test time) and the docs don't list the fields. Wait for a storm and save a response, or download "API Specs" from the dataset page. The docs mention cloud-to-ground ("G") vs cloud-to-cloud ("C"). |
| **Flood alerts** `api-open.data.gov.sg/v2/real-time/api/weather/flood-alerts` | ⚠️ Same as lightning: works, empty `readings`, fields not documented. Has a `paginationToken`. |
| **Carpark locations**, HDB Carpark Information (`resource_id=d_23f946fa557947f93a8043bbef41dd09`) | ✅ 2,276 carparks with `address` and `x_coord`/`y_coord` in **SVY21** (convert to lat/lng, e.g. with the `svy21` or `proj4` npm package). Also has free parking, night parking and gantry height. **2,000 of the 2,010 live carparks match by `car_park_no`**. Download the dataset once and store it, since it rarely changes. |
| **Bus stop locations** `data.busrouter.sg/v1/stops.min.json` | ✅ 5,210 stops, format `{code: [lng, lat, name, road]}`, about 310 KB. Bundle it with the app; no LTA key needed. |
| **OneMap search** | ❌ Returned `Unauthorized` without a token. Probably needs a (free) OneMap account token now. Check the docs in a browser. **Workaround for v1:** search the 5,210 bus stop names and roads offline, plus tap on a map. |
| **CORS (can a browser call it directly?)** | ✅ arrivelah2 (`Access-Control-Allow-Origin: *`, cached 15 s), data.gov.sg v1 and v2 all allow it. **No backend needed for v1.** |
| **data.gov.sg rate limits** | **6 requests per 10 s without a key** (12 with a dev key, 30 with a prod key). Confirmed by test: the 7th call returned HTTP 429. That 429 reply **lacks the CORS header**, so in a browser it shows up as a vague "Failed to fetch". The app queues v2 calls 1.7 s apart and retries after 20 s. Get a free key before sharing the app. |
| **Traffic cameras today** | Only **8 cameras** were reporting at test time, so the "nearest" one can be 7–14 km away. The app shows the count and flags far cameras. |
| **Traffic camera images** | Image URLs are on `images.data.gov.sg`. Not yet checked whether they expire, so always use the latest URL from the API. |

**What this means for the plan:** nothing blocks the idea. Every feed has coordinates or can be matched to them, and all of them can be called directly from the browser. Open items: lightning and flood field shapes, and the OneMap token.

## Suggested first version

1. Pick a place (current location, map tap or search).
2. One screen with these cards: **Weather now** (rain, lightning, flood) · **Forecast hint** · **Buses** at the nearest 1–2 stops (load and accessibility shown) · **Taxis nearby** · **Carparks nearby** · **Nearest traffic camera**.
3. An "Updated X min ago" label on every card.
4. Filter: accessible buses only.

**Status (2 Dec 2026):** version 1 is built (React + Vite, `npm run dev`), with all four parts above. Still to do:
- **Lightning and flood:** save a real response on a stormy afternoon, then decode the locations.
- **Home-screen install:** add a web manifest.
- **"Me" button:** test it on a phone. Geolocation needs HTTPS, so it won't work over `http://<LAN IP>`; deploy the app or use an HTTPS tunnel.
- **Place search:** search covers bus stops and roads only; add OneMap once you have a token.
- **Data refresh:** re-run `npm run data` every few months to update bus stops and carparks.
