import { useEffect, useState } from 'react';
import { adminApi, NotificationLog } from '../api/client';

export function NotificationsPage() {
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => adminApi.notificationLogs().then(setLogs).catch((e) => setError(e.message));
    load();
    const interval = setInterval(load, 30_000);
    return () => clearInterval(interval);
  }, []);

  if (error) return <p className="error">Failed to load notification logs: {error}</p>;

  return (
    <div>
      <h2>Notification logs</h2>
      <table className="data-table">
        <thead>
          <tr>
            <th>Status</th>
            <th>Title</th>
            <th>User</th>
            <th>Attempts</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <td>
                <span className={`status-badge status-${log.status}`}>{log.status}</span>
              </td>
              <td>{log.title}</td>
              <td className="mono">{log.userId.slice(0, 8)}…</td>
              <td>{log.attempts}</td>
              <td>{new Date(log.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
