import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { radioProps } from './radio';

let root: Root, host: HTMLElement;
function Choices() {
  const [v, setV] = useState<string | null>(null);
  return <div role="radiogroup" aria-label="Package">{['a', 'b', 'c'].map((x, i) => <div key={x} id={x} {...radioProps({ checked: v === x, onSelect: () => setV(x), disabled: x === 'b', first: v === null && i === 0 })}>{x}</div>)}</div>;
}
const el = (id: string) => host.querySelector<HTMLElement>('#' + id)!;
const key = (id: string, k: string) => act(async () => { el(id).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  await act(async () => root.render(<Choices />));
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

it('can be reached and chosen without a mouse, and says what is chosen', async () => {
  expect(['a', 'b', 'c'].map((x) => el(x).tabIndex)).toEqual([0, -1, -1]);
  await key('a', ' ');
  expect(el('a').getAttribute('aria-checked')).toBe('true');
});
it('arrows move to the next choice, skip one that is not available, and wrap round', async () => {
  await key('a', 'ArrowDown');
  expect(document.activeElement?.id).toBe('c');
  expect(el('c').getAttribute('aria-checked')).toBe('true');
  expect(el('c').tabIndex).toBe(0);
  await key('c', 'ArrowDown');
  expect(document.activeElement?.id).toBe('a');
});
it('a choice that is not available cannot be chosen', async () => {
  await act(async () => el('b').click());
  await key('b', 'Enter');
  expect(el('b').getAttribute('aria-checked')).toBe('false');
});
