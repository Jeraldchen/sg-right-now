import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap, useMapEvents } from 'react-leaflet';

const SINGAPORE = [1.3521, 103.8198];

// Marker styles passed straight to Leaflet. (CSS classes via `className`
// don't survive react-leaflet's updates reliably, so colours live here.)
const style = (fillColor) => ({ color: '#fff', weight: 2, fillColor, fillOpacity: 0.9 });
const STYLE = { place: style('#2563eb'), stop: style('#16a34a'), carpark: style('#ea580c') };

// Leaflet only reads `center` on first render, so to follow the chosen place
// we reach into the map instance with useMap() and move it ourselves.
function FollowPlace({ place }) {
  const map = useMap();
  useEffect(() => {
    if (place) map.setView([place.lat, place.lng], 16);
  }, [place, map]);
  return null;
}

function TapToPick({ onPick }) {
  useMapEvents({
    click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng, label: 'Dropped pin' }),
  });
  return null;
}

// CircleMarkers instead of Leaflet's default pin images: those images break
// under bundlers like Vite unless you patch their paths.
export default function MiniMap({ place, near, onPick }) {
  return (
    <div className="map-wrap">
      <MapContainer center={SINGAPORE} zoom={11} className="map" scrollWheelZoom={false}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        <FollowPlace place={place} />
        <TapToPick onPick={onPick} />

        {near?.stops.map((s) => (
          <CircleMarker key={`s${s.code}`} center={[s.lat, s.lng]} radius={7} pathOptions={STYLE.stop}>
            <Tooltip>🚌 {s.name}</Tooltip>
          </CircleMarker>
        ))}
        {near?.carparks.map((c) => (
          <CircleMarker key={`c${c.code}`} center={[c.lat, c.lng]} radius={7} pathOptions={STYLE.carpark}>
            <Tooltip>🅿 {c.address}</Tooltip>
          </CircleMarker>
        ))}
        {place && (
          <CircleMarker center={[place.lat, place.lng]} radius={9} pathOptions={STYLE.place}>
            <Tooltip permanent direction="top">{place.label}</Tooltip>
          </CircleMarker>
        )}
      </MapContainer>
      <p className="map-hint muted">Tap the map to check any spot · 🔵 place · 🟢 bus stops · 🟠 carparks</p>
    </div>
  );
}
