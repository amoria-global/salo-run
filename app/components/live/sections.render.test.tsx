import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatVideoList, EventTabs, ModerationQueue, SendWishes, WishesFeed } from './index';
import type { Wish } from '@/lib/live/types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const wish = (o: Partial<Wish> = {}): Wish => ({ id: 'w1', type: 'text', authorName: 'Aline', message: 'Congratulations', visibility: 'public', status: 'approved', mine: false, ...o });

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});
const render = (el: React.ReactElement) => act(() => root.render(el));
const btn = (t: string) => [...document.querySelectorAll('button')].find((b) => b.textContent?.includes(t)) as HTMLButtonElement | undefined;

describe('EventTabs', () => {
  it('is a tablist with the selected tab marked, and switches on click', () => {
    const onChange = vi.fn();
    render(<EventTabs value="live" onChange={onChange} wishCount={3} />);
    const tabs = [...host.querySelectorAll('[role="tab"]')];
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    expect(tabs[1].textContent).toContain('3');
    act(() => (tabs[1] as HTMLButtonElement).click());
    expect(onChange).toHaveBeenCalledWith('wishes');
  });
});

describe('WishesFeed', () => {
  const props = { onRetry: vi.fn(), onPlay: vi.fn(), onHideOwn: vi.fn() };

  it('shows a loading state, an error with a retry, and an empty state', () => {
    render(<WishesFeed {...props} state="loading" wishes={[]} variant="full" />);
    expect(host.querySelector('[aria-label="Loading wishes"]')).not.toBeNull();
    render(<WishesFeed {...props} state="error" wishes={[]} variant="full" />);
    act(() => btn('Try again')!.click());
    expect(props.onRetry).toHaveBeenCalled();
    render(<WishesFeed {...props} state="ready" wishes={[]} variant="full" />);
    expect(host.textContent).toContain('No wishes yet');
  });

  it('shows video items with a thumbnail button and duration, and text items with avatar, name and message', () => {
    render(<WishesFeed {...props} state="ready" variant="full" wishes={[wish({ id: 'v', type: 'video', videoUrl: 'https://v/x.webm', durationSeconds: 34, message: '[Video Wish]' }), wish({ id: 't' })]} />);
    expect(host.textContent).toContain('0:34');
    act(() => (host.querySelector('button[aria-label^="Play video wish"]') as HTMLButtonElement).click());
    expect(props.onPlay).toHaveBeenCalled();
    expect(host.textContent).toContain('Congratulations');
    expect(host.textContent).toContain('Aline');
  });

  it('previews three with See all, and offers Hide on your own wish and Report on others', () => {
    const onSeeAll = vi.fn();
    const many = ['a', 'b', 'c', 'd'].map((id) => wish({ id, authorName: id.toUpperCase() }));
    render(<WishesFeed {...props} state="ready" variant="preview" total={4} wishes={many} onSeeAll={onSeeAll} />);
    expect(host.querySelectorAll('li').length).toBe(3);
    act(() => btn('See all')!.click());
    expect(onSeeAll).toHaveBeenCalled();

    const onReport = vi.fn();
    render(<WishesFeed {...props} state="ready" variant="full" wishes={[wish({ id: 'mine', mine: true }), wish({ id: 'theirs' })]} canReport onReport={onReport} />);
    const menus = [...host.querySelectorAll('button[aria-haspopup="menu"]')] as HTMLButtonElement[];
    act(() => menus[0].click());
    expect(btn('Hide my wish')).toBeDefined();
    act(() => btn('Hide my wish')!.click());
    expect(props.onHideOwn).toHaveBeenCalledWith(expect.objectContaining({ id: 'mine' }));
    act(() => menus[1].click());
    act(() => btn('Report')!.click());
    expect(onReport).toHaveBeenCalledWith(expect.objectContaining({ id: 'theirs' }));
  });
});

describe('ModerationQueue', () => {
  const props = { onApprove: vi.fn(), onHide: vi.fn(), onRetry: vi.fn(), onPlay: vi.fn() };

  it('offers Approve and Hide on a pending public wish, and no Approve on a private one', () => {
    render(<ModerationQueue {...props} state="ready" wishes={[wish({ id: 'p', status: 'pending' }), wish({ id: 'q', visibility: 'private', status: 'pending' })]} />);
    expect([...document.querySelectorAll('button')].filter((b) => b.textContent?.includes('Approve')).length).toBe(1);
    act(() => btn('Approve')!.click());
    expect(props.onApprove).toHaveBeenCalledWith(expect.objectContaining({ id: 'p' }));
    expect(host.textContent).toContain('1 waiting for your decision');
  });

  it('tells the host whether a video sender agreed to social media use, and says nothing on a text wish', () => {
    render(<ModerationQueue {...props} state="ready" wishes={[
      wish({ id: 'a', type: 'video', videoUrl: 'https://x/a.mp4', consentAt: '2026-12-22T09:00:00' }),
      wish({ id: 'b', type: 'video', videoUrl: 'https://x/b.mp4' }),
      wish({ id: 'c' }),
    ]} />);
    const states = [...document.querySelectorAll('[data-testid="consent-state"]')].map((n) => n.textContent);
    expect(states).toHaveLength(2);
    expect(states[0]).toContain('agreed');
    expect(states[1]).toContain('No agreement recorded');
  });

  it('shows empty, loading and error states', () => {
    render(<ModerationQueue {...props} state="ready" wishes={[]} />);
    expect(host.textContent).toContain('No wishes yet');
    render(<ModerationQueue {...props} state="loading" wishes={[]} />);
    expect(host.querySelector('[aria-label="Loading wishes"]')).not.toBeNull();
    render(<ModerationQueue {...props} state="error" wishes={[]} />);
    expect(btn('Try again')).toBeDefined();
  });
});

describe('ChatVideoList', () => {
  const props = { onRetry: vi.fn(), onPlay: vi.fn() };
  const video = (o: Partial<Wish> = {}): Wish => wish({ type: 'video', videoUrl: 'https://x/a.mp4', durationSeconds: 42, ...o });

  it('tells the host who agreed to social media use and who did not, and counts them', () => {
    render(<ChatVideoList {...props} state="ready" videos={[
      video({ id: 'a', authorName: 'Uwase', consentAt: '2026-12-22T10:00:00' }),
      video({ id: 'b', authorName: 'Guest' }),
    ]} />);
    const states = [...document.querySelectorAll('[data-testid="consent-state"]')].map((n) => n.textContent);
    expect(states[0]).toContain('agreed');
    expect(states[1]).toContain('No agreement recorded');
    expect(host.textContent).toContain('1 of 2 agreed to social media use');
    expect(host.textContent).toContain('0:42');
  });

  it('plays a video from its row and has no approve or hide', () => {
    render(<ChatVideoList {...props} state="ready" videos={[video({ id: 'a' })]} />);
    act(() => btn('Watch')!.click());
    expect(props.onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    expect(btn('Approve')).toBeUndefined();
    expect(btn('Hide')).toBeUndefined();
  });

  it('shows empty, loading and error states', () => {
    render(<ChatVideoList {...props} state="ready" videos={[]} />);
    expect(host.textContent).toContain('No video messages in the chat yet');
    render(<ChatVideoList {...props} state="loading" videos={[]} />);
    expect(host.querySelector('[aria-label="Loading video messages"]')).not.toBeNull();
    render(<ChatVideoList {...props} state="error" videos={[]} />);
    act(() => btn('Try again')!.click());
    expect(props.onRetry).toHaveBeenCalled();
  });
});

describe('SendWishes', () => {
  it('opens the composer, and Send stays blocked until public or private is chosen', async () => {
    const send = vi.fn();
    render(<SendWishes eventId="e1" account={{ name: 'A', email: 'a@b.co' }} getFingerprint={async () => 'd'} onSent={send} />);
    act(() => btn('Write a wish')!.click());
    const area = document.querySelector('textarea') as HTMLTextAreaElement;
    act(() => {
      const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
      set.call(area, 'Happy birthday');
      area.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => btn('Send wish')!.click());
    expect(document.body.textContent).toContain('Choose who can see your wish.');
    expect(send).not.toHaveBeenCalled();
  });

  it('offers up to 90 seconds and asks the sender, above Send, to agree that a video may appear on the host\'s social media', () => {
    render(<SendWishes eventId="e1" account={{ name: 'A', email: 'a@b.co' }} getFingerprint={async () => 'd'} />);
    expect(host.textContent).toContain('Up to 90 seconds');
    act(() => btn('Record / upload')!.click());
    const note = document.querySelector('[data-testid="video-consent"]') as HTMLElement;
    const box = note.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(box.checked).toBe(false);
    act(() => box.click());
    expect(box.checked).toBe(true);
    expect(note.textContent).toContain('other footage from this event');
    expect(note.textContent).toContain("host's social media");
    expect(note.textContent).toContain("one of the event's memories");
    // the notice sits before the send button, so it is read before the clip goes
    const send = btn('Send wish')!;
    expect(note.compareDocumentPosition(send) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows no video notice on a text wish', () => {
    render(<SendWishes eventId="e1" account={{ name: 'A', email: 'a@b.co' }} getFingerprint={async () => 'd'} />);
    act(() => btn('Write a wish')!.click());
    expect(document.querySelector('[data-testid="video-consent"]')).toBeNull();
  });

  it('says wishes are closed once the event has ended', () => {
    render(<SendWishes eventId="e1" closed account={null} getFingerprint={async () => 'd'} />);
    expect(host.textContent).toContain('Wishes are closed for this event.');
    expect(btn('Write a wish')).toBeUndefined();
  });
});
