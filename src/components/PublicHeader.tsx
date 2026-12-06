'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ListFilter, Lock, Menu, Moon, Sun } from 'lucide-react';
import { useAppShell } from './AppShellContext';
import type { UiLanguage } from '@/lib/types';

interface PublicHeaderProps {
  activePath: '/' | '/verified-map' | '/trust-panel' | '/simulate-night';
}

export function PublicHeader({ activePath }: PublicHeaderProps) {
  const { lang, setLang, t, dark, toggleTheme, showToast } = useAppShell();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ href: PublicHeaderProps['activePath']; label: string; testId: string }> = [
    { href: '/', label: t.navQueue, testId: 'nav-queue' },
    { href: '/verified-map', label: t.navMap, testId: 'nav-verified-map' },
    { href: '/trust-panel', label: t.navTrust, testId: 'nav-trust-panel' },
    { href: '/simulate-night', label: t.navSimulate, testId: 'nav-simulate-night' },
  ];

  const handleLangClick = (code: UiLanguage) => {
    setLang(code);
    showToast(`Language switched to ${code}`);
  };

  return (
    <header className="bg-navy-header text-on-navy-header border-b border-dark-outline-variant/40 sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-gutter-md lg:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-lg">
          <Link
            href="/"
            data-testid="brand-logo-link"
            className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary rounded px-gutter-xs py-gutter-xs"
          >
            <span className="w-8 h-8 rounded bg-light-secondary flex items-center justify-center text-light-on-secondary">
              <ListFilter className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-headline text-headline-md tracking-tight">SahayQ</span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-xs">
            {navItems.map((item) => {
              const isActive = activePath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-testid={item.testId}
                  aria-current={isActive ? 'page' : undefined}
                  className={
                    isActive
                      ? 'px-gutter-md py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg'
                      : 'px-gutter-md py-gutter-sm rounded text-on-navy-header/80 hover:text-on-navy-header hover:bg-dark-surface-container font-label text-label-lg transition-colors duration-state-change'
                  }
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <div
            role="group"
            aria-label="Interface language"
            className="hidden sm:inline-flex items-center rounded border border-dark-outline-variant/60 bg-dark-surface-container-low p-0.5"
          >
            {(
              [
                { code: 'EN', label: 'EN', testId: 'lang-en-btn' },
                { code: 'HI', label: 'हिन्दी', testId: 'lang-hi-btn' },
                { code: 'BN', label: 'বাংলা', testId: 'lang-bn-btn' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.code}
                type="button"
                data-testid={btn.testId}
                onClick={() => handleLangClick(btn.code)}
                className={
                  lang === btn.code
                    ? 'lang-btn px-gutter-sm py-1 rounded-sm bg-light-secondary text-light-on-secondary font-label text-label-md transition-colors duration-state-change'
                    : 'lang-btn px-gutter-sm py-1 rounded-sm text-on-navy-header/80 hover:text-on-navy-header font-label text-label-md transition-colors duration-state-change'
                }
              >
                {btn.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="inline-flex items-center justify-center p-gutter-sm rounded border border-dark-outline-variant/60 bg-dark-surface-container-low text-on-navy-header hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary transition-colors duration-state-change"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <Link
            href="/admin"
            prefetch={false}
            data-testid="admin-dashboard-link"
            aria-label="Admin Dashboard"
            className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-xs rounded border border-dark-secondary/60 bg-dark-surface-container-low text-on-navy-header hover:bg-light-secondary hover:border-light-secondary font-label text-label-md whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary transition-colors duration-state-change"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Admin Dashboard</span>
          </Link>

          <button
            type="button"
            data-testid="mobile-nav-btn"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Open navigation menu"
            className="md:hidden inline-flex items-center justify-center p-gutter-sm rounded border border-dark-outline-variant/60 text-on-navy-header"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-dark-outline-variant/40 px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs bg-navy-header">
          {navItems.map((item) => {
            const isActive = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={
                  isActive
                    ? 'px-gutter-md py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg'
                    : 'px-gutter-md py-gutter-sm rounded text-on-navy-header/80 font-label text-label-lg'
                }
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/admin"
            prefetch={false}
            data-testid="admin-dashboard-mobile-link"
            onClick={() => setMobileOpen(false)}
            className="mt-1 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-dark-secondary/60 bg-dark-surface-container-low text-on-navy-header font-label text-label-lg"
          >
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Admin Dashboard</span>
          </Link>
        </div>
      )}
    </header>
  );
}
