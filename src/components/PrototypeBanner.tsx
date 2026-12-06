'use client';

import { ShieldAlert } from 'lucide-react';

export function PrototypeBanner() {
  return (
    <div
      role="region"
      aria-label="Prototype notice"
      data-testid="prototype-banner"
      className="bg-banner-bg text-on-banner border-b border-priority-medium/30 px-gutter-md py-gutter-xs"
    >
      <div className="max-w-[1440px] mx-auto flex items-center justify-center gap-gutter-sm text-center">
        <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="font-label text-label-md">
          Decision-support prototype, not a real emergency service.
        </span>
      </div>
    </div>
  );
}
