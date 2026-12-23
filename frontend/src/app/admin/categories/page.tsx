'use client';

import { useEffect, useState } from 'react';
import { Button, Card, Form, Input, Modal, Popconfirm, Space, Table, Tag, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/error';
import { localizeCategoryName } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { adminService } from '@/services/admin.service';
import { jobsService } from '@/services/jobs.service';
import type { Category } from '@/types';

export default function AdminCategoriesPage() {
  const { lang, tr } = useLanguage();
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  const [editing, setEditing] = useState<Category | null>(null);
  const [clientReady, setClientReady] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    setClientReady(true);
  }, []);

  useEffect(() => {
    if (!editing) return;
    editForm.resetFields();
    editForm.setFieldsValue({
      name: editing.name,
      description: editing.description || '',
    });
  }, [editing, editForm]);

  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => jobsService.getCategories(),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['categories'] });

  const createMutation = useMutation({
    mutationFn: adminService.createCategory,
    onSuccess: () => {
      invalidate();
      form.resetFields();
      message.success(tr('Đã tạo danh mục việc làm mới', 'Category created'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể tạo danh mục', 'Could not create category'))),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { name?: string; description?: string } }) =>
      adminService.updateCategory(id, payload),
    onSuccess: () => {
      invalidate();
      setEditing(null);
      message.success(tr('Đã cập nhật danh mục', 'Category updated'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể cập nhật danh mục', 'Could not update category'))),
  });

  const deleteMutation = useMutation({
    mutationFn: adminService.deleteCategory,
    onSuccess: () => {
      invalidate();
      message.success(tr('Đã xóa danh mục', 'Category deleted'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể xóa danh mục', 'Could not delete category'))),
  });

  return (
    <>
      <div className="section__head" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="section__title">{tr('Quản lý danh mục việc làm', 'Job Categories Management')}</h1>
          <p className="section__subtitle">
            {tr(
              'Thêm, chỉnh sửa hoặc xóa các nhóm ngành nghề dùng khi đăng tin và lọc việc làm',
              'Create, update, or delete job categories used for posting and filtering jobs',
            )}
          </p>
        </div>
      </div>

      <Card title={tr('Thêm danh mục mới', 'Create New Category')} style={{ borderRadius: 14, marginBottom: 24 }}>
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={(v) =>
            createMutation.mutate({
              name: String(v.name || '').trim(),
              description: v.description ? String(v.description).trim() : undefined,
            })
          }
        >
          <div className="form-grid-2">
            <Form.Item
              name="name"
              label={tr('Tên danh mục', 'Category name')}
              rules={[{ required: true, message: tr('Nhập tên danh mục', 'Enter category name') }]}
            >
              <Input placeholder={tr('VD: Công nghệ thông tin', 'e.g. Information Technology')} />
            </Form.Item>
            <Form.Item name="description" label={tr('Mô tả ngắn', 'Short description')}>
              <Input placeholder={tr('Lĩnh vực phát triển phần mềm, AI, dữ liệu...', 'Software engineering, AI, data...')} />
            </Form.Item>
          </div>
          <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={createMutation.isPending}>
            {tr('Thêm danh mục', 'Add category')}
          </Button>
        </Form>
      </Card>

      <Card title={tr('Danh sách danh mục hiện hành', 'Existing Categories')} style={{ borderRadius: 14 }}>
        <Table<Category>
          rowKey="_id"
          loading={isLoading}
          dataSource={data?.items || []}
          scroll={{ x: 640 }}
          columns={[
            {
              title: tr('Tên danh mục', 'Category name'),
              dataIndex: 'name',
              render: (val: string) => (
                <strong style={{ color: '#0f172a' }}>{localizeCategoryName(val, lang)}</strong>
              ),
            },
            {
              title: 'Slug',
              dataIndex: 'slug',
              render: (slug?: string) => (
                <Tag style={{ fontFamily: 'monospace', margin: 0 }}>{slug || '—'}</Tag>
              ),
            },
            {
              title: tr('Mô tả', 'Description'),
              dataIndex: 'description',
              render: (desc?: string) => (
                <span style={{ color: '#64748b' }}>{desc || '—'}</span>
              ),
            },
            {
              title: tr('Thao tác', 'Actions'),
              width: 170,
              align: 'right',
              render: (_, r) => (
                <Space size={6} style={{ whiteSpace: 'nowrap' }}>
                  <Button
                    size="small"
                    icon={<EditOutlined />}
                    aria-label={tr('Sửa danh mục', 'Edit category')}
                    onClick={() => setEditing(r)}
                  >
                    {tr('Sửa', 'Edit')}
                  </Button>
                  <Popconfirm
                    title={tr('Xóa danh mục này?', 'Delete this category?')}
                    onConfirm={() => deleteMutation.mutate(r._id)}
                  >
                    <Button
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      aria-label={tr('Xóa danh mục', 'Delete category')}
                    />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {clientReady && (
        <Modal
          title={editing ? `${tr('Chỉnh sửa:', 'Edit:')} ${editing.name}` : tr('Chỉnh sửa danh mục', 'Edit category')}
          open={Boolean(editing)}
          onCancel={() => setEditing(null)}
          onOk={() => editForm.submit()}
          okText={tr('Lưu thay đổi', 'Save changes')}
          cancelText={tr('Hủy', 'Cancel')}
          confirmLoading={updateMutation.isPending}
          forceRender
        >
          <Form
            form={editForm}
            layout="vertical"
            requiredMark={false}
            onFinish={(v) => {
              if (!editing) return;
              updateMutation.mutate({
                id: editing._id,
                payload: {
                  name: String(v.name || '').trim(),
                  description: v.description ? String(v.description).trim() : '',
                },
              });
            }}
          >
            <Form.Item
              name="name"
              label={tr('Tên danh mục', 'Category name')}
              rules={[{ required: true, message: tr('Nhập tên danh mục', 'Enter category name') }]}
            >
              <Input />
            </Form.Item>
            <Form.Item name="description" label={tr('Mô tả ngắn', 'Short description')}>
              <Input.TextArea rows={3} />
            </Form.Item>
          </Form>
        </Modal>
      )}
    </>
  );
}
