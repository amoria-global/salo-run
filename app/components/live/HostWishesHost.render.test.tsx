import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockFetch = vi.fn();
vi.mock('../../providers/AuthProvider', () => ({ dashboardAuthFetch: (...a: unknown[]) => mockFetch(...a) }));
vi.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ colors: {}, actualTheme: 'light' }) }));
vi.mock('@/lib/api', () => ({ getApiUrl: () => 'https://api.test' }));

import HostWishesHost from './HostWishesHost';
import { closeHostWishes, openHostWishes } from './hostWishesStore';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const json = (body: unknown, ok = true) => Promise.resolve({ ok, json: async () => body } as Response);
let root: Root;
let host: HTMLDivElement;
beforeEach(() => { mockFetch.mockReset(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => { closeHostWishes(); root.unmount(); }); host.remove(); });

describe('HostWishesHost', () => {
  it('renders nothing until a host opens it', async () => {
    await act(async () => root.render(<HostWishesHost />));
    expect(host.textContent).toBe('');
  });

  it('opens for an upcoming event without a stream and lists the wishes waiting for approval', async () => {
    mockFetch.mockImplementation((url: string) => url.includes('/wishes')
      ? json({ action: 1, data: [{ id: 'w1', type: 'TEXT', authorName: 'Aline', message: 'Congratulations!', visibility: 'PUBLIC', status: 'PENDING', createdAt: '2026-12-04T10:00:00' }] })
      : json({ action: 1, data: {} }));
    await act(async () => root.render(<HostWishesHost />));
    await act(async () => { openHostWishes({ eventId: 'e1', title: 'My gala' }); });
    await act(async () => { await Promise.resolve(); });
    expect(host.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Moments: My gala');
    expect(mockFetch.mock.calls.some((c) => String(c[0]).endsWith('/api/remote/photographer/events/e1/wishes'))).toBe(true);
    expect(host.textContent).toContain('Congratulations!');
    expect(host.textContent).toContain('Approve');
  });

  it('says so, with the way to collect some, when there are none', async () => {
    mockFetch.mockImplementation(() => json({ action: 1, data: [] }));
    await act(async () => root.render(<HostWishesHost />));
    await act(async () => { openHostWishes({ eventId: 'e2', title: 'Quiet one' }); });
    await act(async () => { await Promise.resolve(); });
    expect(host.textContent).toContain('No moments yet');
  });
});
