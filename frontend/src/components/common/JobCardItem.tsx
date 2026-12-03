'use client';

import Link from 'next/link';
import { Tag } from 'antd';
import { DollarCircleOutlined, EnvironmentOutlined } from '@ant-design/icons';
import SmartAvatar from '@/components/common/SmartAvatar';
import { formatSalary, getLevelLabel, getWorkModeLabel } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import type { Job } from '@/types';

export default function JobCardItem({ job, badge }: { job: Job; badge?: React.ReactNode }) {
  const { lang, tr } = useLanguage();
  const companyObj = typeof job.company === 'object' && job.company !== null ? job.company : null;
  const companyName = companyObj?.name || job.companyName || tr('Doanh nghiệp tuyển dụng', 'Hiring Company');
  const companyLogo = companyObj?.logo || job.companyLogo;

  return (
    <Link href={`/jobs/${job._id}`} prefetch={true} className="job-card">
      <SmartAvatar src={companyLogo} name={companyName} className="job-card__logo" />

      <div className="job-card__body">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
          <h3 className="job-card__title">{job.title}</h3>
          {badge}
        </div>
        <p className="job-card__company">{companyName}</p>

        <div className="job-card__meta">
          <Tag color="green" icon={<DollarCircleOutlined />}>
            {formatSalary(job.salaryMin, job.salaryMax, lang)}
          </Tag>
          {job.location && <Tag icon={<EnvironmentOutlined />}>{job.location}</Tag>}
          {job.workMode && <Tag color="blue">{getWorkModeLabel(job.workMode, lang)}</Tag>}
          {job.level && <Tag>{getLevelLabel(job.level, lang)}</Tag>}
        </div>

        {job.skills && job.skills.length > 0 && (
          <div className="job-card__skills">
            {job.skills.slice(0, 4).map((skill) => (
              <span key={skill} className="skill-chip">
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
