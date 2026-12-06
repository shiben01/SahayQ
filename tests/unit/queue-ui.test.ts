import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppShellProvider } from '@/components/AppShellContext';
import { OperatorQueueClient } from '@/components/OperatorQueueClient';
import { PublicHeader } from '@/components/PublicHeader';
import { getIncidents, getTelemetry, resetStore } from '@/lib/store';

describe('Operator Queue UI (MH-01, MH-02, MH-06, MH-07, Admin Header Link)', () => {
  it('renders priority-queue with Critical group first, cards in right groups, and Admin Dashboard link in header', () => {
    resetStore();
    const incidents = getIncidents();
    const telemetry = getTelemetry();

    render(
      React.createElement(
        AppShellProvider,
        null,
        React.createElement(OperatorQueueClient, {
          initialIncidents: incidents,
          initialTelemetry: telemetry,
        })
      )
    );

    // MH-07 permanent banner
    expect(
      screen.getByText('Decision-support prototype, not a real emergency service.')
    ).toBeInTheDocument();

    // Admin Dashboard link in header (new requirement)
    const adminLink = screen.getByTestId('admin-dashboard-link');
    expect(adminLink).toBeInTheDocument();
    expect(adminLink).toHaveAttribute('href', '/admin');
    expect(adminLink).toHaveTextContent('Admin Dashboard');

    // MH-01 priority-queue and group order
    const queue = screen.getByTestId('priority-queue');
    const criticalGroup = within(queue).getByTestId('queue-critical');
    const highGroup = within(queue).getByTestId('queue-high');
    const mediumGroup = within(queue).getByTestId('queue-medium');
    const lowGroup = within(queue).getByTestId('queue-low');

    expect(
      criticalGroup.compareDocumentPosition(highGroup) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      highGroup.compareDocumentPosition(mediumGroup) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      mediumGroup.compareDocumentPosition(lowGroup) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // MH-02 cards land in the right priority group
    expect(within(criticalGroup).getByTestId('incident-card-INC-101')).toBeInTheDocument();
    expect(within(highGroup).getByTestId('incident-card-INC-104')).toBeInTheDocument();
    expect(within(mediumGroup).getByTestId('incident-card-INC-108')).toBeInTheDocument();
    expect(within(lowGroup).getByTestId('incident-card-INC-112')).toBeInTheDocument();

    // MH-06 suggestion label with zero dispatch buttons
    const suggestions = screen.getByTestId('suggestions-panel');
    const labels = within(suggestions).getAllByText('Suggestion only, not dispatched');
    expect(labels.length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /dispatch/i })).not.toBeInTheDocument();
  });

  it('renders Admin Dashboard link on all public header tabs', () => {
    for (const activePath of [
      '/',
      '/verified-map',
      '/trust-panel',
      '/simulate-night',
    ] as const) {
      const { unmount } = render(
        React.createElement(
          AppShellProvider,
          null,
          React.createElement(PublicHeader, { activePath })
        )
      );
      const link = screen.getByTestId('admin-dashboard-link');
      expect(link).toHaveAttribute('href', '/admin');
      expect(link).toHaveTextContent('Admin Dashboard');
      unmount();
    }
  });
});
