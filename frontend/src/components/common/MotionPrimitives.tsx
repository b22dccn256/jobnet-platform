'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion, useInView } from 'framer-motion';
import { ArrowUpOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useLanguage } from '@/providers/LanguageProvider';

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function AppMotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
  style,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay, ease: EASE_OUT }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.045 },
        },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.32, ease: EASE_OUT },
        },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({
  value,
  suffix = '',
  duration = 900,
}: {
  value: number;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (value <= 0) {
      setDisplay(0);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, duration]);

  return (
    <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {display}
      {suffix}
    </span>
  );
}

export function BackToTopButton() {
  const { tr } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          className="back-to-top-btn"
          initial={{ opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 12 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={tr('Lên đầu trang', 'Back to top')}
          title={tr('Lên đầu trang', 'Back to top')}
        >
          <ArrowUpOutlined />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/**
 * Reusable Infinite Scroll sentinel with IntersectionObserver (loads batches of e.g. 20 items),
 * smooth loading indicator, progress summary, and manual load-more fallback button.
 */
export function InfiniteScrollSentinel({
  loadedCount,
  totalCount,
  batchSize = 20,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  itemLabelVi = 'mục',
  itemLabelEn = 'items',
}: {
  loadedCount: number;
  totalCount: number;
  batchSize?: number;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  itemLabelVi?: string;
  itemLabelEn?: string;
}) {
  const { tr } = useLanguage();
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '260px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  if (loadedCount === 0) return null;

  const remaining = Math.max(0, totalCount - loadedCount);
  const nextBatch = Math.min(batchSize, remaining);

  return (
    <div ref={sentinelRef} className="infinite-scroll-footer">
      {isFetchingNextPage ? (
        <div className="infinite-scroll-loader" role="status" aria-live="polite">
          <span className="infinite-scroll-spinner" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="24" height="24">
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="#dbeafe"
                strokeWidth="3.5"
              />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="url(#jobnetSpinGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="62 32"
              />
              <defs>
                <linearGradient id="jobnetSpinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>
            </svg>
          </span>
          <span className="infinite-scroll-loader__text">
            {tr(
              `Đang tải thêm ${nextBatch || batchSize} ${itemLabelVi}`,
              `Loading ${nextBatch || batchSize} more ${itemLabelEn}`,
            )}
          </span>
          <span className="infinite-scroll-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      ) : hasNextPage ? (
        <button
          type="button"
          className="infinite-scroll-trigger"
          onClick={onLoadMore}
        >
          <span className="infinite-scroll-spinner infinite-scroll-spinner--sm" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16">
              <circle cx="12" cy="12" r="9" fill="none" stroke="#dbeafe" strokeWidth="2.5" />
              <circle
                cx="12"
                cy="12"
                r="9"
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="36 22"
              />
            </svg>
          </span>
          <span>
            {tr(
              `${loadedCount}/${totalCount} · Cuộn hoặc bấm để tải thêm ${nextBatch} ${itemLabelVi}`,
              `${loadedCount}/${totalCount} · Load ${nextBatch} more ${itemLabelEn}`,
            )}
          </span>
        </button>
      ) : (
        <div className="infinite-scroll-done">
          <span className="infinite-scroll-done__line" aria-hidden="true" />
          <span className="infinite-scroll-done__label">
            <CheckCircleOutlined style={{ color: '#059669' }} />{' '}
            {tr(
              `Đã hiển thị hết ${totalCount} ${itemLabelVi}`,
              `All ${totalCount} ${itemLabelEn} shown`,
            )}
          </span>
          <span className="infinite-scroll-done__line" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
