'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Card, Form, Input, InputNumber, Modal, Select, Upload, message } from 'antd';
import { ExclamationCircleOutlined, FileTextOutlined, UploadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/error';
import { localizeCategoryName } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { jobsService, type UpsertJobPayload } from '@/services/jobs.service';
import type { Job } from '@/types';

interface Props {
  initialJob?: Job;
  submitting: boolean;
  disabled?: boolean;
  onSubmit: (payload: UpsertJobPayload) => void;
}

export default function JobEditorForm({ initialJob, submitting, disabled = false, onSubmit }: Props) {
  const router = useRouter();
  const { lang, tr } = useLanguage();
  const [form] = Form.useForm();
  const [parsingJd, setParsingJd] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const submittedRef = useRef(false);
  const isCreateMode = !initialJob;
  const shouldWarnLeave = isCreateMode && isDirty && !submittedRef.current;

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => jobsService.getCategories(),
  });

  useEffect(() => {
    if (!shouldWarnLeave) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    const handleDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      const nextUrl = new URL(anchor.href, window.location.href);
      if (
        nextUrl.origin === window.location.origin &&
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search
      ) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      Modal.confirm({
        title: tr('Xác nhận rời khỏi trang đăng tin?', 'Leave new job posting page?'),
        icon: <ExclamationCircleOutlined />,
        content: tr(
          'Bạn đang có thông tin chưa lưu. Nếu chuyển sang trang khác, toàn bộ thông tin đang điền sẽ bị xóa bỏ.',
          'You have unsaved changes. If you leave this page, all entered information will be cleared.',
        ),
        okText: tr('Rời đi & xóa thông tin', 'Leave & discard'),
        okButtonProps: { danger: true },
        cancelText: tr('Ở lại tiếp tục', 'Stay here'),
        onOk: () => {
          submittedRef.current = true;
          form.resetFields();
          setIsDirty(false);
          if (nextUrl.origin === window.location.origin) {
            router.push(`${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
          } else {
            window.location.href = nextUrl.href;
          }
        },
      });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, [shouldWarnLeave, form, router, tr]);

  const handleImportJd = async (file: File) => {
    setParsingJd(true);
    try {
      const res = await jobsService.parseJdFile(file);
      const p = res.parsed || {};
      const nextValues: Record<string, unknown> = {};

      if (p.title) nextValues.title = p.title;
      if (p.location) nextValues.location = p.location;
      if (p.workMode) nextValues.workMode = p.workMode;
      if (p.level) nextValues.level = p.level;
      if (p.education) nextValues.education = p.education;
      if (typeof p.salaryMin === 'number') nextValues.salaryMin = p.salaryMin;
      if (typeof p.salaryMax === 'number') nextValues.salaryMax = p.salaryMax;
      if (p.deadline) nextValues.deadline = p.deadline;
      if (Array.isArray(p.skills) && p.skills.length > 0) {
        nextValues.skillsText = p.skills.join(', ');
      }
      if (p.description) nextValues.description = p.description;
      if (p.requirements) nextValues.requirements = p.requirements;
      if (p.benefits) nextValues.benefits = p.benefits;

      if (p.categoryHint && categories?.items?.length) {
        const hint = p.categoryHint.toLowerCase();
        const matchedCat = categories.items.find(
          (c) =>
            c.name.toLowerCase().includes(hint) ||
            hint.includes(c.name.toLowerCase()),
        );
        if (matchedCat) {
          nextValues.category = matchedCat._id;
        }
      }

      form.setFieldsValue(nextValues);
      if (Object.keys(nextValues).length > 0) {
        setIsDirty(true);
      }
      message.success(
        res.mode === 'llm'
          ? tr(
              `Đã bóc tách file "${res.filename}" bằng AI và điền sẵn vào form. Vui lòng kiểm tra lại trước khi đăng tin.`,
              `Parsed "${res.filename}" with AI and pre-filled the form. Please review before publishing.`,
            )
          : tr(
              `Đã đọc file "${res.filename}" (chế độ cơ bản). Vui lòng kiểm tra và bổ sung các trường còn thiếu.`,
              `Read "${res.filename}" (basic mode). Please review and complete any missing fields.`,
            ),
      );
    } catch (err) {
      message.error(
        getErrorMessage(
          err,
          tr('Không thể bóc tách nội dung từ file JD', 'Could not parse JD file'),
        ),
      );
    } finally {
      setParsingJd(false);
    }
  };

  const initialCategoryObj =
    initialJob?.category && typeof initialJob.category === 'object' ? initialJob.category : null;
  const initialCategory = initialCategoryObj
    ? initialCategoryObj._id
    : (initialJob?.category as string | undefined);

  const baseOptions = (categories?.items || []).map((c) => ({
    value: c._id,
    label: localizeCategoryName(c.name, lang),
  }));
  const categoryOptions =
    initialCategoryObj && !baseOptions.some((o) => o.value === initialCategoryObj._id)
      ? [
          {
            value: initialCategoryObj._id,
            label: localizeCategoryName(initialCategoryObj.name, lang),
          },
          ...baseOptions,
        ]
      : baseOptions;

  return (
    <Card style={{ borderRadius: 14 }}>
      {!initialJob && (
        <Alert
          type="info"
          showIcon
          icon={<FileTextOutlined />}
          style={{ marginBottom: 20, borderRadius: 10 }}
          message={tr(
            'Đăng tin nhanh từ file mô tả công việc (JD)',
            'Quick post from a Job Description (JD) file',
          )}
          description={tr(
            'Hỗ trợ .pdf, .docx, .txt, .md (tối đa 5MB). Hệ thống sẽ tự bóc tách và điền sẵn vào form để bạn kiểm tra trước khi đăng.',
            'Supports .pdf, .docx, .txt, .md (max 5MB). Fields will be extracted and pre-filled for your review before publishing.',
          )}
          action={
            <Upload
              accept=".pdf,.docx,.txt,.md"
              showUploadList={false}
              disabled={disabled || parsingJd}
              beforeUpload={(file) => {
                void handleImportJd(file as unknown as File);
                return false;
              }}
            >
              <Button
                icon={<UploadOutlined />}
                loading={parsingJd}
                disabled={disabled}
              >
                {tr('Import file JD', 'Import JD file')}
              </Button>
            </Upload>
          }
        />
      )}

      <Form
        form={form}
        layout="vertical"
        disabled={disabled}
        onValuesChange={() => {
          if (isCreateMode && !isDirty) {
            setIsDirty(true);
          }
        }}
        initialValues={{
          title: initialJob?.title,
          category: initialCategory,
          location: initialJob?.location || 'Hà Nội',
          workMode: initialJob?.workMode || 'onsite',
          level: initialJob?.level || 'junior',
          education: initialJob?.education || 'Đại học',
          salaryMin: initialJob?.salaryMin,
          salaryMax: initialJob?.salaryMax,
          deadline: initialJob?.deadline ? initialJob.deadline.slice(0, 10) : undefined,
          skillsText: (initialJob?.skills || []).join(', '),
          description: initialJob?.description,
          requirements: initialJob?.requirements,
          benefits: initialJob?.benefits,
        }}
        onFinish={(values) => {
          submittedRef.current = true;
          setIsDirty(false);
          const skills = String(values.skillsText || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          onSubmit({
            title: values.title,
            category: values.category,
            location: values.location,
            workMode: values.workMode,
            level: values.level,
            education: values.education,
            salaryMin: values.salaryMin,
            salaryMax: values.salaryMax,
            deadline: values.deadline ? new Date(values.deadline).toISOString() : undefined,
            skills,
            description: values.description,
            requirements: values.requirements,
            benefits: values.benefits,
          });
        }}
      >
        <div className="form-grid-2">
          <Form.Item name="title" label={tr('Tiêu đề vị trí tuyển dụng', 'Job title')} rules={[{ required: true }]}>
            <Input placeholder={tr('VD: Backend NestJS Developer', 'e.g. Backend NestJS Developer')} />
          </Form.Item>
          <Form.Item name="category" label={tr('Danh mục nghề nghiệp', 'Job category')}>
            <Select
              allowClear
              loading={categoriesLoading}
              placeholder={tr('Chọn danh mục nghề nghiệp', 'Select job category')}
              options={categoryOptions}
            />
          </Form.Item>
          <Form.Item name="location" label={tr('Địa điểm làm việc', 'Work location')}>
            <Input placeholder={tr('VD: Hà Nội', 'e.g. Hanoi')} />
          </Form.Item>
          <Form.Item name="workMode" label={tr('Hình thức làm việc', 'Work mode')}>
            <Select
              options={[
                { value: 'onsite', label: tr('Tại văn phòng (Onsite)', 'Onsite') },
                { value: 'remote', label: tr('Từ xa (Remote)', 'Remote') },
                { value: 'hybrid', label: tr('Linh hoạt (Hybrid)', 'Hybrid') },
              ]}
            />
          </Form.Item>
          <Form.Item name="level" label={tr('Cấp bậc yêu cầu', 'Required level')}>
            <Select
              options={[
                { value: 'intern', label: 'Intern' },
                { value: 'junior', label: 'Junior' },
                { value: 'middle', label: 'Middle' },
                { value: 'senior', label: 'Senior' },
              ]}
            />
          </Form.Item>
          <Form.Item name="education" label={tr('Yêu cầu học vấn', 'Education requirement')}>
            <Input placeholder={tr('VD: Đại học / Cao đẳng', 'e.g. Bachelor / College')} />
          </Form.Item>
          <Form.Item name="salaryMin" label={tr('Lương tối thiểu (VND)', 'Minimum salary (VND)')}>
            <InputNumber style={{ width: '100%' }} min={0} step={1000000} />
          </Form.Item>
          <Form.Item name="salaryMax" label={tr('Lương tối đa (VND)', 'Maximum salary (VND)')}>
            <InputNumber style={{ width: '100%' }} min={0} step={1000000} />
          </Form.Item>
          <Form.Item name="deadline" label={tr('Hạn nộp hồ sơ', 'Application deadline')}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="skillsText" label={tr('Kỹ năng yêu cầu (phân cách bởi dấu phẩy)', 'Required skills (comma-separated)')}>
            <Input placeholder="TypeScript, NestJS, MongoDB" />
          </Form.Item>
        </div>

        <Form.Item name="description" label={tr('Mô tả công việc', 'Job description')}>
          <Input.TextArea rows={4} />
        </Form.Item>
        <Form.Item name="requirements" label={tr('Yêu cầu ứng viên', 'Requirements')}>
          <Input.TextArea rows={4} />
        </Form.Item>
        <Form.Item name="benefits" label={tr('Quyền lợi', 'Benefits')}>
          <Input.TextArea rows={3} />
        </Form.Item>

        <Button type="primary" htmlType="submit" loading={submitting} size="large">
          {initialJob
            ? tr('Lưu thay đổi (gửi duyệt lại)', 'Save changes (resubmit for review)')
            : tr('Đăng tin tuyển dụng', 'Publish job posting')}
        </Button>
      </Form>
    </Card>
  );
}
