import Card from './Card.jsx';
import { formatDistance } from '../lib/geo.js';
import { timeAgo } from '../lib/time.js';

// mm of rain in 5 minutes → a human word. Rough bands, tune after real use.
function describeRain(mm) {
  if (mm == null) return 'No reading';
  if (mm === 0) return 'Dry';
  if (mm < 0.5) return 'Light rain';
  if (mm < 2) return 'Moderate rain';
  return 'Heavy rain';
}

// Lightning and flood: we've only ever seen empty responses, so we report
// counts and say plainly that the details aren't decoded yet.
function ObservationLine({ label, feed, icon }) {
  if (feed.loading && !feed.data) return <li>{icon} {label}: loading…</li>;
  if (feed.error && !feed.data) return <li>{icon} {label}: unavailable</li>;
  const n = feed.data.readings.length;
  return (
    <li>
      {icon} {label}:{' '}
      {n === 0 ? <strong>none reported island-wide</strong> : (
        <strong className="warn">{n} report{n > 1 ? 's' : ''} island-wide (location not decoded yet)</strong>
      )}
      <span className="muted"> · {timeAgo(feed.data.timestamp)}</span>
    </li>
  );
}

export default function WeatherCard({ rain, near, lightning, flood }) {
  const st = near.rainStation;
  const wettest = near.rainAround.reduce((max, s) => ((s.mm ?? 0) > (max?.mm ?? 0) ? s : max), null);

  return (
    <Card title="Weather now" feed={rain} updated={rain.data?.timestamp}>
      {st && (
        <>
          <p className="big">{describeRain(st.mm)}</p>
          <p className="muted">
            {st.mm ?? '–'} mm in last 5 min at {st.name} ({formatDistance(st.km)} away)
          </p>
          {wettest && wettest.id !== st.id && (
            <p className="warn">
              {describeRain(wettest.mm)} at {wettest.name}, {formatDistance(wettest.km)} away
            </p>
          )}
        </>
      )}
      <ul className="plain">
        <ObservationLine label="Lightning" icon="⚡" feed={lightning} />
        <ObservationLine label="Flood alerts" icon="🌊" feed={flood} />
      </ul>
    </Card>
  );
}
