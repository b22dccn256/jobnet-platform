'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Empty, Input, Segmented, Select, Skeleton, Tag, Tooltip, message } from 'antd';
import {
  CheckOutlined,
  ClearOutlined,
  EnvironmentOutlined,
  SearchOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import SmartAvatar from '@/components/common/SmartAvatar';
import { InfiniteScrollSentinel } from '@/components/common/MotionPrimitives';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { applicationsService } from '@/services/applications.service';
import { employerService } from '@/services/employer.service';
import type { RootState } from '@/store';
import type { Company } from '@/types';

const PAGE_SIZE = 20;

function CompanyCard({
  comp,
  action,
  emptyDesc,
}: {
  comp: Company;
  action?: React.ReactNode;
  emptyDesc: string;
}) {
  return (
    <Link href={`/companies/${comp._id}`} className="category-card company-directory-card">
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 10 }}>
        <SmartAvatar
          src={comp.logo}
          name={comp.name}
          className="job-card__logo"
          style={{ width: 46, height: 46, fontSize: 16 }}
        />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
            <h3 className="category-card__name" style={{ margin: '0 0 4px' }}>
              {comp.name}
            </h3>
            {action}
          </div>
          {comp.industry && (
            <Tag
              color="blue"
              title={comp.industry}
              style={{
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                display: 'inline-block',
                verticalAlign: 'top',
                marginInlineEnd: 0,
              }}
            >
              {comp.industry}
            </Tag>
          )}
        </div>
      </div>
      <p className="category-card__desc">{comp.description || emptyDesc}</p>
      <div className="company-directory-card__foot">
        {comp.address && (
          <span className="company-directory-card__meta-item" title={comp.address}>
            <EnvironmentOutlined /> {comp.address}
          </span>
        )}
        {comp.size && (
          <span className="company-directory-card__meta-item">
            <TeamOutlined /> {comp.size}
          </span>
        )}
      </div>
    </Link>
  );
}

export default function CompaniesPage() {
  const { tr } = useLanguage();
  const queryClient = useQueryClient();
  const { user, accessToken, hydrated } = useSelector((state: RootState) => state.auth);
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<'all' | 'following'>('all');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [industry, setIndustry] = useState<string | undefined>(undefined);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isCandidate = Boolean(mounted && hydrated && accessToken && user?.role === 'candidate');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['companiesInfinite', debouncedQ, industry],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const request = employerService.getCompanies({
        q: debouncedQ,
        industry,
        page: pageParam,
        limit: PAGE_SIZE,
      });
      if (pageParam > 1) {
        const [result] = await Promise.all([
          request,
          new Promise((resolve) => setTimeout(resolve, 1000)),
        ]);
        return result;
      }
      return request;
    },
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + (p.items?.length || 0), 0);
      if (loaded >= (lastPage.total || 0) || !lastPage.items?.length) {
        return undefined;
      }
      return allPages.length + 1;
    },
  });

  const allCompanies = useMemo(() => {
    const seen = new Set<string>();
    const list: Company[] = [];
    for (const page of data?.pages || []) {
      for (const comp of page.items || []) {
        if (!seen.has(comp._id)) {
          seen.add(comp._id);
          list.push(comp);
        }
      }
    }
    return list;
  }, [data]);

  const totalCompanies = data?.pages?.[0]?.total ?? allCompanies.length;

  const { data: followedData, isLoading: followedLoading } = useQuery({
    queryKey: ['followedCompanies'],
    queryFn: () => applicationsService.getFollowedCompanies({ limit: 50 }),
    enabled: isCandidate,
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

  const followedCompanies = (followedData?.items || []).filter((row) => row.company);

  return (
    <div className="container section">
      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Danh sách doanh nghiệp tuyển dụng', 'Hiring Companies')}</h1>
          <p className="section__subtitle">
            {tr('Khám phá hồ sơ công ty và theo dõi cơ hội việc làm mới', 'Explore company profiles and follow open roles')}
          </p>
        </div>
        {isCandidate && (
          <Segmented<'all' | 'following'>
            value={tab}
            onChange={(v) => setTab(v)}
            options={[
              { value: 'all', label: tr('Tất cả doanh nghiệp', 'All Companies') },
              {
                value: 'following',
                label: tr(`Đang theo dõi (${followedCompanies.length})`, `Following (${followedCompanies.length})`),
              },
            ]}
          />
        )}
      </div>

      {tab === 'following' && isCandidate ? (
        followedLoading ? (
          <div className="category-grid">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <Skeleton active paragraph={{ rows: 2 }} />
              </Card>
            ))}
          </div>
        ) : followedCompanies.length > 0 ? (
          <div className="company-directory-grid">
            {followedCompanies.map((row) => (
              <CompanyCard
                key={row._id}
                comp={row.company}
                emptyDesc={tr('Chưa cập nhật mô tả', 'No description yet')}
                action={
                  <Tooltip title={tr('Bỏ theo dõi', 'Unfollow')} mouseEnterDelay={0.3}>
                    <Button
                      size="small"
                      data-no-nav="true"
                      icon={<CheckOutlined />}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        unfollowMutation.mutate(row.company._id);
                      }}
                    >
                      {tr('Đang theo dõi', 'Following')}
                    </Button>
                  </Tooltip>
                }
              />
            ))}
          </div>
        ) : (
          <Card style={{ borderRadius: 14, textAlign: 'center', padding: '24px 16px' }}>
            <Empty description={tr('Bạn chưa theo dõi doanh nghiệp nào', "You haven't followed any companies yet")}>
              <Button type="primary" onClick={() => setTab('all')}>
                {tr('Khám phá danh sách công ty', 'Browse Companies')}
              </Button>
            </Empty>
          </Card>
        )
      ) : (
        <>
          <div className="companies-filter-bar">
            <Input
              size="large"
              placeholder={tr('Tìm theo tên công ty, lĩnh vực hoặc địa chỉ...', 'Search by name, industry, or location...')}
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={{ flex: 1, minWidth: 220 }}
            />
            <Select
              size="large"
              allowClear
              placeholder={tr('Lọc theo lĩnh vực', 'Filter by industry')}
              value={industry}
              onChange={(v) => setIndustry(v)}
              style={{ minWidth: 220 }}
              options={[
                { value: 'Công nghệ', label: tr('Công nghệ thông tin', 'Information Technology') },
                { value: 'Tài chính', label: tr('Tài chính / Fintech', 'Finance / Fintech') },
                { value: 'Thương mại', label: tr('Thương mại điện tử', 'E-commerce') },
                { value: 'Thiết kế', label: tr('Thiết kế & Sáng tạo', 'Design & Creative') },
                { value: 'Giáo dục', label: tr('Giáo dục / EdTech', 'Education / EdTech') },
              ]}
            />
            {(q || industry) && (
              <Button
                size="large"
                icon={<ClearOutlined />}
                onClick={() => {
                  setQ('');
                  setDebouncedQ('');
                  setIndustry(undefined);
                }}
              >
                {tr('Xóa lọc', 'Reset')}
              </Button>
            )}
          </div>

          {isLoading ? (
            <div className="category-grid">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <Skeleton active paragraph={{ rows: 2 }} />
                </Card>
              ))}
            </div>
          ) : allCompanies.length > 0 ? (
            <>
              <div className="company-directory-grid">
                {allCompanies.map((comp) => (
                  <CompanyCard
                    key={comp._id}
                    comp={comp}
                    emptyDesc={tr('Chưa cập nhật mô tả', 'No description yet')}
                  />
                ))}
              </div>
              <InfiniteScrollSentinel
                loadedCount={allCompanies.length}
                totalCount={totalCompanies}
                batchSize={PAGE_SIZE}
                hasNextPage={Boolean(hasNextPage)}
                isFetchingNextPage={isFetchingNextPage}
                onLoadMore={() => fetchNextPage()}
                itemLabelVi="doanh nghiệp"
                itemLabelEn="companies"
              />
            </>
          ) : (
            <Empty description={tr('Không tìm thấy công ty phù hợp', 'No matching companies found')} />
          )}
        </>
      )}
    </div>
  );
}
