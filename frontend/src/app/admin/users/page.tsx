'use client';

import { useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Select, Switch, Table, message } from 'antd';
import { DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import SmartAvatar from '@/components/common/SmartAvatar';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { adminService } from '@/services/admin.service';
import type { RootState } from '@/store';
import type { User, UserRole } from '@/types';

export default function AdminUsersPage() {
  const { tr } = useLanguage();
  const queryClient = useQueryClient();
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | undefined>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(timer);
  }, [q]);

  const { data, isLoading } = useQuery({
    queryKey: ['adminUsers', debouncedQ, roleFilter],
    queryFn: () => adminService.getUsers({ q: debouncedQ, role: roleFilter, limit: 50 }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminService.updateUserStatus(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      message.success(tr('Đã cập nhật trạng thái tài khoản', 'Account status updated'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể cập nhật trạng thái', 'Could not update status'))),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) =>
      adminService.updateUserRole(id, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      message.success(tr('Đã cập nhật phân quyền người dùng', 'User role updated'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể đổi quyền', 'Could not update role'))),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      queryClient.invalidateQueries({ queryKey: ['adminReports'] });
      message.success(tr('Đã xóa tài khoản người dùng', 'User account deleted'));
    },
    onError: (err) =>
      message.error(getErrorMessage(err, tr('Không thể xóa tài khoản', 'Could not delete account'))),
  });

  return (
    <>
      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Quản lý người dùng & Phân quyền', 'Users & Role Management')}</h1>
          <p className="section__subtitle">
            {tr(
              'Tra cứu tài khoản, phân quyền vai trò và kiểm soát trạng thái hoạt động',
              'Search accounts, assign roles, and manage active status',
            )}
          </p>
        </div>
      </div>

      <Card style={{ borderRadius: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <Input
            allowClear
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            placeholder={tr('Tìm theo email hoặc họ tên...', 'Search by email or name...')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ maxWidth: 320 }}
          />
          <Select<UserRole>
            allowClear
            placeholder={tr('Lọc vai trò', 'Filter role')}
            style={{ width: 180 }}
            value={roleFilter}
            onChange={(v) => setRoleFilter(v)}
            options={[
              { value: 'candidate', label: tr('Ứng viên', 'Candidate') },
              { value: 'employer', label: tr('Nhà tuyển dụng', 'Employer') },
              { value: 'admin', label: tr('Quản trị viên', 'Admin') },
            ]}
          />
        </div>

        <Table<User>
          rowKey="_id"
          loading={isLoading}
          dataSource={data?.items || []}
          scroll={{ x: 680 }}
          columns={[
            {
              title: tr('Người dùng', 'User'),
              render: (_, r) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <SmartAvatar
                    src={r.avatar}
                    name={r.fullName || r.email}
                    className="job-card__logo"
                    style={{ width: 36, height: 36, fontSize: 14, borderRadius: 9 }}
                  />
                  <div>
                    <strong style={{ display: 'block', lineHeight: 1.3 }}>
                      {r.fullName || tr('Chưa đặt tên', 'Unnamed')}
                    </strong>
                    <span style={{ fontSize: 12.5, color: '#64748b' }}>{r.email}</span>
                  </div>
                </div>
              ),
            },
            {
              title: tr('Vai trò', 'Role'),
              render: (_, r) => (
                <Select<UserRole>
                  size="small"
                  value={r.role}
                  style={{ width: 155 }}
                  onChange={(role) => roleMutation.mutate({ id: r._id, role })}
                  options={[
                    { value: 'candidate', label: tr('Ứng viên', 'Candidate') },
                    { value: 'employer', label: tr('Nhà tuyển dụng', 'Employer') },
                    { value: 'admin', label: tr('Quản trị viên', 'Admin') },
                  ]}
                />
              ),
            },
            {
              title: tr('Trạng thái hoạt động', 'Active status'),
              render: (_, r) => (
                <Switch
                  checked={r.isActive}
                  disabled={r._id === currentUser?.id}
                  onChange={(checked) => statusMutation.mutate({ id: r._id, isActive: checked })}
                />
              ),
            },
            {
              title: tr('Thao tác', 'Actions'),
              width: 110,
              align: 'right',
              render: (_, r) => {
                const isSelf = r._id === currentUser?.id;
                return (
                  <Popconfirm
                    title={tr('Xóa tài khoản người dùng này?', 'Delete this user account?')}
                    description={tr(
                      'Hành động này sẽ xóa vĩnh viễn tài khoản cùng hồ sơ/tin đăng liên quan và không thể hoàn tác.',
                      'This permanently deletes the account and its related profile/jobs and cannot be undone.',
                    )}
                    okText={tr('Xóa', 'Delete')}
                    cancelText={tr('Hủy', 'Cancel')}
                    okButtonProps={{ danger: true, loading: deleteMutation.isPending }}
                    disabled={isSelf}
                    onConfirm={() => deleteMutation.mutate(r._id)}
                  >
                    <Button
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      disabled={isSelf}
                    >
                      {tr('Xóa', 'Delete')}
                    </Button>
                  </Popconfirm>
                );
              },
            },
          ]}
        />
      </Card>
    </>
  );
}
