import { useMemo, useState } from 'react';
import { useFeed } from './hooks/useFeed.js';
import * as api from './lib/api.js';
import { nearest } from './lib/geo.js';
import PlacePicker from './components/PlacePicker.jsx';
import MiniMap from './components/MiniMap.jsx';
import WeatherCard from './components/WeatherCard.jsx';
import ForecastCard from './components/ForecastCard.jsx';
import BusCard from './components/BusCard.jsx';
import TaxiCard from './components/TaxiCard.jsx';
import CarparkCard from './components/CarparkCard.jsx';
import CameraCard from './components/CameraCard.jsx';

// How far counts as "near" for each layer (see brief, item 8).
const RADIUS = { stops: 0.4, carparks: 0.6, taxis: 1, rainArea: 5 };

function loadSavedPlace() {
  try {
    return JSON.parse(localStorage.getItem('place')) ?? null;
  } catch {
    return null; // private browsing etc. — just start with no place
  }
}

export default function App() {
  const [place, setPlaceState] = useState(loadSavedPlace);
  const setPlace = (p) => {
    setPlaceState(p);
    try { localStorage.setItem('place', JSON.stringify(p)); } catch { /* not critical */ }
  };

  // Island-wide feeds: fetched here once and shared. Picking a new place does
  // NOT refetch these — we just recompute "what's near" below.
  const stops = useFeed(api.loadStops, Infinity);
  const carparks = useFeed(api.loadCarparks, Infinity);
  const rain = useFeed(api.fetchRain, 2 * 60_000);
  const lightning = useFeed(api.fetchLightning, 2 * 60_000);
  const flood = useFeed(api.fetchFlood, 2 * 60_000);
  const forecast = useFeed(api.fetchForecast, 10 * 60_000);
  const taxis = useFeed(api.fetchTaxis, 60_000);
  const lots = useFeed(api.fetchCarparkAvailability, 60_000);
  const cameras = useFeed(api.fetchCameras, 60_000);

  // useMemo: only recompute when the place or the underlying data changes,
  // not on every re-render (sorting 5,000 stops isn't free).
  const near = useMemo(() => {
    if (!place) return null;
    return {
      stops: stops.data ? nearest(stops.data, place, { maxKm: RADIUS.stops, limit: 2 }) : [],
      carparks: carparks.data ? nearest(carparks.data, place, { maxKm: RADIUS.carparks, limit: 4 }) : [],
      taxis: taxis.data ? nearest(taxis.data.points, place, { maxKm: RADIUS.taxis }) : [],
      rainStation: rain.data ? nearest(rain.data.stations, place, { limit: 1 })[0] : null,
      rainAround: rain.data ? nearest(rain.data.stations, place, { maxKm: RADIUS.rainArea }) : [],
      // First = your area; the next three show what's around you.
      forecastAreas: forecast.data ? nearest(forecast.data.areas, place, { limit: 4 }) : [],
      camera: cameras.data ? nearest(cameras.data.cameras, place, { limit: 1 })[0] : null,
    };
  }, [place, stops.data, carparks.data, taxis.data, rain.data, forecast.data, cameras.data]);

  return (
    <div className="app">
      <header className="top">
        <h1>SG Right Now</h1>
        <p className="tagline">What's it like where you're going?</p>
      </header>

      <PlacePicker stops={stops.data} place={place} onPick={setPlace} />

      {!place ? (
        <p className="empty">Search for a bus stop or road, use your location, or tap the map to begin.</p>
      ) : null}

      <MiniMap place={place} near={near} onPick={setPlace} />

      {place && near && (
        <main className="cards">
          <WeatherCard rain={rain} near={near} lightning={lightning} flood={flood} />
          <ForecastCard forecast={forecast} areas={near.forecastAreas} />
          <BusCard stops={near.stops} radiusKm={RADIUS.stops} />
          <TaxiCard taxis={taxis} nearby={near.taxis} radiusKm={RADIUS.taxis} place={place} />
          <CarparkCard lots={lots} nearby={near.carparks} radiusKm={RADIUS.carparks} />
          <CameraCard cameras={cameras} camera={near.camera} />
        </main>
      )}

      <footer className="foot">
        Data: LTA, NEA, PUB, HDB via data.gov.sg · bus arrivals via arrivelah2 (community-run) · map © OpenStreetMap
      </footer>
    </div>
  );
}
