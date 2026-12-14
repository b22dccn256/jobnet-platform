'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Empty, Popover } from 'antd';
import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLanguage } from '@/providers/LanguageProvider';
import { notificationsService, type AppNotification } from '@/services/notifications.service';

export default function NotificationBell({ enabled }: { enabled: boolean }) {
  const { lang, tr } = useLanguage();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ['myNotifications'],
    queryFn: () => notificationsService.getMyNotifications(20),
    enabled,
    retry: false,
    refetchInterval: 30_000,
  });

  const markOneMutation = useMutation({
    mutationFn: notificationsService.markAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['myNotifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationsService.markAllAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['myNotifications'] }),
  });

  const items = data?.items || [];
  const unreadCount = data?.unreadCount || 0;

  const handleItemClick = (item: AppNotification) => {
    if (!item.isRead) {
      markOneMutation.mutate(item._id);
    }
    setOpen(false);
    if (item.link) {
      router.push(item.link);
    }
  };

  const content = (
    <div style={{ width: 340, maxWidth: '88vw' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 10,
          borderBottom: '1px solid #e2e8f0',
          marginBottom: 8,
        }}
      >
        <strong style={{ fontSize: 14, color: '#0f172a' }}>
          {tr('Thông báo', 'Notifications')}
          {unreadCount > 0 ? ` (${unreadCount})` : ''}
        </strong>
        {unreadCount > 0 && (
          <Button
            type="link"
            size="small"
            icon={<CheckOutlined />}
            loading={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            style={{ padding: 0 }}
          >
            {tr('Đọc tất cả', 'Mark all read')}
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <div style={{ padding: '16px 0' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={tr('Chưa có thông báo mới', 'No notifications yet')}
          />
        </div>
      ) : (
        <div style={{ maxHeight: 360, overflowY: 'auto', display: 'grid', gap: 6 }}>
          {items.map((item) => {
            const title = lang === 'EN' && item.titleEn ? item.titleEn : item.title;
            const msg = lang === 'EN' && item.messageEn ? item.messageEn : item.message;
            return (
              <button
                key={item._id}
                type="button"
                onClick={() => handleItemClick(item)}
                style={{
                  textAlign: 'left',
                  border: '1px solid',
                  borderColor: item.isRead ? '#f1f5f9' : '#bfdbfe',
                  background: item.isRead ? '#ffffff' : '#eff6ff',
                  borderRadius: 10,
                  padding: '9px 11px',
                  cursor: 'pointer',
                  display: 'grid',
                  gap: 3,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: 13, color: '#0f172a' }}>{title}</strong>
                  {!item.isRead && (
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        background: '#2563eb',
                        flexShrink: 0,
                        marginTop: 5,
                      }}
                    />
                  )}
                </div>
                <span style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.45 }}>{msg}</span>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>
                  {new Date(item.createdAt).toLocaleString(lang === 'EN' ? 'en-US' : 'vi-VN')}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <Popover
      content={content}
      trigger="click"
      placement="bottomRight"
      open={open}
      onOpenChange={setOpen}
    >
      <button
        type="button"
        aria-label={tr('Mở thông báo', 'Open notifications')}
        style={{
          background: 'transparent',
          border: '1px solid #e2e8f0',
          borderRadius: 10,
          width: 36,
          height: 36,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: '#334155',
        }}
      >
        <Badge count={unreadCount} size="small" overflowCount={99}>
          <BellOutlined style={{ fontSize: 17, color: '#334155' }} />
        </Badge>
      </button>
    </Popover>
  );
}
