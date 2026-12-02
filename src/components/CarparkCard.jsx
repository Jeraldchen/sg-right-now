import Card from './Card.jsx';
import { formatDistance } from '../lib/geo.js';

export default function CarparkCard({ lots, nearby, radiusKm }) {
  return (
    <Card title="HDB carparks" feed={lots} updated={lots.data?.timestamp}>
      {lots.data && nearby.length === 0 && (
        <p className="muted">No HDB carparks within {formatDistance(radiusKm)}.</p>
      )}
      {lots.data && nearby.length > 0 && (
        <ul className="plain rows">
          {nearby.map((c) => {
            const live = lots.data.byCode.get(c.code);
            const pct = live && live.total ? live.available / live.total : null;
            const cls = pct == null ? '' : pct < 0.1 ? 'bad' : pct < 0.3 ? 'mid' : 'ok';
            return (
              <li key={c.code}>
                <span>
                  {c.address}
                  <span className="muted"> · {formatDistance(c.km)}</span>
                </span>
                {live ? (
                  <span className={`pill ${cls}`}>{live.available} / {live.total} free</span>
                ) : (
                  <span className="muted">no live data</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
