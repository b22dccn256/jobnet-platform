'use client';

import { useEffect, useState } from 'react';
import { AutoComplete, Button, Card, Empty, Pagination, Select, Skeleton, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import JobCardItem from '@/components/common/JobCardItem';
import { localizeCategoryName } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { searchService } from '@/services/search.service';
import type { Category, Job, PaginatedResponse } from '@/types';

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
  const [page, setPage] = useState(1);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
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

  const { data, isLoading } = useQuery({
    queryKey: ['searchJobs', debouncedQ, category, location, workMode, level, page],
    queryFn: () =>
      searchService.searchJobs({ q: debouncedQ, category, location, workMode, level, page, limit: 10 }),
    initialData:
      page === 1 &&
      debouncedQ === (initialFilters.q || '') &&
      category === initialFilters.category &&
      location === initialFilters.location &&
      !workMode &&
      !level
        ? { q: debouncedQ, ...initialJobs }
        : undefined,
  });

  const handleSuggest = (val: string) => {
    setQ(val);
  };

  return (
    <div className="container section">
      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Tìm kiếm việc làm', 'Search Jobs')}</h1>
          <p className="section__subtitle">
            {tr(
              'Tra cứu nhanh qua chỉ mục Elasticsearch (hỗ trợ tiếng Việt có dấu & không dấu)',
              'Fast search powered by Elasticsearch index (diacritics-aware)',
            )}
          </p>
        </div>
        {data?.engine && <Tag color="blue">Engine: {data.engine}</Tag>}
      </div>

      <Card style={{ marginBottom: 24, borderRadius: 12 }}>
        <div className="jobs-filter-grid">
          <AutoComplete
            value={q}
            options={suggestions.map((s) => ({ value: s }))}
            onSearch={handleSuggest}
            onSelect={(val) => {
              setQ(val);
              setDebouncedQ(val);
              setPage(1);
            }}
            placeholder={tr('Từ khóa, kỹ năng, vị trí...', 'Keywords, skills, job title...')}
            size="large"
          />

          <Select
            size="large"
            allowClear
            placeholder={tr('Ngành nghề', 'Industry')}
            value={category}
            onChange={(v) => {
              setCategory(v);
              setPage(1);
            }}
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
            onChange={(v) => {
              setLocation(v);
              setPage(1);
            }}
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
            onChange={(v) => {
              setWorkMode(v);
              setPage(1);
            }}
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
            onChange={(v) => {
              setLevel(v);
              setPage(1);
            }}
            options={[
              { value: 'intern', label: tr('Thực tập (Intern)', 'Intern') },
              { value: 'junior', label: 'Junior' },
              { value: 'middle', label: 'Middle' },
              { value: 'senior', label: 'Senior' },
            ]}
          />

          <Button
            type="primary"
            size="large"
            icon={<SearchOutlined />}
            onClick={() => {
              setDebouncedQ(q);
              setPage(1);
            }}
          >
            {tr('Lọc kết quả', 'Filter')}
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <div className="job-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="job-card job-card--skeleton">
              <Skeleton active avatar paragraph={{ rows: 2 }} />
            </div>
          ))}
        </div>
      ) : data?.items && data.items.length > 0 ? (
        <>
          <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: 14 }}>
            {tr('Tìm thấy', 'Found')} <strong>{data.total}</strong> {tr('công việc phù hợp', 'matching jobs')}
          </p>
          <div className="job-grid">
            {data.items.map((job) => (
              <JobCardItem key={job._id} job={job} />
            ))}
          </div>
          <div style={{ marginTop: 28, display: 'flex', justifyContent: 'center' }}>
            <Pagination
              current={page}
              pageSize={10}
              total={data.total}
              onChange={(p) => setPage(p)}
              showSizeChanger={false}
            />
          </div>
        </>
      ) : (
        <Empty
          description={tr(
            'Không tìm thấy việc làm phù hợp với bộ lọc hiện tại',
            'No jobs match your current filters',
          )}
        />
      )}
    </div>
  );
}
