import Card from './Card.jsx';
import { formatDistance } from '../lib/geo.js';

export default function TaxiCard({ taxis, nearby, radiusKm }) {
  const closest = nearby[0];
  return (
    <Card title="Taxis" feed={taxis} updated={taxis.data?.timestamp}>
      {taxis.data && (
        <>
          <p className="big">{nearby.length} free within {formatDistance(radiusKm)}</p>
          <p className="muted">
            {closest ? `Closest about ${formatDistance(closest.km)} away` : 'None nearby right now'}
            {' · '}LTA street-hail taxis only, not Grab/Gojek
          </p>
        </>
      )}
    </Card>
  );
}
