// Every network call lives here. Each fetcher returns data in the app's own
// shape — always { lat, lng } for locations — so components never have to
// know that one API says [lng, lat] and another says { latitude, longitude }.

const V1 = 'https://api.data.gov.sg/v1';
const V2 = 'https://api-open.data.gov.sg/v2/real-time/api';

// ---- A tiny cache ---------------------------------------------------------
// Island-wide feeds don't depend on which place you picked, so we keep each
// response for `ttlMs` and hand the same copy to anyone who asks. Storing the
// *promise* (not just the result) means two components asking at the same
// moment share one request instead of firing two.
const cache = new Map();

function cached(key, ttlMs, loader) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.promise;
  const promise = loader().catch((err) => {
    cache.delete(key); // don't remember failures — try again next time
    throw err;
  });
  cache.set(key, { at: Date.now(), promise });
  return promise;
}

async function getJson(url) {
  let res;
  try {
    res = await fetch(url);
  } catch {
    // data.gov.sg's 429 "too many requests" replies lack the CORS header, so
    // the browser hides the real status and fetch() just throws a TypeError.
    throw new Error("Couldn't reach the API (often a rate limit). Retrying shortly");
  }
  if (res.status === 429) throw new Error('Rate limited by the API. Retrying shortly');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ---- A request queue for the v2 weather APIs -------------------------------
// Limit: 6 requests per 10 s without an API key (docs and our test agree).
// Instead of firing all four weather feeds at once, each call waits for its
// turn, 1.7 s apart, so even reloads stay under the limit.
// Think of a single ticket counter: everyone gets served, just not at once.
const V2_GAP_MS = 1700;
let v2Queue = Promise.resolve();
let lastV2 = 0;

function getV2(url) {
  const turn = v2Queue.then(async () => {
    const wait = lastV2 + V2_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastV2 = Date.now();
  });
  v2Queue = turn; // the next caller lines up behind this one
  return turn.then(() => getJson(url));
}

// v2 weather feeds can return several records; pick the newest by datetime
// rather than trusting the order.
const latestRecord = (records = []) =>
  [...records].sort((a, b) => new Date(b.datetime) - new Date(a.datetime))[0];

// ---- Static files made by `npm run data` ----------------------------------
export const loadStops = () => cached('stops', Infinity, () => getJson('/data/stops.json'));
export const loadCarparks = () => cached('carparks', Infinity, () => getJson('/data/carparks.json'));

// ---- Weather: facts --------------------------------------------------------
export const fetchRain = () =>
  cached('rain', 2 * 60_000, async () => {
    const { data } = await getV2(`${V2}/rainfall`);
    const reading = data.readings[0];
    const mmById = new Map(reading.data.map((r) => [r.stationId, r.value]));
    return {
      timestamp: reading.timestamp,
      stations: data.stations.map((s) => ({
        id: s.id,
        name: s.name,
        lat: s.location.latitude,
        lng: s.location.longitude,
        mm: mmById.get(s.id) ?? null, // mm of rain in the last 5 minutes
      })),
    };
  });

// Lightning & flood: we haven't yet seen a non-empty response, so we only
// count readings and keep the raw data. Don't invent field names — see the brief.
const observationFeed = (key, url) => () =>
  cached(key, 2 * 60_000, async () => {
    const { data } = await getV2(url);
    const rec = latestRecord(data.records);
    return {
      timestamp: rec?.updatedTimestamp ?? rec?.datetime ?? null,
      readings: rec?.item?.readings ?? [],
    };
  });

export const fetchLightning = observationFeed('lightning', `${V2}/weather?api=lightning`);
export const fetchFlood = observationFeed('flood', `${V2}/weather/flood-alerts`);

// ---- Weather: hint ---------------------------------------------------------
export const fetchForecast = () =>
  cached('forecast', 10 * 60_000, async () => {
    const { data } = await getV2(`${V2}/two-hr-forecast`);
    const item = data.items[0];
    const textByArea = new Map(item.forecasts.map((f) => [f.area, f.forecast]));
    return {
      timestamp: item.update_timestamp,
      validText: item.valid_period?.text,
      validStart: item.valid_period?.start,
      validEnd: item.valid_period?.end,
      areas: data.area_metadata.map((a) => ({
        name: a.name,
        lat: a.label_location.latitude,
        lng: a.label_location.longitude,
        forecast: textByArea.get(a.name),
      })),
    };
  });

// ---- Transport -------------------------------------------------------------
export const fetchTaxis = () =>
  cached('taxis', 60_000, async () => {
    const json = await getJson(`${V1}/transport/taxi-availability`);
    const f = json.features[0];
    return {
      timestamp: f.properties.timestamp,
      points: f.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })), // note the flip!
    };
  });

export const fetchCarparkAvailability = () =>
  cached('carpark-avail', 60_000, async () => {
    const json = await getJson(`${V1}/transport/carpark-availability`);
    const item = json.items[0];
    const byCode = new Map();
    for (const cp of item.carpark_data) {
      // A carpark can appear more than once; numbers are strings. Sum car (C) lots.
      const car = cp.carpark_info.filter((i) => i.lot_type === 'C');
      if (!car.length) continue;
      const prev = byCode.get(cp.carpark_number) ?? { available: 0, total: 0 };
      byCode.set(cp.carpark_number, {
        available: prev.available + car.reduce((s, i) => s + Number(i.lots_available), 0),
        total: prev.total + car.reduce((s, i) => s + Number(i.total_lots), 0),
        updated: cp.update_datetime,
      });
    }
    return { timestamp: item.timestamp, byCode };
  });

export const fetchCameras = () =>
  cached('cameras', 60_000, async () => {
    const json = await getJson(`${V1}/transport/traffic-images`);
    const item = json.items[0];
    return {
      timestamp: item.timestamp,
      cameras: item.cameras.map((c) => ({
        id: c.camera_id,
        lat: c.location.latitude,
        lng: c.location.longitude,
        image: c.image,
        timestamp: c.timestamp,
      })),
    };
  });

// Bus arrivals depend on the stop, so they're cached per stop for 15 s
// (the same as the server's own cache).
const ARRIVAL_SLOTS = ['next', 'subsequent', 'next2', 'next3'];

export const fetchBusArrivals = (stopCode) =>
  cached(`bus-${stopCode}`, 15_000, async () => {
    const json = await getJson(`https://arrivelah2.busrouter.sg/?id=${stopCode}`);
    return json.services.map((s) => ({
      no: s.no,
      operator: s.operator,
      arrivals: ARRIVAL_SLOTS.map((slot) => s[slot])
        .filter(Boolean) // later slots are often null
        .map((a) => ({
          mins: Math.max(0, Math.round(a.duration_ms / 60000)),
          load: a.load, // SEA = seats, SDA = standing, LSD = limited standing
          accessible: a.feature === 'WAB',
          type: a.type, // SD single deck, DD double deck, BD bendy
          live: a.monitored === 1,
        })),
    }));
  });
