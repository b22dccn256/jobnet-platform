'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Card, Empty, Segmented, Skeleton, Tag, Tooltip, message } from 'antd';
import { BankOutlined, CheckOutlined, DeleteOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import JobCardItem from '@/components/common/JobCardItem';
import SmartAvatar from '@/components/common/SmartAvatar';
import RoleGuard from '@/components/common/RoleGuard';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { applicationsService } from '@/services/applications.service';

function SavedJobsContent() {
  const { tr } = useLanguage();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'jobs' | 'companies'>('jobs');

  const { data, isLoading } = useQuery({
    queryKey: ['savedJobs'],
    queryFn: () => applicationsService.getLikedJobs({ limit: 30 }),
  });

  const { data: followedData, isLoading: followedLoading } = useQuery({
    queryKey: ['followedCompanies'],
    queryFn: () => applicationsService.getFollowedCompanies({ limit: 50 }),
  });

  const unlikeMutation = useMutation({
    mutationFn: applicationsService.unlikeJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedJobs'] });
      message.success(tr('Đã bỏ lưu việc làm', 'Removed saved job'));
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: applicationsService.unfollowCompany,
    onSuccess: (_, companyId) => {
      queryClient.invalidateQueries({ queryKey: ['followedCompanies'] });
      queryClient.invalidateQueries({ queryKey: ['followingCompany', companyId] });
      queryClient.invalidateQueries({ queryKey: ['followersCount', companyId] });
      message.success(tr('Đã bỏ theo dõi công ty', 'Unfollowed company'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể bỏ theo dõi', 'Could not unfollow'))),
  });

  const savedJobs = (data?.items || []).filter((row) => row.job);
  const followedCompanies = (followedData?.items || []).filter((row) => row.company);

  return (
    <div className="container section">
      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Đã lưu & Theo dõi', 'Saved & Following')}</h1>
          <p className="section__subtitle">
            {tr(
              'Quản lý các vị trí việc làm đã lưu và doanh nghiệp bạn đang theo dõi để nhận tin mới',
              'Manage saved job postings and companies you follow for new openings',
            )}
          </p>
        </div>
        <Segmented<'jobs' | 'companies'>
          value={tab}
          onChange={(v) => setTab(v)}
          options={[
            { value: 'jobs', label: tr(`Việc làm đã lưu (${savedJobs.length})`, `Saved Jobs (${savedJobs.length})`) },
            {
              value: 'companies',
              label: tr(`Công ty theo dõi (${followedCompanies.length})`, `Following (${followedCompanies.length})`),
            },
          ]}
        />
      </div>

      {tab === 'jobs' ? (
        isLoading ? (
          <div className="job-grid">
            {[1, 2].map((i) => (
              <div key={i} className="job-card job-card--skeleton">
                <Skeleton active avatar paragraph={{ rows: 2 }} />
              </div>
            ))}
          </div>
        ) : savedJobs.length > 0 ? (
          <div className="job-grid">
            {savedJobs.map((row) => (
              <div key={row._id} style={{ position: 'relative' }}>
                <JobCardItem
                  job={row.job}
                  badge={
                    <Tooltip title={tr('Bỏ lưu', 'Remove')} mouseEnterDelay={0.3}>
                      <Button
                        size="small"
                        danger
                        data-no-nav="true"
                        aria-label={tr('Bỏ lưu việc làm', 'Remove saved job')}
                        icon={<DeleteOutlined />}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          unlikeMutation.mutate(row.job._id);
                        }}
                      />
                    </Tooltip>
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          <Card style={{ borderRadius: 14, textAlign: 'center', padding: '24px 16px' }}>
            <Empty description={tr('Chưa có công việc nào trong danh sách yêu thích', 'No saved jobs yet')}>
              <Link href="/jobs">
                <Button type="primary">{tr('Khám phá việc làm', 'Browse Jobs')}</Button>
              </Link>
            </Empty>
          </Card>
        )
      ) : followedLoading ? (
        <div className="category-grid">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <Skeleton active paragraph={{ rows: 2 }} />
            </Card>
          ))}
        </div>
      ) : followedCompanies.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
            gap: 16,
          }}
        >
          {followedCompanies.map((row) => {
            const comp = row.company;
            return (
              <Link key={row._id} href={`/companies/${comp._id}`} className="category-card">
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 10 }}>
                  <SmartAvatar
                    src={comp.logo}
                    name={comp.name}
                    fallbackIcon={<BankOutlined />}
                    className="job-card__logo"
                    style={{ width: 44, height: 44, fontSize: 18 }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        alignItems: 'flex-start',
                      }}
                    >
                      <h3 className="category-card__name" style={{ margin: '0 0 4px' }}>
                        {comp.name}
                      </h3>
                      <Tooltip title={tr('Bỏ theo dõi', 'Unfollow')} mouseEnterDelay={0.3}>
                        <Button
                          size="small"
                          data-no-nav="true"
                          icon={<CheckOutlined />}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            unfollowMutation.mutate(comp._id);
                          }}
                        >
                          {tr('Bỏ theo dõi', 'Unfollow')}
                        </Button>
                      </Tooltip>
                    </div>
                    {comp.industry && (
                      <Tag
                        color="blue"
                        style={{
                          maxWidth: '100%',
                          whiteSpace: 'normal',
                          height: 'auto',
                          lineHeight: 1.35,
                          marginInlineEnd: 0,
                        }}
                      >
                        {comp.industry}
                      </Tag>
                    )}
                  </div>
                </div>
                {comp.address && (
                  <p style={{ margin: '8px 0 0', fontSize: 12, color: '#64748b' }}>
                    <EnvironmentOutlined /> {comp.address}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      ) : (
        <Card style={{ borderRadius: 14, textAlign: 'center', padding: '24px 16px' }}>
          <Empty description={tr('Bạn chưa theo dõi công ty nào', "You aren't following any companies yet")}>
            <Link href="/companies">
              <Button type="primary">{tr('Xem danh sách công ty', 'Browse Companies')}</Button>
            </Link>
          </Empty>
        </Card>
      )}
    </div>
  );
}

export default function SavedJobsPage() {
  return (
    <RoleGuard allowedRoles={['candidate']}>
      <SavedJobsContent />
    </RoleGuard>
  );
}
