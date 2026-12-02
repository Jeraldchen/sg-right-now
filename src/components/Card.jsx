import { timeAgo } from '../lib/time.js';

// Shared card frame. `kind="hint"` gives the forecast its different look,
// so a guess never looks like a fact (brief, decision 2).
// `mood` (optional) tints the card to match its state: sunny, rain, storm…
export default function Card({ title, kind = 'fact', mood, updated, feed, children }) {
  return (
    <section className={`card card-${kind}${mood ? ` mood-${mood}` : ''}`}>
      <header className="card-head">
        <h2>{title}</h2>
        {kind === 'hint' && <span className="badge">Forecast · hint</span>}
      </header>
      {feed?.loading && !feed?.data ? <p className="muted">Loading…</p> : children}
      {feed?.error && <p className="error">⚠ {feed.error.message}</p>}
      {updated !== undefined && <p className="updated">Updated {timeAgo(updated)}</p>}
    </section>
  );
}
