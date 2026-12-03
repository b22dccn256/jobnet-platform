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
import AdminNav from '@/components/admin/AdminNav';
import { getErrorMessage } from '@/lib/error';
import {
  isCandidateSuggestionPackage,
  isProCustomWeightsPackage,
  syncCapabilityFeatures,
} from '@/lib/package-tier';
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

function renderScoringTag(r: PremiumPackage) {
  if (isProCustomWeightsPackage(r)) {
    return (
      <Tag color="purple" style={WRAP_TAG_STYLE}>
        Cho phép tùy chỉnh (Pro)
      </Tag>
    );
  }
  if (isCandidateSuggestionPackage(r)) {
    return (
      <Tag color="blue" style={WRAP_TAG_STYLE}>
        Mặc định 105đ
      </Tag>
    );
  }
  return <Tag style={WRAP_TAG_STYLE}>Chỉ đăng tin</Tag>;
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

function renderPackageSummary(r: PremiumPackage, withFeatures: boolean) {
  const features = getPackageDisplayFeatures(r);
  return (
    <div style={{ display: 'grid', gap: 4, minWidth: 0, overflowWrap: 'anywhere' }}>
      <span style={{ fontWeight: 600, color: '#0f172a', lineHeight: 1.35 }}>{r.name}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: '#1d4ed8' }}>
        {r.price.toLocaleString('vi-VN')} đ
      </span>
      <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 12.5, color: '#64748b' }}>
        {r.durationDays} ngày · {r.postLimit} tin
      </span>
      <div>{renderScoringTag(r)}</div>
      {withFeatures && features.length > 0 && (
        <div style={{ marginTop: 4 }}>{renderFeatures(r)}</div>
      )}
    </div>
  );
}

export default function AdminPackagesPage() {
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
      message.success('Đã cập nhật gói dịch vụ');
    },
    onError: (err) => message.error(getErrorMessage(err, 'Không thể cập nhật gói')),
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
      message.success('Đã thêm gói dịch vụ mới');
    },
    onError: (err) => message.error(getErrorMessage(err, 'Không thể tạo gói')),
  });

  const deleteMutation = useMutation({
    mutationFn: adminService.deletePackage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['premiumPackages'] });
      message.success('Đã xóa gói dịch vụ');
    },
  });

  return (
    <div className="container section">
      <AdminNav />

      <div className="section__head" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="section__title">Quản lý gói dịch vụ Premium</h1>
          <p className="section__subtitle">
            Thiết lập mức phí, hạn mức tin đăng và quyền lợi mở khóa gợi ý ứng viên cho doanh nghiệp
          </p>
        </div>
      </div>

      <Card title="Tạo gói đăng tin Premium mới" style={{ borderRadius: 14, marginBottom: 24 }}>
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
            <Form.Item name="name" label="Tên gói" rules={[{ required: true, message: 'Nhập tên gói' }]}>
              <Input placeholder="VD: Gói SME Chuyên Nghiệp" />
            </Form.Item>
            <Form.Item name="price" label="Giá gói (VND)" rules={[{ required: true, message: 'Nhập giá gói' }]}>
              <InputNumber style={{ width: '100%' }} min={0} step={100000} />
            </Form.Item>
            <Form.Item name="durationDays" label="Thời hạn (ngày)" initialValue={30}>
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
            <Form.Item name="postLimit" label="Số lượt đăng tin" initialValue={15}>
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
          </div>
          <Form.Item name="featuresText" label="Quyền lợi (phân cách bởi dấu phẩy)">
            <Input placeholder="Đăng tối đa 15 tin, Mở khóa gợi ý ứng viên 105 điểm" />
          </Form.Item>
          <div className="form-grid-2">
            <Form.Item
              name="allowCandidateSuggestion"
              label="Mở khóa Gợi ý ứng viên thông minh (chuẩn 105đ)"
              valuePropName="checked"
              initialValue={true}
            >
              <Switch checkedChildren="Có" unCheckedChildren="Không" />
            </Form.Item>
            <Form.Item
              name="allowCustomWeights"
              label="Mở khóa Tùy chỉnh đầu điểm 9 tiêu chí (Gói Pro)"
              valuePropName="checked"
              initialValue={false}
            >
              <Switch
                checkedChildren="Bật (Pro)"
                unCheckedChildren="Tắt"
                onChange={(checked) => {
                  if (checked) {
                    form.setFieldValue('allowCandidateSuggestion', true);
                  }
                }}
              />
            </Form.Item>
          </div>
          <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={createMutation.isPending}>
            Tạo gói dịch vụ
          </Button>
        </Form>
      </Card>

      <Card title="Danh sách các gói dịch vụ hiện hành" style={{ borderRadius: 14 }}>
        <Table<PremiumPackage>
          rowKey="_id"
          loading={isLoading}
          dataSource={data?.items || []}
          tableLayout="fixed"
          columns={[
            {
              title: 'Gói dịch vụ',
              width: compact ? undefined : '42%',
              render: (_, r) => renderPackageSummary(r, compact),
            },
            ...(compact
              ? []
              : [
                  {
                    title: 'Quyền lợi',
                    render: (_: unknown, r: PremiumPackage) => renderFeatures(r),
                  },
                ]),
            {
              title: '',
              width: 52,
              align: 'center' as const,
              render: (_, r) => (
                <Space direction="vertical" size={8}>
                  <Button
                    size="small"
                    aria-label="Chỉnh sửa gói dịch vụ"
                    icon={<EditOutlined />}
                    onClick={() => openEdit(r)}
                  />
                  <Popconfirm title="Xóa gói này?" onConfirm={() => deleteMutation.mutate(r._id)}>
                    <Button danger size="small" aria-label="Xóa gói dịch vụ" icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {clientReady && (
      <Modal
        title={editing ? `Chỉnh sửa: ${editing.name}` : 'Chỉnh sửa gói dịch vụ'}
        open={Boolean(editing)}
        onCancel={() => setEditing(null)}
        onOk={() => editForm.submit()}
        okText="Lưu thay đổi"
        cancelText="Hủy"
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
            <Form.Item name="name" label="Tên gói" rules={[{ required: true, message: 'Nhập tên gói' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="price" label="Giá gói (VND)" rules={[{ required: true, message: 'Nhập giá gói' }]}>
              <InputNumber style={{ width: '100%' }} min={0} step={100000} />
            </Form.Item>
            <Form.Item
              name="durationDays"
              label="Thời hạn (ngày)"
              rules={[{ required: true, message: 'Nhập thời hạn' }]}
            >
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
            <Form.Item
              name="postLimit"
              label="Số lượt đăng tin"
              rules={[{ required: true, message: 'Nhập số lượt đăng' }]}
            >
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
          </div>
          <Form.Item
            name="features"
            label="Quyền lợi"
            extra="Gõ nội dung rồi nhấn Enter để thêm; bấm × để xóa từng quyền lợi."
          >
            <Select mode="tags" tokenSeparators={[]} open={false} suffixIcon={null} />
          </Form.Item>
          <div className="form-grid-2">
            <Form.Item
              name="allowCandidateSuggestion"
              label="Mở khóa Gợi ý ứng viên thông minh (chuẩn 105đ)"
              valuePropName="checked"
            >
              <Switch
                checkedChildren="Có"
                unCheckedChildren="Không"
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
              label="Mở khóa Tùy chỉnh đầu điểm 9 tiêu chí (Gói Pro)"
              valuePropName="checked"
            >
              <Switch
                checkedChildren="Bật (Pro)"
                unCheckedChildren="Tắt"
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
            Đơn đã thanh toán giữ nguyên số tiền và số lượt đăng còn lại. Thay đổi quyền Gợi ý ứng viên /
            Tùy chỉnh 9 tiêu chí áp dụng ngay cho nhà tuyển dụng đang dùng gói này.
          </div>
        </Form>
      </Modal>
      )}
    </div>
  );
}
