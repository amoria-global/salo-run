import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let mockUser: { needsUsername?: boolean } | null = null;
let mockPath = '/user/photographer/events';
vi.mock('@/app/providers/AuthProvider', () => ({ useDashboardAuth: () => ({ user: mockUser }) }));
vi.mock('next/navigation', () => ({ usePathname: () => mockPath }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import UsernamePrompt from './UsernamePrompt';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('UsernamePrompt', () => {
  let host: HTMLDivElement; let root: Root;
  beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });
  const render = () => act(() => { root.render(<UsernamePrompt />); });

  it('asks a photographer without a username to choose one and links to the profile', () => {
    mockUser = { needsUsername: true }; mockPath = '/user/photographer/events'; render();
    expect(host.textContent).toContain('Choose your username');
    expect(host.textContent).toContain('real name stays on your profile page only');
    expect(host.querySelector('a')?.getAttribute('href')).toContain('/user/photographer/profile');
  });

  it('shows no link on the profile page itself, where the field is', () => {
    mockUser = { needsUsername: true }; mockPath = '/user/photographer/profile'; render();
    expect(host.textContent).toContain('Choose your username');
    expect(host.querySelector('a')).toBeNull();
  });

  it('shows nothing once the username is set, or for other people', () => {
    mockUser = { needsUsername: false }; render();
    expect(host.textContent).toBe('');
    mockUser = null; render();
    expect(host.textContent).toBe('');
  });
});
