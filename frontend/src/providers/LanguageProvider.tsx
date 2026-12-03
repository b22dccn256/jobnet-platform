'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type AppLang = 'VI' | 'EN';

const STORAGE_KEY = 'jobnet_lang';

interface LanguageContextValue {
  lang: AppLang;
  setLang: (next: AppLang) => void;
  /** Trả về chuỗi tiếng Việt hoặc tiếng Anh theo ngôn ngữ đang chọn. */
  tr: (vi: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'VI',
  setLang: () => undefined,
  tr: (vi) => vi,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLang>('VI');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'EN' || saved === 'VI') {
        setLangState(saved);
        document.documentElement.lang = saved === 'EN' ? 'en' : 'vi';
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next === 'EN' ? 'en' : 'vi';
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const tr = useCallback(
    (vi: string, en: string) => (lang === 'EN' ? en : vi),
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, tr }), [lang, setLang, tr]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
