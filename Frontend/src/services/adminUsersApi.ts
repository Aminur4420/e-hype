import type { UserProfile } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  const response = await apiRequest<ApiResponse<{ users: UserProfile[] }>>('/admin/users');
  return response.data.users || [];
}

export async function updateAdminUser(userId: string, payload: Partial<UserProfile> & { customAutoMessage?: string | null }): Promise<UserProfile> {
  const response = await apiRequest<ApiResponse<{ user: UserProfile }>>(`/admin/users/${userId}`, {
    method: 'PUT',
    body: payload,
  });

  return response.data.user;
}

export async function blockAdminUser(userId: string): Promise<UserProfile> {
  const response = await apiRequest<ApiResponse<{ user: UserProfile }>>(`/admin/users/${userId}/block`, {
    method: 'PATCH',
  });

  return response.data.user;
}

export async function unblockAdminUser(userId: string): Promise<UserProfile> {
  const response = await apiRequest<ApiResponse<{ user: UserProfile }>>(`/admin/users/${userId}/unblock`, {
    method: 'PATCH',
  });

  return response.data.user;
}
