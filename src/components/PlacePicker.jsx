import { useMemo, useState } from 'react';

// Search works offline over the bundled bus stop list (name, road or code),
// because OneMap search now needs a token (see brief, Findings).
export default function PlacePicker({ stops, place, onPick }) {
  const [query, setQuery] = useState('');
  const [geoError, setGeoError] = useState(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2 || !stops) return [];
    // Score each match so "Tampines" shows Tampines Int before stops that
    // merely sit on Tampines Road. Lower score = better.
    const score = (s) => {
      const name = s.name.toLowerCase();
      if (s.code === q || name.startsWith(q)) return 0;
      if (name.includes(q)) return 1;
      if (s.road.toLowerCase().includes(q) || s.code.startsWith(q)) return 2;
      return -1; // no match
    };
    return stops
      .map((s) => ({ s, rank: score(s) }))
      .filter((x) => x.rank >= 0)
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 8)
      .map((x) => x.s);
  }, [query, stops]);

  function useMyLocation() {
    setGeoError(null);
    if (!navigator.geolocation) return setGeoError('Location not supported on this device');
    navigator.geolocation.getCurrentPosition(
      (pos) => onPick({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'My location' }),
      (err) => setGeoError(err.message || 'Could not get your location'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="picker">
      <div className="picker-row">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={stops ? 'Bus stop, road or stop code…' : 'Loading stops…'}
          aria-label="Search for a place"
        />
        <button type="button" onClick={useMyLocation}>📍 Me</button>
      </div>

      {results.length > 0 && (
        <ul className="results">
          {results.map((s) => (
            <li key={s.code}>
              <button
                type="button"
                onClick={() => {
                  onPick({ lat: s.lat, lng: s.lng, label: `${s.name}, ${s.road}` });
                  setQuery('');
                }}
              >
                <strong>{s.name}</strong> <span className="muted">{s.road} · {s.code}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {geoError && <p className="error">⚠ {geoError}</p>}
      {place && <p className="place">Showing: <strong>{place.label}</strong></p>}
    </div>
  );
}
