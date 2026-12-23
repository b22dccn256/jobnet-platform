'use client';

import { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  message,
} from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/error';
import {
  isCandidateSuggestionPackage,
  isProCustomWeightsPackage,
  syncCapabilityFeatures,
} from '@/lib/package-tier';
import { useLanguage } from '@/providers/LanguageProvider';
import { adminService } from '@/services/admin.service';
import { employerService } from '@/services/employer.service';
import type { PremiumPackage } from '@/types';

const WRAP_TAG_STYLE: React.CSSProperties = {
  margin: 0,
  whiteSpace: 'normal',
  wordBreak: 'break-word',
  height: 'auto',
  lineHeight: 1.45,
  paddingBlock: 2,
  maxWidth: '100%',
};

function renderScoringTag(r: PremiumPackage, tr: (vi: string, en: string) => string) {
  if (isProCustomWeightsPackage(r)) {
    return (
      <Tag color="purple" style={WRAP_TAG_STYLE}>
        {tr('Cho phép tùy chỉnh (Pro)', 'Custom weights (Pro)')}
      </Tag>
    );
  }
  if (isCandidateSuggestionPackage(r)) {
    return (
      <Tag color="blue" style={WRAP_TAG_STYLE}>
        {tr('Mặc định 105đ', 'Standard 105pt')}
      </Tag>
    );
  }
  return <Tag style={WRAP_TAG_STYLE}>{tr('Chỉ đăng tin', 'Job posting only')}</Tag>;
}

function getPackageDisplayFeatures(r: PremiumPackage) {
  return syncCapabilityFeatures(
    r.features || [],
    isCandidateSuggestionPackage(r),
    isProCustomWeightsPackage(r),
  );
}

function renderFeatures(r: PremiumPackage) {
  const list = getPackageDisplayFeatures(r);
  return (
    <Space size={[6, 6]} wrap style={{ maxWidth: '100%' }}>
      {list.map((f) => (
        <Tag key={f} style={WRAP_TAG_STYLE}>
          {f}
        </Tag>
      ))}
    </Space>
  );
}

function renderPackageSummary(
  r: PremiumPackage,
  withFeatures: boolean,
  tr: (vi: string, en: string) => string,
) {
  const features = getPackageDisplayFeatures(r);
  return (
    <div style={{ display: 'grid', gap: 4, minWidth: 0, overflowWrap: 'anywhere' }}>
      <span style={{ fontWeight: 600, color: '#0f172a', lineHeight: 1.35 }}>{r.name}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: '#1d4ed8' }}>
        {r.price.toLocaleString('vi-VN')} đ
      </span>
      <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 12.5, color: '#64748b' }}>
        {r.durationDays} {tr('ngày', 'days')} · {r.postLimit} {tr('tin', 'posts')}
      </span>
      <div>{renderScoringTag(r, tr)}</div>
      {withFeatures && features.length > 0 && (
        <div style={{ marginTop: 4 }}>{renderFeatures(r)}</div>
      )}
    </div>
  );
}

export default function AdminPackagesPage() {
  const { tr } = useLanguage();
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  const [editing, setEditing] = useState<PremiumPackage | null>(null);
  const queryClient = useQueryClient();
  const screens = Grid.useBreakpoint();
  // Màn hình hẹp (< 768px): gộp Quyền lợi vào ngay dưới thông tin gói thay vì chia cột.
  const compact = screens.md === false;

  const openEdit = (pkg: PremiumPackage) => {
    setEditing(pkg);
  };

  // Modal (portal) chỉ render sau khi mount phía client để tránh lệch HTML giữa server và client.
  const [clientReady, setClientReady] = useState(false);
  useEffect(() => setClientReady(true), []);

  // Mỗi lần mở modal cho một gói, nạp lại toàn bộ giá trị của đúng gói đó (sau khi Form đã mount),
  // tránh việc instance form giữ lại dữ liệu của gói đã mở trước đó.
  useEffect(() => {
    if (!editing) return;
    const allowSuggestion = isCandidateSuggestionPackage(editing);
    const allowPro = isProCustomWeightsPackage(editing);
    editForm.resetFields();
    editForm.setFieldsValue({
      name: editing.name,
      price: editing.price,
      durationDays: editing.durationDays,
      postLimit: editing.postLimit,
      features: syncCapabilityFeatures(editing.features || [], allowSuggestion, allowPro),
      allowCandidateSuggestion: allowSuggestion,
      allowCustomWeights: allowPro,
    });
  }, [editing, editForm]);

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<PremiumPackage> }) =>
      adminService.updatePackage(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['premiumPackages'] });
      // Quyền lợi gói ảnh hưởng tới hạn mức/quyền của nhà tuyển dụng đang dùng gói.
      queryClient.invalidateQueries({ queryKey: ['activePremium'] });
      queryClient.invalidateQueries({ queryKey: ['myPremiumOrders'] });
      setEditing(null);
      message.success(tr('Đã cập nhật gói dịch vụ', 'Package updated'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể cập nhật gói', 'Could not update package'))),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['premiumPackages'],
    queryFn: () => employerService.getPackages(),
  });

  const createMutation = useMutation({
    mutationFn: adminService.createPackage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['premiumPackages'] });
      form.resetFields();
      message.success(tr('Đã thêm gói dịch vụ mới', 'New package created'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể tạo gói', 'Could not create package'))),
  });

  const deleteMutation = useMutation({
    mutationFn: adminService.deletePackage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['premiumPackages'] });
      message.success(tr('Đã xóa gói dịch vụ', 'Package deleted'));
    },
  });

  return (
    <>
      <div className="section__head" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="section__title">{tr('Quản lý gói dịch vụ Premium', 'Manage Premium Packages')}</h1>
          <p className="section__subtitle">
            {tr(
              'Thiết lập mức phí, hạn mức tin đăng và quyền lợi mở khóa gợi ý ứng viên cho doanh nghiệp',
              'Configure pricing, job posting limits, and candidate matching permissions for employers',
            )}
          </p>
        </div>
      </div>

      <Card title={tr('Tạo gói đăng tin Premium mới', 'Create New Premium Package')} style={{ borderRadius: 14, marginBottom: 24 }}>
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={(v) => {
            const allowPro = Boolean(v.allowCustomWeights);
            const allowSuggestion = Boolean(allowPro || v.allowCandidateSuggestion);
            const rawFeatures = String(v.featuresText || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            createMutation.mutate({
              name: v.name,
              price: v.price,
              durationDays: v.durationDays,
              postLimit: v.postLimit,
              allowCandidateSuggestion: allowSuggestion,
              allowCustomWeights: allowPro,
              features: syncCapabilityFeatures(rawFeatures, allowSuggestion, allowPro),
            });
          }}
        >
          <div className="form-grid-2">
            <Form.Item
              name="name"
              label={tr('Tên gói', 'Package name')}
              rules={[{ required: true, message: tr('Nhập tên gói', 'Enter package name') }]}
            >
              <Input placeholder={tr('VD: Gói SME Chuyên Nghiệp', 'e.g. SME Professional Plan')} />
            </Form.Item>
            <Form.Item
              name="price"
              label={tr('Giá gói (VND)', 'Price (VND)')}
              rules={[{ required: true, message: tr('Nhập giá gói', 'Enter price') }]}
            >
              <InputNumber style={{ width: '100%' }} min={0} step={100000} />
            </Form.Item>
            <Form.Item name="durationDays" label={tr('Thời hạn (ngày)', 'Duration (days)')} initialValue={30}>
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
            <Form.Item name="postLimit" label={tr('Số lượt đăng tin', 'Job post limit')} initialValue={15}>
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
          </div>
          <Form.Item name="featuresText" label={tr('Quyền lợi (phân cách bởi dấu phẩy)', 'Features (comma-separated)')}>
            <Input placeholder={tr('Đăng tối đa 15 tin, Mở khóa gợi ý ứng viên 105 điểm', 'Up to 15 job posts, Unlock 105-point candidate matching')} />
          </Form.Item>
          <div className="form-grid-2" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Form.Item name="allowCandidateSuggestion" valuePropName="checked" initialValue={true} noStyle>
                <Switch />
              </Form.Item>
              <span style={{ fontWeight: 500, color: '#0f172a' }}>
                {tr('Mở khóa Gợi ý ứng viên thông minh (chuẩn 105đ)', 'Unlock Smart Candidate Matching (standard 105pt)')}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Form.Item name="allowCustomWeights" valuePropName="checked" initialValue={false} noStyle>
                <Switch
                  onChange={(checked) => {
                    if (checked) {
                      form.setFieldValue('allowCandidateSuggestion', true);
                    }
                  }}
                />
              </Form.Item>
              <span style={{ fontWeight: 500, color: '#0f172a' }}>
                {tr('Mở khóa Tùy chỉnh đầu điểm 9 tiêu chí (Gói Pro)', 'Unlock Custom 9-Criteria Weights (Pro)')}
              </span>
            </div>
          </div>
          <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={createMutation.isPending}>
            {tr('Tạo gói dịch vụ', 'Create package')}
          </Button>
        </Form>
      </Card>

      <Card title={tr('Danh sách các gói dịch vụ hiện hành', 'Active Service Packages')} style={{ borderRadius: 14 }}>
        <Table<PremiumPackage>
          rowKey="_id"
          loading={isLoading}
          dataSource={data?.items || []}
          tableLayout="fixed"
          columns={[
            {
              title: tr('Gói dịch vụ', 'Package'),
              width: compact ? undefined : '42%',
              render: (_, r) => renderPackageSummary(r, compact, tr),
            },
            ...(compact
              ? []
              : [
                  {
                    title: tr('Quyền lợi', 'Benefits'),
                    render: (_: unknown, r: PremiumPackage) => renderFeatures(r),
                  },
                ]),
            {
              title: tr('Thao tác', 'Actions'),
              width: 100,
              align: 'right' as const,
              render: (_, r) => (
                <Space size={8} style={{ whiteSpace: 'nowrap' }}>
                  <Button
                    size="small"
                    aria-label={tr('Chỉnh sửa gói dịch vụ', 'Edit package')}
                    icon={<EditOutlined />}
                    onClick={() => openEdit(r)}
                  />
                  <Popconfirm title={tr('Xóa gói này?', 'Delete this package?')} onConfirm={() => deleteMutation.mutate(r._id)}>
                    <Button danger size="small" aria-label={tr('Xóa gói dịch vụ', 'Delete package')} icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {clientReady && (
      <Modal
        title={editing ? `${tr('Chỉnh sửa:', 'Edit:')} ${editing.name}` : tr('Chỉnh sửa gói dịch vụ', 'Edit service package')}
        open={Boolean(editing)}
        onCancel={() => setEditing(null)}
        onOk={() => editForm.submit()}
        okText={tr('Lưu thay đổi', 'Save changes')}
        cancelText={tr('Hủy', 'Cancel')}
        confirmLoading={updateMutation.isPending}
        forceRender
        width={640}
      >
        <Form
          form={editForm}
          layout="vertical"
          requiredMark={false}
          onFinish={(v) => {
            if (!editing) return;
            const allowPro = Boolean(v.allowCustomWeights);
            const allowSuggestion = Boolean(allowPro || v.allowCandidateSuggestion);
            const rawFeatures = (v.features || [])
              .map((s: string) => String(s).trim())
              .filter(Boolean);
            updateMutation.mutate({
              id: editing._id,
              payload: {
                name: v.name,
                price: v.price,
                durationDays: v.durationDays,
                postLimit: v.postLimit,
                features: syncCapabilityFeatures(rawFeatures, allowSuggestion, allowPro),
                allowCandidateSuggestion: allowSuggestion,
                allowCustomWeights: allowPro,
              },
            });
          }}
        >
          <div className="form-grid-2">
            <Form.Item
              name="name"
              label={tr('Tên gói', 'Package name')}
              rules={[{ required: true, message: tr('Nhập tên gói', 'Enter package name') }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="price"
              label={tr('Giá gói (VND)', 'Price (VND)')}
              rules={[{ required: true, message: tr('Nhập giá gói', 'Enter price') }]}
            >
              <InputNumber style={{ width: '100%' }} min={0} step={100000} />
            </Form.Item>
            <Form.Item
              name="durationDays"
              label={tr('Thời hạn (ngày)', 'Duration (days)')}
              rules={[{ required: true, message: tr('Nhập thời hạn', 'Enter duration') }]}
            >
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
            <Form.Item
              name="postLimit"
              label={tr('Số lượt đăng tin', 'Job post limit')}
              rules={[{ required: true, message: tr('Nhập số lượt đăng', 'Enter post limit') }]}
            >
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
          </div>
          <Form.Item
            name="features"
            label={tr('Quyền lợi', 'Benefits')}
            extra={tr('Gõ nội dung rồi nhấn Enter để thêm; bấm × để xóa từng quyền lợi.', 'Type and press Enter to add; click × to remove a benefit.')}
          >
            <Select mode="tags" tokenSeparators={[]} open={false} suffixIcon={null} />
          </Form.Item>
          <div className="form-grid-2">
            <Form.Item
              name="allowCandidateSuggestion"
              label={tr('Mở khóa Gợi ý ứng viên thông minh (chuẩn 105đ)', 'Unlock Smart Candidate Matching (standard 105pt)')}
              valuePropName="checked"
            >
              <Switch
                checkedChildren={tr('Có', 'Yes')}
                unCheckedChildren={tr('Không', 'No')}
                onChange={(checked) => {
                  const nextPro = checked ? Boolean(editForm.getFieldValue('allowCustomWeights')) : false;
                  const currentFeatures = (editForm.getFieldValue('features') || []) as string[];
                  editForm.setFieldsValue({
                    allowCustomWeights: nextPro,
                    features: syncCapabilityFeatures(currentFeatures, checked, nextPro),
                  });
                }}
              />
            </Form.Item>
            <Form.Item
              name="allowCustomWeights"
              label={tr('Mở khóa Tùy chỉnh đầu điểm 9 tiêu chí (Gói Pro)', 'Unlock Custom 9-Criteria Weights (Pro)')}
              valuePropName="checked"
            >
              <Switch
                checkedChildren={tr('Bật (Pro)', 'On (Pro)')}
                unCheckedChildren={tr('Tắt', 'Off')}
                onChange={(checked) => {
                  const nextSuggestion = checked
                    ? true
                    : Boolean(editForm.getFieldValue('allowCandidateSuggestion'));
                  const currentFeatures = (editForm.getFieldValue('features') || []) as string[];
                  editForm.setFieldsValue({
                    allowCandidateSuggestion: nextSuggestion,
                    features: syncCapabilityFeatures(currentFeatures, nextSuggestion, checked),
                  });
                }}
              />
            </Form.Item>
          </div>
          <div style={{ fontSize: 12.5, color: '#64748b', lineHeight: 1.55 }}>
            {tr(
              'Đơn đã thanh toán giữ nguyên số tiền và số lượt đăng còn lại. Thay đổi quyền Gợi ý ứng viên / Tùy chỉnh 9 tiêu chí áp dụng ngay cho nhà tuyển dụng đang dùng gói này.',
              'Paid orders keep their amount and remaining post quota. Changes to Smart Matching / Custom 9-Criteria weights apply immediately to employers currently on this plan.',
            )}
          </div>
        </Form>
      </Modal>
      )}
    </>
  );
}
