// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotifController } from '@/app/components/glass/pages/GlassNotificationsView';
import Inbox from './Inbox';
import { News } from './News';

vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/context/CurrencyContext', () => ({ useCurrency: () => ({ formatPriceIso: (n: number) => `USD ${n}` }) }));
vi.mock('@/app/components/chat/ChatAlbumShare', () => ({ AlbumShareCard: () => null, ShareAlbumButton: () => <i id="share" /> }));
vi.mock('@/app/components/notifications/useClientNotifications', () => ({ useClientNotifications: vi.fn() }));
vi.mock('@/app/components/notifications/usePhotographerNotifications', () => ({ usePhotographerNotifications: vi.fn() }));

let at: HTMLDivElement, root: Root;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; at = document.body.appendChild(document.createElement('div')); root = createRoot(at); });
afterEach(() => { act(() => root.unmount()); at.remove(); });

const them = { id: 'x', name: 'patrick nshuti', image: '', userType: 'client', isOnline: false }, msg = (id: string, o = {}) => ({ id, senderId: 'me', content: id, type: 'text', isRead: false, createdAt: '2026-12-30T08:00:00Z', ...o });
const chat = (more: object = {}) => ({ conversations: [{ id: 'x', participants: [them], unreadCount: 0, isPinned: false, messages: [msg('fine'), msg('lost', { status: 'failed' }), msg('temp-1')] }], conversationsLoaded: true, conversationsError: false, loadedThreads: ['x'], selectedConversation: 'x', searchQuery: '', activeFilter: 'all', messageInput: '', isSending: false, contacts: [], contactSearchQuery: '', messagesEndRef: { current: null }, emojiPickerRef: { current: null }, getOtherParticipant: () => them, currentUserId: 'me', activeEmojiCategory: 'Smileys', sendMessage: vi.fn(), retryMessage: vi.fn(), ...more });
const talk = (c: object, role: 'client' | 'photographer' = 'client') => act(() => root.render(<Inbox ctl={c} role={role} />));

describe('messages', () => {
  it('keeps one that was not sent, says so, and sends that one again', () => {
    const c = chat(); talk(c); const again = [...document.querySelectorAll('button')].filter((b) => /Not sent/.test(b.textContent!)); expect(again).toHaveLength(1);
    act(() => again[0].click()); expect(c.retryMessage).toHaveBeenCalledWith('lost');
  });
  it('sends nothing empty and nothing twice', () => {
    const press = () => act(() => { document.querySelector('.ib-write')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    let c = chat({ messageInput: '   ' }); talk(c); press(); expect(c.sendMessage).not.toHaveBeenCalled();
    c = chat({ messageInput: 'Hello', isSending: true }); talk(c); press(); expect(c.sendMessage).not.toHaveBeenCalled();
    c = chat({ messageInput: 'Hello' }); talk(c); press(); expect(c.sendMessage).toHaveBeenCalledTimes(1);
  });
  it('lets only a photographer who may share albums share them', () => {
    talk(chat({ canShareAlbums: true })); expect(document.getElementById('share')).toBeNull();
    talk(chat(), 'photographer'); expect(document.getElementById('share')).toBeNull();
    talk(chat({ canShareAlbums: true }), 'photographer'); expect(document.getElementById('share')).not.toBeNull();
  });
});

const news = (more: object = {}) => { const n = [{ id: '1', type: 'payment', title: 'Payment Received', message: 'm', timestamp: 'now', read: false, referenceId: 'a b' }, { id: '2', type: 'security', title: 'Password Changed', message: 'm', timestamp: 'now', read: true }]; return { notifications: n, filteredNotifications: n, unreadCount: 1, loading: false, activeFilter: 'all', filterOptions: [], markAsRead: vi.fn(), getNotificationDest: (x: { id: string }) => (x.id === '1' ? '/user/client/payments?tab=1' : null), ...more }; };
describe('news', () => {
  it('leads straight to what it is about, marked there, and is read from then on', () => {
    const s = news(); act(() => root.render(<News s={s as unknown as NotifController} />)); const a = document.querySelector<HTMLAnchorElement>('.nw-list a')!;
    expect(a.getAttribute('href')).toBe('/user/client/payments?tab=1&highlight=a%20b'); a.addEventListener('click', (e) => e.preventDefault()); act(() => a.click()); expect(s.markAsRead).toHaveBeenCalledWith('1'); expect(document.querySelectorAll('.nw-list li > button')).toHaveLength(1);
  });
  it('does not call it quiet when the list could not be read', () => {
    const again = vi.fn(); act(() => root.render(<News s={news({ notifications: [], filteredNotifications: [], unreadCount: 0, loadFailed: true, again }) as unknown as NotifController} />)); expect(document.body.textContent).toMatch(/could not be loaded/);
    act(() => [...document.querySelectorAll('button')].find((b) => /Try again/.test(b.textContent!))!.click()); expect(again).toHaveBeenCalled();
  });
});
