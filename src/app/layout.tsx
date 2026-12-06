import type { Metadata } from 'next';
import './globals.css';
import { AppShellProvider } from '@/components/AppShellContext';
import { Toast } from '@/components/Toast';

export const metadata: Metadata = {
  title: 'SahayQ — Disaster Control Room Decision Support',
  description: 'Human-in-the-loop emergency message triage and verification queue.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background font-body antialiased">
        <AppShellProvider>
          {children}
          <Toast />
        </AppShellProvider>
      </body>
    </html>
  );
}
