import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1',
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('se_admin_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('se_admin_access_token');
      window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

export interface AdminStats {
  totalUsers: number;
  activeUsers24h: number;
  activeDisasters: number;
  disastersByType: Record<string, number>;
  notificationsByStatus: Record<string, number>;
}

export interface Disaster {
  id: string;
  source: string;
  type: string;
  title: string;
  riskLevel: 'green' | 'yellow' | 'orange' | 'red';
  magnitude: number | null;
  lat: number;
  lng: number;
  country: string | null;
  eventTime: string;
  isActive: boolean;
}

export interface NotificationLog {
  id: string;
  userId: string;
  disasterId: string | null;
  title: string;
  status: 'queued' | 'sent' | 'failed' | 'retrying';
  attempts: number;
  createdAt: string;
}

export interface SystemHealth {
  status: 'ok' | 'degraded';
  database: 'up' | 'down';
  dbLatencyMs: number;
  uptimeSeconds: number;
  timestamp: string;
}

export const adminApi = {
  login: (email: string, password: string) => apiClient.post('/auth/login', { email, password }),
  stats: () => apiClient.get<AdminStats>('/admin/stats').then((r) => r.data),
  activeDisasters: () => apiClient.get<Disaster[]>('/admin/disasters').then((r) => r.data),
  notificationLogs: () => apiClient.get<NotificationLog[]>('/admin/notifications/logs').then((r) => r.data),
  health: () => apiClient.get<SystemHealth>('/admin/health').then((r) => r.data),
};
