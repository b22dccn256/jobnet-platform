'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Segmented, Space, message } from 'antd';
import { ArrowLeftOutlined, DownloadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import CvPaperPreview from '@/components/candidate/CvPaperPreview';
import EmployerNav from '@/components/employer/EmployerNav';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { cvService } from '@/services/cv.service';
import type { CvTemplateType } from '@/types';

export default function EmployerCandidateDetailPage({ params }: { params: { id: string } }) {
  const { tr } = useLanguage();
  const router = useRouter();
  const [template, setTemplate] = useState<CvTemplateType | undefined>(undefined);
  const [downloading, setDownloading] = useState(false);

  const { data: cv, isLoading } = useQuery({
    queryKey: ['candidateCv', params.id],
    queryFn: () => cvService.getCandidateCv(params.id),
  });

  const activeTemplate = template || cv?.profile?.cvTemplate || 'modern';

  return (
    <div className="container section">
      <EmployerNav />

      <div className="section__head" style={{ marginBottom: 18 }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => router.back()}>
            {tr('Quay lại', 'Back')}
          </Button>
          <strong style={{ fontSize: 18 }}>
            {tr('Chi tiết CV ứng viên', 'Candidate CV details')}{' '}
            {cv?.profile?.fullName ? `– ${cv.profile.fullName}` : ''}
          </strong>
        </Space>

        {cv && (
          <Space wrap>
            <Segmented<CvTemplateType>
              value={activeTemplate}
              onChange={(v) => setTemplate(v)}
              options={[
                { value: 'modern', label: tr('Hiện đại', 'Modern') },
                { value: 'classic', label: tr('Cổ điển', 'Classic') },
                { value: 'minimal', label: tr('Tối giản', 'Minimal') },
              ]}
            />
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              loading={downloading}
              onClick={async () => {
                try {
                  setDownloading(true);
                  await cvService.downloadPdfBlob(
                    `/cv/candidate/${params.id}/pdf?template=${activeTemplate}`,
                  );
                } catch (err) {
                  message.error(getErrorMessage(err, tr('Không thể tải PDF', 'Could not download PDF')));
                } finally {
                  setDownloading(false);
                }
              }}
            >
              {tr('Tải CV PDF', 'Download CV PDF')}
            </Button>
          </Space>
        )}
      </div>

      {isLoading || !cv ? (
        <Card>{tr('Đang tải hồ sơ ứng viên...', 'Loading candidate profile...')}</Card>
      ) : (
        <CvPaperPreview cv={cv} template={activeTemplate} />
      )}
    </div>
  );
}
