'use client';

import { useEffect, useMemo, useState } from 'react';
import { AutoComplete, Badge, Button, Card, Drawer, Empty, Select, Skeleton, Space } from 'antd';
import { ClearOutlined, FilterOutlined, SearchOutlined, SortAscendingOutlined } from '@ant-design/icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import JobCardItem from '@/components/common/JobCardItem';
import { InfiniteScrollSentinel } from '@/components/common/MotionPrimitives';
import { localizeCategoryName } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { searchService } from '@/services/search.service';
import type { Category, Job, PaginatedResponse } from '@/types';

const PAGE_SIZE = 20;

interface Props {
  initialJobs: PaginatedResponse<Job>;
  categories: Category[];
  initialFilters: {
    q?: string;
    category?: string;
    location?: string;
    workMode?: string;
    level?: string;
  };
}

export default function JobsSearchClient({ initialJobs, categories, initialFilters }: Props) {
  const { lang, tr } = useLanguage();
  const [q, setQ] = useState(initialFilters.q || '');
  const [debouncedQ, setDebouncedQ] = useState(initialFilters.q || '');
  const [category, setCategory] = useState<string | undefined>(initialFilters.category);
  const [location, setLocation] = useState<string | undefined>(initialFilters.location);
  const [workMode, setWorkMode] = useState<string | undefined>(initialFilters.workMode);
  const [level, setLevel] = useState<string | undefined>(initialFilters.level);
  const [salaryMin, setSalaryMin] = useState<number | undefined>(undefined);
  const [sortBy, setSortBy] = useState<'newest' | 'salary_desc'>('newest');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      searchService
        .suggest(trimmed)
        .then((res) => {
          if (!cancelled) setSuggestions(res.suggestions || []);
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q]);

  const isInitialState =
    debouncedQ === (initialFilters.q || '') &&
    category === initialFilters.category &&
    location === initialFilters.location &&
    workMode === initialFilters.workMode &&
    level === initialFilters.level &&
    salaryMin === undefined;

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['searchJobsInfinite', debouncedQ, category, location, workMode, level, salaryMin],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const request = searchService.searchJobs({
        q: debouncedQ,
        category,
        location,
        workMode,
        level,
        salaryMin,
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
    initialData: isInitialState
      ? {
          pages: [{ q: debouncedQ, ...initialJobs }],
          pageParams: [1],
        }
      : undefined,
  });

  const allJobs = useMemo(() => {
    const seen = new Set<string>();
    const list: Job[] = [];
    for (const page of data?.pages || []) {
      for (const item of page.items || []) {
        if (!seen.has(item._id)) {
          seen.add(item._id);
          list.push(item);
        }
      }
    }
    if (sortBy === 'salary_desc') {
      return [...list].sort(
        (a, b) => (b.salaryMax || b.salaryMin || 0) - (a.salaryMax || a.salaryMin || 0),
      );
    }
    return list;
  }, [data, sortBy]);

  const totalJobs = data?.pages?.[0]?.total ?? allJobs.length;
  const activeFilterCount = [category, location, workMode, level, salaryMin].filter(Boolean).length;
  const hasAnyFilter = Boolean(debouncedQ.trim() || activeFilterCount > 0);

  const resetAllFilters = () => {
    setQ('');
    setDebouncedQ('');
    setCategory(undefined);
    setLocation(undefined);
    setWorkMode(undefined);
    setLevel(undefined);
    setSalaryMin(undefined);
    setSortBy('newest');
  };

  const filterSelects = (
    <>
      <Select
        size="large"
        allowClear
        placeholder={tr('Ngành nghề', 'Industry')}
        value={category}
        onChange={(v) => setCategory(v)}
        options={categories.map((c) => ({
          value: c._id,
          label: localizeCategoryName(c.name, lang),
        }))}
      />

      <Select
        size="large"
        allowClear
        placeholder={tr('Địa điểm', 'Location')}
        value={location}
        onChange={(v) => setLocation(v)}
        options={[
          { value: 'Hà Nội', label: tr('Hà Nội', 'Hanoi') },
          { value: 'Hồ Chí Minh', label: tr('TP. Hồ Chí Minh', 'Ho Chi Minh City') },
          { value: 'Đà Nẵng', label: tr('Đà Nẵng', 'Da Nang') },
        ]}
      />

      <Select
        size="large"
        allowClear
        placeholder={tr('Hình thức', 'Work Mode')}
        value={workMode}
        onChange={(v) => setWorkMode(v)}
        options={[
          { value: 'onsite', label: tr('Tại văn phòng', 'Onsite') },
          { value: 'remote', label: tr('Từ xa (Remote)', 'Remote') },
          { value: 'hybrid', label: tr('Linh hoạt (Hybrid)', 'Hybrid') },
        ]}
      />

      <Select
        size="large"
        allowClear
        placeholder={tr('Cấp bậc', 'Level')}
        value={level}
        onChange={(v) => setLevel(v)}
        options={[
          { value: 'intern', label: tr('Thực tập (Intern)', 'Intern') },
          { value: 'junior', label: 'Junior' },
          { value: 'middle', label: 'Middle' },
          { value: 'senior', label: 'Senior' },
        ]}
      />

      <Select
        size="large"
        allowClear
        placeholder={tr('Mức lương tối thiểu', 'Min Salary')}
        value={salaryMin}
        onChange={(v) => setSalaryMin(v)}
        options={[
          { value: 10_000_000, label: tr('Từ 10 triệu+', 'From 10M+ VND') },
          { value: 15_000_000, label: tr('Từ 15 triệu+', 'From 15M+ VND') },
          { value: 20_000_000, label: tr('Từ 20 triệu+', 'From 20M+ VND') },
          { value: 30_000_000, label: tr('Từ 30 triệu+', 'From 30M+ VND') },
        ]}
      />
    </>
  );

  return (
    <div className="container section">
      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Tìm kiếm việc làm', 'Search Jobs')}</h1>
          <p className="section__subtitle">
            {tr(
              'Khám phá cơ hội nghề nghiệp đã kiểm duyệt — hỗ trợ tìm kiếm tiếng Việt tức thì',
              'Explore verified career opportunities with instant search & smart filters',
            )}
          </p>
        </div>
      </div>

      {/* Desktop Filter Card */}
      <Card className="jobs-filter-card" style={{ marginBottom: 20, borderRadius: 14 }}>
        <div className="jobs-filter-bar-top">
          <AutoComplete
            value={q}
            options={suggestions.map((s) => ({ value: s }))}
            onSearch={(val) => setQ(val)}
            onSelect={(val) => {
              setQ(val);
              setDebouncedQ(val);
            }}
            placeholder={tr('Từ khóa, kỹ năng, vị trí (React, NestJS, Python...)', 'Keywords, skills, job title...')}
            size="large"
            className="jobs-filter-search-input"
          />
          <div className="jobs-filter-mobile-trigger">
            <Badge count={activeFilterCount} size="small">
              <Button
                size="large"
                icon={<FilterOutlined />}
                onClick={() => setMobileFilterOpen(true)}
              >
                {tr('Bộ lọc', 'Filters')}
              </Button>
            </Badge>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<SearchOutlined />}
            onClick={() => setDebouncedQ(q)}
          >
            {tr('Tìm kiếm', 'Search')}
          </Button>
        </div>

        <div className="jobs-filter-desktop-row">
          {filterSelects}
        </div>
      </Card>

      {/* Mobile Filter Drawer */}
      <Drawer
        title={tr('Bộ lọc việc làm', 'Job Filters')}
        placement="bottom"
        height={420}
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        footer={
          <div style={{ display: 'flex', gap: 10 }}>
            <Button
              block
              size="large"
              icon={<ClearOutlined />}
              onClick={() => {
                resetAllFilters();
                setMobileFilterOpen(false);
              }}
            >
              {tr('Xóa bộ lọc', 'Reset')}
            </Button>
            <Button type="primary" block size="large" onClick={() => setMobileFilterOpen(false)}>
              {tr(`Xem ${totalJobs} việc làm`, `Show ${totalJobs} jobs`)}
            </Button>
          </div>
        }
      >
        <div style={{ display: 'grid', gap: 12 }}>{filterSelects}</div>
      </Drawer>

      {/* Results toolbar */}
      <div className="jobs-results-toolbar">
        <p style={{ margin: 0, color: '#475569', fontSize: 14 }}>
          {tr('Tìm thấy', 'Found')} <strong style={{ color: '#0f172a' }}>{totalJobs}</strong>{' '}
          {tr('công việc phù hợp', 'matching jobs')}
          {allJobs.length > 0 && totalJobs > allJobs.length && (
            <span style={{ color: '#64748b' }}>
              {' '}
              · {tr(`đang xem ${allJobs.length}`, `showing ${allJobs.length}`)}
            </span>
          )}
        </p>

        <Space wrap size={8}>
          {hasAnyFilter && (
            <Button size="small" icon={<ClearOutlined />} onClick={resetAllFilters}>
              {tr('Xóa bộ lọc', 'Clear filters')}
            </Button>
          )}
          <Select
            size="small"
            value={sortBy}
            onChange={(v) => setSortBy(v)}
            style={{ minWidth: 155 }}
            suffixIcon={<SortAscendingOutlined />}
            options={[
              { value: 'newest', label: tr('Sắp xếp: Mới nhất', 'Sort: Newest') },
              { value: 'salary_desc', label: tr('Sắp xếp: Lương cao nhất', 'Sort: Highest salary') },
            ]}
          />
        </Space>
      </div>

      {isLoading ? (
        <div className="job-grid">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="job-card job-card--skeleton">
              <Skeleton active avatar paragraph={{ rows: 2 }} />
            </div>
          ))}
        </div>
      ) : allJobs.length > 0 ? (
        <>
          <div className="job-grid">
            {allJobs.map((job) => (
              <JobCardItem key={job._id} job={job} />
            ))}
          </div>

          <InfiniteScrollSentinel
            loadedCount={allJobs.length}
            totalCount={totalJobs}
            batchSize={PAGE_SIZE}
            hasNextPage={Boolean(hasNextPage)}
            isFetchingNextPage={isFetchingNextPage}
            onLoadMore={() => fetchNextPage()}
            itemLabelVi="việc làm"
            itemLabelEn="jobs"
          />
        </>
      ) : (
        <Card style={{ borderRadius: 14, textAlign: 'center', padding: '24px 16px' }}>
          <Empty
            description={tr(
              'Không tìm thấy việc làm phù hợp với bộ lọc hiện tại',
              'No jobs match your current filters',
            )}
          >
            {hasAnyFilter && (
              <Button type="primary" onClick={resetAllFilters}>
                {tr('Xóa bộ lọc và xem tất cả', 'Reset filters')}
              </Button>
            )}
          </Empty>
        </Card>
      )}
    </div>
  );
}
