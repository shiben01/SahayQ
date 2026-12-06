'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { sanitizeNextPath } from '@/lib/redirect';
import { PrototypeBanner } from './PrototypeBanner';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Invalid credentials');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Invalid credentials');
        return;
      }
      const nextTarget = sanitizeNextPath(searchParams.get('next'), '/admin');
      router.push(nextTarget);
      router.refresh();
    } catch {
      setErrorMsg('Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md p-gutter-xl shadow-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col items-center text-center gap-gutter-sm">
        <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            SahayQ Control Admin
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Authorised personnel only
          </p>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          data-testid="admin-login-error"
          className="rounded border border-light-error/40 bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm flex items-center gap-gutter-sm"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="font-label text-label-md">{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">Email</span>
          <input
            data-testid="admin-email-input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="supervisor@sahayq-eoc.gov.in"
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none focus:ring-2 focus:ring-light-secondary/30"
          />
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">
            Password
          </span>
          <div className="relative flex items-center">
            <input
              data-testid="admin-password-input"
              type={showPw ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter control room passphrase"
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-gutter-md pr-10 py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none focus:ring-2 focus:ring-light-secondary/30"
            />
            <button
              type="button"
              data-testid="admin-pw-toggle"
              onClick={() => setShowPw((v) => !v)}
              aria-label="Show or hide password"
              className="absolute right-gutter-sm p-1 text-light-on-surface-variant hover:text-light-on-surface"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </label>

        <button
          type="submit"
          data-testid="admin-signin-btn"
          disabled={submitting}
          className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-secondary text-light-on-secondary hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary focus-visible:ring-offset-2 font-label text-label-lg transition-opacity duration-state-change"
        >
          <span>{submitting ? 'Signing in…' : 'Sign in'}</span>
        </button>
      </form>
    </div>
  );
}

export function AdminLoginClient() {
  return (
    <div className="min-h-screen flex flex-col bg-navy-header text-on-navy-header">
      <PrototypeBanner />

      <main className="flex-1 flex items-center justify-center p-gutter-lg">
        <Suspense fallback={null}>
          <AdminLoginForm />
        </Suspense>
      </main>

      <footer className="border-t border-dark-outline-variant/40 bg-navy-header px-gutter-md lg:px-gutter-lg py-gutter-md">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-on-navy-header/70">
          <p className="font-body text-body-sm">
            SahayQ is a human-in-the-loop decision-support prototype. No automated dispatch is performed.
          </p>
          <span className="font-mono text-mono-sm">v0.9.4-proto · Authorised Access</span>
        </div>
      </footer>
    </div>
  );
}
