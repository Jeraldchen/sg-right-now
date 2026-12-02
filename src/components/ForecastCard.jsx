import Card from './Card.jsx';
import { formatDistance } from '../lib/geo.js';
import { forecastStyle } from '../lib/forecastStyle.js';

// How far through the 2-hour window are we? 0 → just started, 1 → about to expire.
function windowProgress(start, end, now = Date.now()) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (!s || !e || e <= s) return null;
  return Math.min(1, Math.max(0, (now - s) / (e - s)));
}

function minsLeft(end, now = Date.now()) {
  return Math.max(0, Math.round((new Date(end).getTime() - now) / 60000));
}

export default function ForecastCard({ forecast, areas }) {
  const [here, ...around] = areas;
  const style = forecastStyle(here?.forecast);
  const d = forecast.data;
  const progress = d ? windowProgress(d.validStart, d.validEnd) : null;

  return (
    <Card
      title="Next 2 hours"
      kind="hint"
      mood={here ? style.mood : undefined}
      feed={forecast}
      updated={d?.timestamp}
    >
      {here && (
        <>
          <div className="fc-main">
            <span className="fc-icon" aria-hidden="true">{style.icon}</span>
            <div>
              <p className="big">{here.forecast}</p>
              <p className="muted">
                {here.name} area · {formatDistance(here.km)} from here
              </p>
            </div>
          </div>

          {style.tip && <p className="fc-tip">{style.tip}</p>}

          {progress != null && (
            <div className="fc-window">
              <div className="bar" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${progress * 100}%` }} />
              </div>
              <p className="muted small">
                {d.validText} · {minsLeft(d.validEnd)} min left in this forecast
              </p>
            </div>
          )}

          {around.length > 0 && (
            <>
              <p className="muted small fc-around-label">Around you</p>
              <ul className="chips">
                {around.map((a) => {
                  const s = forecastStyle(a.forecast);
                  return (
                    <li key={a.name} className={`chip mood-${s.mood}`} title={a.forecast}>
                      <span aria-hidden="true">{s.icon}</span> {a.name}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}
    </Card>
  );
}
