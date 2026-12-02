import Card from './Card.jsx';
import { formatDistance } from '../lib/geo.js';

export default function ForecastCard({ forecast, area }) {
  return (
    <Card title="Next 2 hours" kind="hint" feed={forecast} updated={forecast.data?.timestamp}>
      {area && (
        <>
          <p className="big">{area.forecast}</p>
          <p className="muted">
            For the {area.name} area ({formatDistance(area.km)} from here) · {forecast.data.validText}
          </p>
        </>
      )}
    </Card>
  );
}
