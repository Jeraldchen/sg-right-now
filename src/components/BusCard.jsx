import { useState } from 'react';
import Card from './Card.jsx';
import { useFeed } from '../hooks/useFeed.js';
import { fetchBusArrivals } from '../lib/api.js';
import { formatDistance } from '../lib/geo.js';

const LOAD = {
  SEA: { text: 'Seats', cls: 'ok' },
  SDA: { text: 'Standing', cls: 'mid' },
  LSD: { text: 'Packed', cls: 'bad' },
};

function Arrival({ a }) {
  const load = LOAD[a.load];
  return (
    <span className="arrival">
      <strong>{a.mins === 0 ? 'Arr' : `${a.mins}m`}</strong>
      {load && <span className={`pill ${load.cls}`}>{load.text}</span>}
      {a.accessible && <span title="Wheelchair accessible">♿</span>}
      {!a.live && <span className="muted" title="Scheduled, not live-tracked">*</span>}
    </span>
  );
}

// One stop = one polling loop. Keyed by stop code so it restarts on change.
const SHOW_FIRST = 8;

function StopArrivals({ stop, accessibleOnly }) {
  const feed = useFeed(() => fetchBusArrivals(stop.code), 30_000, [stop.code]);
  const [showAll, setShowAll] = useState(false);
  const all = (feed.data ?? [])
    .map((s) => ({ ...s, arrivals: accessibleOnly ? s.arrivals.filter((a) => a.accessible) : s.arrivals }))
    .filter((s) => s.arrivals.length)
    .sort((a, b) => a.arrivals[0].mins - b.arrivals[0].mins); // soonest first
  const services = showAll ? all : all.slice(0, SHOW_FIRST);

  return (
    <div className="stop">
      <h3>
        {stop.name} <span className="muted">· {stop.code} · {formatDistance(stop.km)}</span>
      </h3>
      {feed.loading && !feed.data && <p className="muted">Loading…</p>}
      {feed.error && <p className="error">⚠ {feed.error.message}</p>}
      {feed.data && all.length === 0 && <p className="muted">No buses coming right now.</p>}
      <ul className="services">
        {services.map((s) => (
          <li key={s.no}>
            <span className="svc">{s.no}</span>
            {s.arrivals.slice(0, 2).map((a, i) => <Arrival key={i} a={a} />)}
          </li>
        ))}
      </ul>
      {all.length > SHOW_FIRST && (
        <button type="button" className="link" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer' : `Show all ${all.length} services`}
        </button>
      )}
    </div>
  );
}

export default function BusCard({ stops, radiusKm }) {
  const [accessibleOnly, setAccessibleOnly] = useState(false);

  return (
    <Card title="Buses">
      <label className="toggle">
        <input type="checkbox" checked={accessibleOnly} onChange={(e) => setAccessibleOnly(e.target.checked)} />
        Accessible buses only ♿
      </label>
      {stops.length === 0 ? (
        <p className="muted">No bus stops within {formatDistance(radiusKm)}.</p>
      ) : (
        stops.map((s) => <StopArrivals key={s.code} stop={s} accessibleOnly={accessibleOnly} />)
      )}
      <p className="muted small">* scheduled time, bus not live-tracked</p>
    </Card>
  );
}
