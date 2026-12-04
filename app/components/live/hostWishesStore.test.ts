import { describe, expect, it, vi } from 'vitest';
import { closeHostWishes, getHostWishes, openHostWishes, subscribeHostWishes } from './hostWishesStore';

describe('host wishes page switch', () => {
  it('opens for an event, tells listeners, and closes', () => {
    const seen = vi.fn();
    const off = subscribeHostWishes(seen);
    expect(getHostWishes()).toBeNull();
    openHostWishes({ eventId: 'e1', title: 'Wedding' });
    expect(getHostWishes()).toEqual({ eventId: 'e1', title: 'Wedding' });
    closeHostWishes();
    expect(getHostWishes()).toBeNull();
    expect(seen).toHaveBeenCalledTimes(2);
    off();
    openHostWishes({ eventId: 'e2', title: 'Gala' });
    expect(seen).toHaveBeenCalledTimes(2);
    closeHostWishes();
  });
});
