import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface SupportChatMessage {
  id: string;
  chatId: string;
  userId: string;
  senderType: 'user' | 'admin' | 'system';
  senderName: string;
  role: 'user' | 'admin' | 'model';
  text: string;
  timestamp: string;
  read: boolean;
  isRead: boolean;
  source: 'manual' | 'auto';
}

export interface SupportChatSummary {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  customerName: string;
  customerEmail: string;
  status: string;
  lastMessageAt: string;
  lastMessagePreview: string;
  messagesCount: number;
  unreadCount: number;
  userTyping: boolean;
  adminTyping: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupportChatThread extends SupportChatSummary {
  messages: SupportChatMessage[];
}

export async function startSupportChat(): Promise<SupportChatThread> {
  const response = await apiRequest<ApiResponse<{ chat: SupportChatThread }>>('/chats/start', {
    method: 'POST',
  });

  return response.data.chat;
}

export async function fetchMyChats(): Promise<SupportChatSummary[]> {
  const response = await apiRequest<ApiResponse<{ chats: SupportChatSummary[] }>>('/my-chats');
  return response.data.chats || [];
}

export async function fetchMyChat(chatId: string): Promise<SupportChatThread> {
  const response = await apiRequest<ApiResponse<{ chat: SupportChatThread }>>(`/chats/${chatId}`);
  return response.data.chat;
}

export async function sendMyChatMessage(chatId: string, message: string): Promise<SupportChatThread> {
  const response = await apiRequest<ApiResponse<{ chat: SupportChatThread }>>(`/chats/${chatId}/messages`, {
    method: 'POST',
    body: { message },
  });

  return response.data.chat;
}

export async function fetchAdminChats(): Promise<SupportChatSummary[]> {
  const response = await apiRequest<ApiResponse<{ chats: SupportChatSummary[] }>>('/admin/chats');
  return response.data.chats || [];
}

export async function fetchAdminChat(chatId: string): Promise<SupportChatThread> {
  const response = await apiRequest<ApiResponse<{ chat: SupportChatThread }>>(`/admin/chats/${chatId}`);
  return response.data.chat;
}

export async function sendAdminChatMessage(chatId: string, message: string): Promise<SupportChatThread> {
  const response = await apiRequest<ApiResponse<{ chat: SupportChatThread }>>(`/admin/chats/${chatId}/messages`, {
    method: 'POST',
    body: { message },
  });

  return response.data.chat;
}

export async function deleteAdminChat(chatId: string): Promise<void> {
  await apiRequest<ApiResponse<Record<string, never>>>(`/admin/chats/${chatId}`, {
    method: 'DELETE',
  });
}
