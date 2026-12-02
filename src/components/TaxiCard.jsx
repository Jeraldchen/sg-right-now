import Card from './Card.jsx';
import { formatDistance } from '../lib/geo.js';

// Thresholds for free taxis within 1 km. Rough first guess; tune after use.
function level(n) {
  if (n >= 30) return { label: 'Plenty', cls: 'ok', mood: 'good' };
  if (n >= 10) return { label: 'Good', cls: 'ok', mood: 'good' };
  if (n >= 1) return { label: 'Few', cls: 'mid', mood: 'low' };
  return { label: 'None', cls: 'bad', mood: 'none' };
}

const WALK_M_PER_MIN = 80; // a comfortable walking pace

// A mini radar: the place is the centre, the outer ring is `radiusKm`.
// Each taxi's lat/lng offset is turned into x/y on a 200×200 SVG.
// 1° latitude ≈ 111 km; 1° longitude ≈ 111 km × cos(latitude), almost the
// same near the equator, but we do it properly anyway.
function Radar({ place, taxis, radiusKm }) {
  const R = 90; // px for radiusKm
  const kmPerDegLat = 111.32;
  const kmPerDegLng = 111.32 * Math.cos((place.lat * Math.PI) / 180);
  const toXY = (t) => ({
    x: 100 + (((t.lng - place.lng) * kmPerDegLng) / radiusKm) * R,
    y: 100 - (((t.lat - place.lat) * kmPerDegLat) / radiusKm) * R, // SVG y grows downwards
  });
  const closest = taxis[0];

  return (
    <svg className="radar" viewBox="0 0 200 200" role="img" aria-label={`${taxis.length} free taxis within ${formatDistance(radiusKm)}`}>
      <circle cx="100" cy="100" r={R} className="radar-ring" />
      <circle cx="100" cy="100" r={R / 2} className="radar-ring" />
      <line x1="100" y1={100 - R} x2="100" y2={100 + R} className="radar-axis" />
      <line x1={100 - R} y1="100" x2={100 + R} y2="100" className="radar-axis" />
      <text x="100" y={100 - R / 2 - 3} className="radar-label">{formatDistance(radiusKm / 2)}</text>
      <text x="100" y={100 - R - 3} className="radar-label">{formatDistance(radiusKm)}</text>
      <g className="radar-sweep">
        <path d={`M100 100 L100 ${100 - R} A${R} ${R} 0 0 1 ${100 + R * Math.sin(Math.PI / 4)} ${100 - R * Math.cos(Math.PI / 4)} Z`} />
      </g>
      {taxis.map((t, i) => {
        const { x, y } = toXY(t);
        return <circle key={i} cx={x} cy={y} r={t === closest ? 5 : 3.2} className={t === closest ? 'taxi taxi-closest' : 'taxi'} />;
      })}
      <circle cx="100" cy="100" r="6" className="radar-you" />
    </svg>
  );
}

export default function TaxiCard({ taxis, nearby, radiusKm, place }) {
  const closest = nearby[0];
  const lvl = level(nearby.length);
  const walkMins = closest ? Math.max(1, Math.round((closest.km * 1000) / WALK_M_PER_MIN)) : null;

  return (
    <Card title="Taxis" mood={taxis.data ? `taxi-${lvl.mood}` : undefined} feed={taxis} updated={taxis.data?.timestamp}>
      {taxis.data && (
        <div className="taxi-body">
          <Radar place={place} taxis={nearby} radiusKm={radiusKm} />
          <div className="taxi-stats">
            <span className={`level pill ${lvl.cls}`}>{lvl.label}</span>
            <p className="big">
              {nearby.length} <span className="unit">free within {formatDistance(radiusKm)}</span>
            </p>
            {closest ? (
              <p>
                🚕 Closest <strong>{formatDistance(closest.km)}</strong>
                <span className="muted"> · ~{walkMins} min walk</span>
              </p>
            ) : (
              <p className="muted">No free taxis nearby. Try a ride-hailing app.</p>
            )}
            <p className="muted small">LTA street-hail taxis only, not Grab/Gojek. Positions refresh every minute.</p>
          </div>
        </div>
      )}
    </Card>
  );
}
