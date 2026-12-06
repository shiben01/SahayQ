import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { AppShellProvider } from '@/components/AppShellContext';
import {
  getAuditLog,
  getIncidents,
  getPrompts,
  getTelemetry,
  resetStore,
} from '@/lib/store';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe('Admin Dashboard interactive controls', () => {
  it('supports Back to app link, Incidents filters, View details modal, and Logout button', () => {
    resetStore();
    render(
      React.createElement(
        AppShellProvider,
        null,
        React.createElement(AdminDashboardClient, {
          initialIncidents: getIncidents(),
          initialAuditLog: getAuditLog(),
          initialTelemetry: getTelemetry(),
          promptVersions: getPrompts(),
        })
      )
    );

    const backLink = screen.getByTestId('admin-back-to-app-link');
    expect(backLink).toHaveAttribute('href', '/');
    expect(backLink).toHaveTextContent('Back to app');

    expect(screen.getByTestId('admin-logout-btn')).toBeInTheDocument();

    // Switch to Incidents tab and filter by Critical
    fireEvent.click(screen.getByTestId('admin-tab-incidents'));
    const tablePanel = screen.getByTestId('admin-panel-incidents');
    expect(within(tablePanel).getByTestId('admin-incident-row-INC-101')).toBeInTheDocument();
    expect(within(tablePanel).getByTestId('admin-incident-row-INC-112')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('admin-filter-priority'), {
      target: { value: 'Critical' },
    });
    expect(within(tablePanel).getByTestId('admin-incident-row-INC-101')).toBeInTheDocument();
    expect(within(tablePanel).queryByTestId('admin-incident-row-INC-112')).not.toBeInTheDocument();

    // Open View details modal on INC-101
    const row101 = within(tablePanel).getByTestId('admin-incident-row-INC-101');
    fireEvent.click(within(row101).getByTestId('admin-view-btn'));
    const modal = screen.getByTestId('admin-detail-modal');
    expect(modal).toHaveTextContent('INC-101');
    expect(modal).toHaveTextContent('Rampur School Road, Ward 4');
    fireEvent.click(screen.getByTestId('admin-detail-close-btn'));
    expect(screen.queryByTestId('admin-detail-modal')).not.toBeInTheDocument();
  });
});
