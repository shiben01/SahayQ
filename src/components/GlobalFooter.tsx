'use client';

import { useAppShell } from './AppShellContext';

export function GlobalFooter({ subtitle = 'Control Room UI' }: { subtitle?: string }) {
  const { t } = useAppShell();
  return (
    <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-md lg:px-gutter-lg py-gutter-md">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <p className="font-body text-body-sm">{t.footerNotice}</p>
        <span className="font-mono text-mono-sm">v0.9.4-proto · {subtitle}</span>
      </div>
    </footer>
  );
}
