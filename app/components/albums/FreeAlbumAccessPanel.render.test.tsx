import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({ colors: { bgCard: '#fff', bgTertiary: '#eee', textPrimary: '#000', textSecondary: '#444', textTertiary: '#777', borderPrimary: '#ccc' } }),
}));
const authFetch = vi.fn();
vi.mock('@/app/providers/AuthProvider', () => ({ dashboardAuthFetch: (...a: unknown[]) => authFetch(...a) }));
vi.mock('@/lib/api', () => ({ getApiUrl: () => 'https://api.test' }));

import { FreeAlbumAccessPanel } from './FreeAlbumAccessPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
beforeEach(() => { authFetch.mockReset(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

const click = (el: Element | null) => act(() => { (el as HTMLElement).click(); });

describe('FreeAlbumAccessPanel', () => {
  it('a private album shows its code, warns before going public, then calls the switch route', async () => {
    authFetch.mockResolvedValue({ ok: true, json: async () => ({ action: 1, data: { accessCode: 'pabc123', recipientEmail: null } }) });
    const onChanged = vi.fn();
    act(() => root.render(<FreeAlbumAccessPanel album={{ id: 'a1', isFreeAlbum: true, freeAccessMode: 'PRIVATE', accessCode: '123456' }} onChanged={onChanged} />));
    expect(host.textContent).toContain('123456');
    click(host.querySelector('[data-testid="free-access-switch"]'));
    expect(host.textContent).toContain('current access code and any emailed invitation stop working');
    expect(authFetch).not.toHaveBeenCalled();
    await act(async () => { (host.querySelector('[data-testid="free-access-confirm"]') as HTMLElement).click(); });
    expect(authFetch.mock.calls[0][0]).toBe('https://api.test/api/remote/photographer/albums/free/a1/access');
    expect(JSON.parse(authFetch.mock.calls[0][1].body)).toEqual({ accessMode: 'PUBLIC', recipientEmail: '' });
    expect(authFetch.mock.calls[0][1].method).toBe('PUT');
    expect(onChanged).toHaveBeenCalledWith({ freeAccessMode: 'PUBLIC', accessCode: 'pabc123', recipientEmail: '' });
  });

  it('a public album shows its link, and going private takes an optional email and warns the link dies', () => {
    act(() => root.render(<FreeAlbumAccessPanel album={{ id: 'a1', isFreeAlbum: true, freeAccessMode: 'PUBLIC', accessCode: 'pabc123' }} onChanged={() => {}} />));
    expect(host.textContent).toContain('https://connekyt.com/user/find-my-photos?code=pabc123');
    click(host.querySelector('[data-testid="free-access-switch"]'));
    expect(host.textContent).toContain('public link stops working right away');
    expect(host.querySelector('#free-access-email')).toBeTruthy();
  });

  it('shows the server message when the switch is refused', async () => {
    authFetch.mockResolvedValue({ ok: false, json: async () => ({ action: 0, message: 'This album has been archived' }) });
    act(() => root.render(<FreeAlbumAccessPanel album={{ id: 'a1', isFreeAlbum: true, freeAccessMode: 'PRIVATE', accessCode: '123456' }} onChanged={() => {}} />));
    click(host.querySelector('[data-testid="free-access-switch"]'));
    await act(async () => { (host.querySelector('[data-testid="free-access-confirm"]') as HTMLElement).click(); });
    expect(host.textContent).toContain('This album has been archived');
  });
});
