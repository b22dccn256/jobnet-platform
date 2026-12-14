'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Button, Card, Empty, Skeleton, Tag } from 'antd';
import { FileTextOutlined, StarFilled } from '@ant-design/icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import JobCardItem from '@/components/common/JobCardItem';
import { InfiniteScrollSentinel } from '@/components/common/MotionPrimitives';
import RoleGuard from '@/components/common/RoleGuard';
import { useLanguage } from '@/providers/LanguageProvider';
import { employerService } from '@/services/employer.service';
import type { JobRecommendationItem } from '@/types';

const PAGE_SIZE = 20;

const RANK_COLOR: Record<string, string> = {
  EXCELLENT: 'green',
  GOOD: 'blue',
  FAIR: 'orange',
  WEAK: 'default',
};

function RecommendedJobsContent() {
  const { tr } = useLanguage();
  const rankLabels: Record<string, string> = {
    EXCELLENT: tr('Rất phù hợp', 'Excellent Match'),
    GOOD: tr('Phù hợp tốt', 'Good Match'),
    FAIR: tr('Khá phù hợp', 'Fair Match'),
    WEAK: tr('Cân nhắc', 'Consider'),
  };

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['recommendedJobsInfinite'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => employerService.getRecommendedJobs({ page: pageParam, limit: PAGE_SIZE }),
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + (p.items?.length || 0), 0);
      if (loaded >= (lastPage.total || 0) || !lastPage.items?.length) {
        return undefined;
      }
      return allPages.length + 1;
    },
  });

  const allItems = useMemo(() => {
    const seen = new Set<string>();
    const list: JobRecommendationItem[] = [];
    for (const page of data?.pages || []) {
      for (const item of page.items || []) {
        if (!seen.has(item.job._id)) {
          seen.add(item.job._id);
          list.push(item);
        }
      }
    }
    return list;
  }, [data]);

  const totalItems = data?.pages?.[0]?.total ?? allItems.length;

  return (
    <div className="container section">
      <div className="section__head">
        <div>
          <h1 className="section__title">
            {tr('Việc làm gợi ý phù hợp với hồ sơ của bạn', 'Jobs Recommended for Your Profile')}
          </h1>
          <p className="section__subtitle">
            {tr(
              'Hệ thống tự động đối chiếu kỹ năng, kinh nghiệm, cấp bậc, mức lương và địa điểm từ hồ sơ CV của bạn',
              'Automatically matched against your CV skills, experience, level, expected salary, and location',
            )}
          </p>
        </div>
        <Link href="/cv">
          <Button type="primary" ghost icon={<FileTextOutlined />}>
            {tr('Cập nhật CV để tăng độ phù hợp', 'Boost Match in CV')}
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="job-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="job-card job-card--skeleton">
              <Skeleton active avatar paragraph={{ rows: 2 }} />
            </div>
          ))}
        </div>
      ) : allItems.length > 0 ? (
        <>
          <div className="job-grid">
            {allItems.map((item) => (
              <JobCardItem
                key={item.job._id}
                job={item.job}
                topBadge={
                  <Tag
                    color={RANK_COLOR[item.rank]}
                    icon={<StarFilled />}
                    style={{ margin: 0, fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}
                  >
                    {tr(`Phù hợp ${item.percent}%`, `${item.percent}% Match`)} ·{' '}
                    {rankLabels[item.rank] || item.rank}
                  </Tag>
                }
              />
            ))}
          </div>

          <InfiniteScrollSentinel
            loadedCount={allItems.length}
            totalCount={totalItems}
            batchSize={PAGE_SIZE}
            hasNextPage={Boolean(hasNextPage)}
            isFetchingNextPage={isFetchingNextPage}
            onLoadMore={() => fetchNextPage()}
            itemLabelVi="việc làm gợi ý"
            itemLabelEn="recommended jobs"
          />
        </>
      ) : (
        <Card style={{ borderRadius: 14, textAlign: 'center', padding: '24px 16px' }}>
          <Empty
            description={tr(
              'Hãy cập nhật kỹ năng và kinh nghiệm trong mục Hồ sơ CV để nhận gợi ý chính xác hơn',
              'Update your skills and experience in My CV Profile for more accurate recommendations',
            )}
          >
            <Link href="/cv">
              <Button type="primary">{tr('Cập nhật hồ sơ CV ngay', 'Update CV Profile')}</Button>
            </Link>
          </Empty>
        </Card>
      )}
    </div>
  );
}

export default function RecommendedJobsPage() {
  return (
    <RoleGuard allowedRoles={['candidate']}>
      <RecommendedJobsContent />
    </RoleGuard>
  );
}
