'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button, Input, message, type InputRef } from 'antd';
import {
  CloseOutlined,
  DollarCircleOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  RobotOutlined,
  SendOutlined,
} from '@ant-design/icons';
import ChatFormattedText from '@/components/common/ChatFormattedText';
import { getErrorMessage } from '@/lib/error';
import { formatSalary, getWorkModeLabel } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { chatbotService, type ChatTurn } from '@/services/chatbot.service';
import type { Job } from '@/types';

interface WidgetTurn extends ChatTurn {
  jobs?: Job[];
  time?: string;
}

const nowTime = (lang: 'VI' | 'EN') =>
  new Date().toLocaleTimeString(lang === 'EN' ? 'en-US' : 'vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });

export default function FloatingChatWidget() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, tr } = useLanguage();
  const prefetchedJobsRef = useRef(new Set<string>());
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<InputRef>(null);
  const [open, setOpen] = useState(false);
  const [openingJobId, setOpeningJobId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<WidgetTurn[]>([]);

  const greetingTurn: WidgetTurn = {
    role: 'assistant',
    content: tr(
      'Xin chào! Để tìm công việc phù hợp nhất với bạn, hãy cho tôi biết kỹ năng, vị trí hoặc mức lương mong muốn nhé!',
      'Hello! Tell me your skills, preferred role, or target salary so I can find the best matching jobs for you.',
    ),
    time: tr('Trực tuyến', 'Online'),
  };

  const quickPrompts = [
    tr('Việc React / Next.js tại Hà Nội', 'React / Next.js jobs in Hanoi'),
    tr('Việc làm Remote lương từ 15 triệu', 'Remote jobs from 15M VND'),
    tr('Thực tập sinh CNTT', 'IT Internships'),
  ];

  useEffect(() => {
    setOpen(false);
    setOpeningJobId(null);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    router.prefetch('/chatbot');
    const latestJobs = turns.flatMap((t) => (t.jobs ? t.jobs.slice(0, 3) : []));
    latestJobs.forEach((job) => {
      if (!prefetchedJobsRef.current.has(job._id)) {
        prefetchedJobsRef.current.add(job._id);
        router.prefetch(`/jobs/${job._id}`);
      }
    });
    return () => {
      // no-op
    };
  }, [open, turns, router]);

  useEffect(() => {
    if (!open) return;
    const el = bodyRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [open, turns, loading]);

  if (
    pathname === '/chatbot' ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/employer')
  ) {
    return null;
  }

  const sendMessage = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || loading) return;

    const history: ChatTurn[] = [greetingTurn, ...turns].map((t) => ({ role: t.role, content: t.content }));
    setTurns((prev) => [...prev, { role: 'user', content: trimmed, time: nowTime(lang) }]);
    setInput('');

    try {
      setLoading(true);
      const res = await chatbotService.chat(trimmed, history, lang);
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          jobs: res.jobs || [],
          time: nowTime(lang),
        },
      ]);
    } catch (err) {
      const errMsg = getErrorMessage(err, tr('Không thể kết nối tới Trợ lý AI', 'Cannot connect to AI Assistant'));
      message.error(errMsg);
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: tr(
            `Xin lỗi, hiện không thể xử lý yêu cầu (${errMsg}). Bạn vui lòng thử lại sau giây lát nhé.`,
            `Sorry, could not process your request (${errMsg}). Please try again shortly.`,
          ),
          time: nowTime(lang),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {open && (
        <aside className="chat-widget" aria-label={tr('Trợ lý Tìm việc AI', 'AI Job Assistant')}>
          <div className="chat-widget__head">
            <div className="chat-widget__brand">
              <span className="chat-widget__avatar">
                <RobotOutlined />
              </span>
              <div>
                <div className="chat-widget__title">{tr('Trợ Lý Tìm Việc AI', 'AI Job Assistant')}</div>
                <div className="chat-widget__status">
                  <span className="chat-widget__dot" /> {tr('Đang hoạt động', 'Online')}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 4 }}>
              <Link
                href="/chatbot"
                className="chat-widget__head-btn"
                title={tr('Mở toàn màn hình', 'Open full screen')}
                onClick={() => setOpen(false)}
              >
                <ExportOutlined />
              </Link>
              <button
                type="button"
                className="chat-widget__head-btn"
                onClick={() => setOpen(false)}
                aria-label={tr('Đóng khung chat', 'Close chat')}
              >
                <CloseOutlined />
              </button>
            </div>
          </div>

          <div ref={bodyRef} className="chat-widget__body">
            <div className="chat-widget__chips">
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="chat-widget__chip"
                  onClick={() => sendMessage(p)}
                >
                  {p}
                </button>
              ))}
            </div>

            {[greetingTurn, ...turns].map((turn, idx) => (
              <div
                key={idx}
                className={`chat-widget__turn chat-widget__turn--${turn.role}`}
              >
                <div className="chat-widget__bubble">
                  {turn.role === 'assistant' ? <ChatFormattedText content={turn.content} /> : turn.content}
                </div>
                {turn.time && <div className="chat-widget__time">{turn.time}</div>}

                {turn.jobs && turn.jobs.length > 0 && (
                  <div className="chat-widget__jobs">
                    {turn.jobs.slice(0, 3).map((job) => {
                      const comp =
                        typeof job.company === 'object' && job.company !== null
                          ? job.company.name
                          : job.companyName || tr('Doanh nghiệp', 'Company');
                      return (
                        <div key={job._id} className="chat-widget__job-card">
                          <div className="chat-widget__job-top">
                            <div>
                              <strong>{job.title}</strong>
                              <div className="chat-widget__job-comp">{comp}</div>
                            </div>
                            <span className="chat-widget__job-mode">
                              {getWorkModeLabel(job.workMode, lang)}
                            </span>
                          </div>
                          <div className="chat-widget__job-meta">
                            {job.location && (
                              <span>
                                <EnvironmentOutlined /> {job.location}
                              </span>
                            )}
                            <span>
                              <DollarCircleOutlined /> {formatSalary(job.salaryMin, job.salaryMax, lang)}
                            </span>
                          </div>
                          <Link
                            href={`/jobs/${job._id}`}
                            prefetch={true}
                            className="chat-widget__job-cta"
                            onMouseEnter={() => router.prefetch(`/jobs/${job._id}`)}
                            onClick={() => setOpeningJobId(job._id)}
                          >
                            {openingJobId === job._id
                              ? tr('Đang mở chi tiết...', 'Opening...')
                              : tr('Xem chi tiết', 'View details')}{' '}
                            <ExportOutlined />
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="chat-widget__turn chat-widget__turn--assistant">
                <div className="chat-widget__bubble">
                  {tr('Đang phân tích và tìm việc phù hợp...', 'Analyzing and finding matching jobs...')}
                </div>
              </div>
            )}
          </div>

          <div className="chat-widget__foot">
            <Input
              ref={inputRef}
              value={input}
              placeholder={tr('Nhập tin nhắn...', 'Type a message...')}
              onChange={(e) => setInput(e.target.value)}
              onPressEnter={() => sendMessage(input)}
              readOnly={loading}
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              loading={loading}
              onClick={() => sendMessage(input)}
            />
          </div>
        </aside>
      )}

      <button
        type="button"
        className={`chat-fab${open ? ' is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={tr('Mở Trợ lý Tìm việc AI', 'Open AI Job Assistant')}
      >
        {open ? <CloseOutlined /> : <RobotOutlined />}
      </button>
    </>
  );
}
