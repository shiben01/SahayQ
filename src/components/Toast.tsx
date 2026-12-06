'use client';

import { CheckCircle2 } from 'lucide-react';
import { useAppShell } from './AppShellContext';

export function Toast() {
  const { toastMsg } = useAppShell();
  if (!toastMsg) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="toast-notification"
      className="fixed bottom-gutter-lg right-gutter-lg z-50 bg-navy-header text-on-navy-header px-gutter-md py-gutter-sm rounded-md shadow-lg border border-dark-outline-variant flex items-center gap-gutter-sm"
    >
      <CheckCircle2 className="w-4 h-4 text-priority-low" aria-hidden="true" />
      <span className="font-label text-label-md">{toastMsg}</span>
    </div>
  );
}
