'use client';

import { useRouter } from 'next/navigation';
import { Card, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmployerNav from '@/components/employer/EmployerNav';
import JobEditorForm from '@/components/employer/JobEditorForm';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { jobsService, type UpsertJobPayload } from '@/services/jobs.service';

export default function EmployerEditJobPage({ params }: { params: { id: string } }) {
  const { tr } = useLanguage();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', params.id],
    queryFn: () => jobsService.getJobById(params.id),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpsertJobPayload) => jobsService.updateJob(params.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myEmployerJobs'] });
      queryClient.invalidateQueries({ queryKey: ['job', params.id] });
      queryClient.invalidateQueries({ queryKey: ['recommendedCandidates', params.id] });
      message.success(tr('Đã cập nhật tin tuyển dụng (đang chờ duyệt lại)', 'Job updated (pending re-approval)'));
      router.push('/employer/jobs');
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Cập nhật thất bại', 'Update failed'))),
  });

  return (
    <div className="container section">
      <EmployerNav />
      <h1 className="section__title" style={{ marginBottom: 16 }}>
        {tr('Chỉnh sửa tin tuyển dụng', 'Edit Job Posting')}
      </h1>
      {isLoading || !job ? (
        <Card>{tr('Đang tải thông tin tin tuyển dụng...', 'Loading job details...')}</Card>
      ) : (
        <JobEditorForm
          initialJob={job}
          submitting={updateMutation.isPending}
          onSubmit={(payload) => updateMutation.mutate(payload)}
        />
      )}
    </div>
  );
}
