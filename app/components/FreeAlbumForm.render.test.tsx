import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./MoneyInput', () => ({ default: () => <div data-testid="money" /> }));

import FreeAlbumForm from './FreeAlbumForm';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Harness({ onMode }: { onMode: (m: string) => void }) {
  const [mode, setMode] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE');
  return <FreeAlbumForm recipientEmail="" onEmailChange={() => {}} accessMode={mode} onAccessModeChange={(m) => { setMode(m); onMode(m); }} />;
}

let root: Root;
let host: HTMLDivElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('FreeAlbumForm access choice', () => {
  it('starts private: the email is optional and the download cap is offered', () => {
    act(() => root.render(<Harness onMode={() => {}} />));
    const email = host.querySelector('#recipientEmail') as HTMLInputElement;
    expect(email).toBeTruthy();
    expect(email.required).toBe(false);
    expect(host.querySelector('#freeMaxDownloads')).toBeTruthy();
  });

  it('public hides the email, the cap and the price, because a public album is always free', () => {
    const picked = vi.fn();
    act(() => root.render(<Harness onMode={picked} />));
    const publicCard = Array.from(host.querySelectorAll('[role="radio"]')).find((b) => b.textContent?.startsWith('Public')) as HTMLElement;
    act(() => publicCard.click());
    expect(picked).toHaveBeenCalledWith('PUBLIC');
    expect(host.querySelector('#recipientEmail')).toBeNull();
    expect(host.querySelector('#freeMaxDownloads')).toBeNull();
    expect(host.querySelector('[data-testid="money"]')).toBeNull();
  });
});
