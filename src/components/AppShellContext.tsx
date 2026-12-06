'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { I18N_DICTIONARY, type UiStrings } from '@/lib/i18n';
import type { UiLanguage } from '@/lib/types';

interface AppShellContextValue {
  lang: UiLanguage;
  setLang: (lang: UiLanguage) => void;
  t: UiStrings;
  dark: boolean;
  toggleTheme: () => void;
  toastMsg: string | null;
  showToast: (msg: string) => void;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLanguage>('EN');
  const [dark, setDark] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('sahayq-theme');
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
        setDark(true);
      }
      const savedLang = localStorage.getItem('sahayq-lang') as UiLanguage | null;
      if (savedLang && (savedLang === 'EN' || savedLang === 'HI' || savedLang === 'BN')) {
        setLangState(savedLang);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  const setLang = (next: UiLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem('sahayq-lang', next);
    } catch {
      // Ignore
    }
  };

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    setDark(isDark);
    try {
      localStorage.setItem('sahayq-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  return (
    <AppShellContext.Provider
      value={{
        lang,
        setLang,
        t: I18N_DICTIONARY[lang],
        dark,
        toggleTheme,
        toastMsg,
        showToast,
      }}
    >
      {children}
    </AppShellContext.Provider>
  );
}

export function useAppShell() {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error('useAppShell must be used inside AppShellProvider');
  }
  return ctx;
}
