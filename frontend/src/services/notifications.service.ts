import { api } from '@/lib/axios';

export interface AppNotification {
  _id: string;
  type: 'application_received' | 'application_status' | 'job_moderated' | 'system';
  title: string;
  titleEn?: string;
  message: string;
  messageEn?: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export const notificationsService = {
  getMyNotifications: (limit = 20) =>
    api
      .get<{ items: AppNotification[]; unreadCount: number }>('/notifications/me', {
        params: { limit },
      })
      .then((res) => res.data),

  markAsRead: (id: string) =>
    api.patch<{ success: boolean }>(`/notifications/${id}/read`).then((res) => res.data),

  markAllAsRead: () =>
    api.patch<{ success: boolean }>('/notifications/read-all').then((res) => res.data),
};
