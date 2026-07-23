import { useEffect, useState } from 'react';
import { adminApi, AdminStats } from '../api/client';

export function DashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => adminApi.stats().then(setStats).catch((e) => setError(e.message));
    load();
    const interval = setInterval(load, 30_000);
    return () => clearInterval(interval);
  }, []);

  if (error) return <p className="error">Failed to load stats: {error}</p>;
  if (!stats) return <p>Loading…</p>;

  return (
    <div>
      <h2>Overview</h2>
      <div className="stat-grid">
        <StatCard label="Total users" value={stats.totalUsers} />
        <StatCard label="Active users (24h)" value={stats.activeUsers24h} />
        <StatCard label="Active disasters" value={stats.activeDisasters} />
      </div>

      <div className="panel-grid">
        <section className="panel">
          <h3>Active disasters by type</h3>
          <BarList data={stats.disastersByType} />
        </section>
        <section className="panel">
          <h3>Notifications by status</h3>
          <BarList data={stats.notificationsByStatus} />
        </section>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat-card">
      <span className="stat-value">{value.toLocaleString()}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

function BarList({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, v]) => v));

  if (entries.length === 0) return <p className="muted">No data yet</p>;

  return (
    <ul className="bar-list">
      {entries.map(([key, value]) => (
        <li key={key}>
          <span className="bar-label">{key.replace(/_/g, ' ')}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(value / max) * 100}%` }} />
          </div>
          <span className="bar-value">{value}</span>
        </li>
      ))}
    </ul>
  );
}
