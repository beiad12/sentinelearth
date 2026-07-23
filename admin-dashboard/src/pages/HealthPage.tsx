import { useEffect, useState } from 'react';
import { adminApi, SystemHealth } from '../api/client';

export function HealthPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => adminApi.health().then(setHealth).catch((e) => setError(e.message));
    load();
    const interval = setInterval(load, 10_000);
    return () => clearInterval(interval);
  }, []);

  if (error) return <p className="error">Failed to load system health: {error}</p>;
  if (!health) return <p>Loading…</p>;

  return (
    <div>
      <h2>System health</h2>
      <div className={`health-banner health-${health.status}`}>
        {health.status === 'ok' ? '✅ All systems operational' : '⚠ Degraded'}
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{health.database}</span>
          <span className="stat-label">Database</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{health.dbLatencyMs} ms</span>
          <span className="stat-label">DB latency</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{Math.round(health.uptimeSeconds / 60)} min</span>
          <span className="stat-label">Backend uptime</span>
        </div>
      </div>
      <p className="muted">Last checked: {new Date(health.timestamp).toLocaleString()}</p>
    </div>
  );
}
