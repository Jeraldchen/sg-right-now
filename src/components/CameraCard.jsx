import Card from './Card.jsx';
import { formatDistance } from '../lib/geo.js';

const NEAR_KM = 3; // beyond this, a camera shows somebody else's road

export default function CameraCard({ cameras, camera }) {
  const count = cameras.data?.cameras.length ?? 0;
  const isNear = camera && camera.km <= NEAR_KM;

  return (
    <Card title="Nearest traffic camera" feed={cameras} updated={isNear ? camera.timestamp : cameras.data?.timestamp}>
      {cameras.data && !isNear && (
        <p className="muted">
          No camera within {NEAR_KM} km
          {camera && ` (closest is ${formatDistance(camera.km)} away)`}.
        </p>
      )}
      {isNear && (
        <>
          <p className="muted">Camera {camera.id}, {formatDistance(camera.km)} away</p>
          <img className="cam" src={camera.image} alt={`Traffic camera ${camera.id}`} loading="lazy" />
        </>
      )}
      {cameras.data && <p className="muted small">{count} cameras reporting island-wide right now</p>}
    </Card>
  );
}
