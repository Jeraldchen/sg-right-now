// One-off data prep: run with `npm run data`.
// Downloads the two datasets that rarely change (bus stops, carpark locations),
// cleans them up, and saves them into public/data/ so the app can load them
// as plain files instead of hitting rate-limited APIs on every visit.

import { mkdir, writeFile } from 'node:fs/promises';
import { svy21ToLatLng } from './svy21.mjs';

const OUT = new URL('../public/data/', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.json();
}

// --- Bus stops ------------------------------------------------------------
// Source shape: { "10009": [lng, lat, "Bt Merah Int", "Bt Merah Ctrl"], ... }
// We flip it into an array of { code, name, road, lat, lng } — note the
// source puts longitude FIRST, a classic source of "my marker is in the sea" bugs.
async function buildStops() {
  const raw = await getJson('https://data.busrouter.sg/v1/stops.min.json');
  const stops = Object.entries(raw).map(([code, [lng, lat, name, road]]) => ({
    code, name, road, lat, lng,
  }));
  if (stops.length < 5000) throw new Error(`Only ${stops.length} stops — expected ~5,200`);
  return stops;
}

// --- Carparks -------------------------------------------------------------
// HDB Carpark Information is paged (max 1000 rows per request) and the
// datastore API allows ~4 requests per 10 s without a key, so we pause between pages.
async function buildCarparks() {
  const base =
    'https://data.gov.sg/api/action/datastore_search?resource_id=d_23f946fa557947f93a8043bbef41dd09&limit=1000';
  let rows = [];
  let total = Infinity;
  for (let offset = 0; offset < total; offset += 1000) {
    const page = await getJson(`${base}&offset=${offset}`);
    total = page.result.total;
    rows = rows.concat(page.result.records);
    await sleep(3000);
  }
  if (rows.length !== total) throw new Error(`Got ${rows.length} carparks, API says ${total}`);

  return rows.map((r) => {
    const { lat, lng } = svy21ToLatLng(Number(r.y_coord), Number(r.x_coord)); // y = northing, x = easting
    return {
      code: r.car_park_no,
      address: r.address,
      lat: +lat.toFixed(6),
      lng: +lng.toFixed(6),
      type: r.car_park_type,
      freeParking: r.free_parking,
      nightParking: r.night_parking,
      gantryHeight: Number(r.gantry_height) || null,
    };
  });
}

// Sanity check: carpark ACB is Albert Centre, near Bugis (~1.301, 103.854).
// If the conversion maths is wrong, this catches it before the map shows nonsense.
function checkConversion(carparks) {
  const acb = carparks.find((c) => c.code === 'ACB');
  const ok = acb && Math.abs(acb.lat - 1.301) < 0.003 && Math.abs(acb.lng - 103.854) < 0.003;
  console.log(`ACB (Albert Centre) → ${acb?.lat}, ${acb?.lng} ${ok ? '✅' : '❌'}`);
  if (!ok) throw new Error('SVY21 conversion looks wrong');
}

await mkdir(OUT, { recursive: true });

const stops = await buildStops();
await writeFile(new URL('stops.json', OUT), JSON.stringify(stops));
console.log(`Saved ${stops.length} bus stops`);

const carparks = await buildCarparks();
checkConversion(carparks);
await writeFile(new URL('carparks.json', OUT), JSON.stringify(carparks));
console.log(`Saved ${carparks.length} carparks`);
