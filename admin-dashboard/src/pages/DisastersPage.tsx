import { useEffect, useState } from 'react';
import { adminApi, Disaster } from '../api/client';

const RISK_COLORS: Record<Disaster['riskLevel'], string> = {
  green: '#22c55e',
  yellow: '#eab308',
  orange: '#f97316',
  red: '#ef4444',
};

export function DisastersPage() {
  const [disasters, setDisasters] = useState<Disaster[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => adminApi.activeDisasters().then(setDisasters).catch((e) => setError(e.message));
    load();
    const interval = setInterval(load, 30_000);
    return () => clearInterval(interval);
  }, []);

  if (error) return <p className="error">Failed to load disasters: {error}</p>;

  return (
    <div>
      <h2>Active disasters ({disasters.length})</h2>
      <table className="data-table">
        <thead>
          <tr>
            <th>Risk</th>
            <th>Type</th>
            <th>Title</th>
            <th>Source</th>
            <th>Magnitude</th>
            <th>Location</th>
            <th>Event time</th>
          </tr>
        </thead>
        <tbody>
          {disasters.map((d) => (
            <tr key={d.id}>
              <td>
                <span className="risk-dot" style={{ backgroundColor: RISK_COLORS[d.riskLevel] }} />
                {d.riskLevel}
              </td>
              <td>{d.type.replace(/_/g, ' ')}</td>
              <td>{d.title}</td>
              <td>{d.source}</td>
              <td>{d.magnitude ?? '—'}</td>
              <td>
                {d.lat.toFixed(2)}, {d.lng.toFixed(2)} {d.country ? `(${d.country})` : ''}
              </td>
              <td>{new Date(d.eventTime).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
