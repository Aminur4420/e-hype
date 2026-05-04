import type { Order } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalUsers: number;
  totalSales: number;
}

export interface DashboardChartPoint {
  name: string;
  sales?: number;
  revenue?: number;
  value?: number;
}

export interface AdminActivityLog {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  target: string;
  details: string;
  timestamp: string;
  type: 'create' | 'update' | 'delete' | 'auth' | 'other';
}

export interface DashboardSummary {
  stats: DashboardStats;
  salesData: DashboardChartPoint[];
  revenueData: DashboardChartPoint[];
  categoryData: DashboardChartPoint[];
  recentOrders: Order[];
  adminLogs: string[];
}

export async function fetchAdminDashboardSummary(): Promise<DashboardSummary> {
  const response = await apiRequest<ApiResponse<{ summary: DashboardSummary }>>('/admin/dashboard/summary');
  return response.data.summary;
}

export async function fetchAdminLogs(limit = 100): Promise<AdminActivityLog[]> {
  const response = await apiRequest<ApiResponse<{ logs: AdminActivityLog[] }>>(`/admin/logs?limit=${limit}`);
  return response.data.logs || [];
}
