'use client';

import { Button, Card, Form, Input, InputNumber, Select } from 'antd';
import { useQuery } from '@tanstack/react-query';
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
  const { lang, tr } = useLanguage();
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => jobsService.getCategories(),
  });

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
      <Form
        layout="vertical"
        disabled={disabled}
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
