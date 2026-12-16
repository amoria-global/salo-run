import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PickOrType, SuggestionChips } from './SuggestControls';

/**
 * The profile editor's pick-instead-of-type controls: a list with a way out, a saved value that is not in the list
 * shown as typed text (never lost), a plain text box when there is no list, and suggestion chips that fill nothing
 * until tapped.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

const change = (el: HTMLElement, value: string) => {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
};

function Harness({ initial, options }: { initial: string; options: string[] }) {
  const [v, setV] = useState(initial);
  return (
    <>
      <label htmlFor="f">Role</label>
      <PickOrType id="f" value={v} onChange={setV} options={options} typePlaceholder="type" />
      <output data-testid="value">{v}</output>
    </>
  );
}
const value = () => host.querySelector('[data-testid="value"]')!.textContent;

describe('PickOrType', () => {
  it('lists the options and reports the choice', async () => {
    await act(async () => { root.render(<Harness initial="" options={['Photographer', 'Editor']} />); });
    const select = host.querySelector('select') as HTMLSelectElement;
    expect(Array.from(select.options).map(o => o.text)).toEqual(['Choose one', 'Photographer', 'Editor', 'Something else, I will type it']);
    await act(async () => { change(select, 'Editor'); });
    expect(value()).toBe('Editor');
    expect(host.querySelector('input')).toBeNull();
  });

  it('shows a saved value that is not in the list as typed text and keeps it', async () => {
    await act(async () => { root.render(<Harness initial="Kigali, Rwanda" options={['Across Rwanda']} />); });
    expect((host.querySelector('select') as HTMLSelectElement).value).toBe('__other__');
    expect((host.querySelector('input') as HTMLInputElement).value).toBe('Kigali, Rwanda');
    expect(value()).toBe('Kigali, Rwanda');
  });

  it('"Something else" opens a text box the person can type in', async () => {
    await act(async () => { root.render(<Harness initial="Editor" options={['Photographer', 'Editor']} />); });
    await act(async () => { change(host.querySelector('select') as HTMLSelectElement, '__other__'); });
    const input = host.querySelector('input') as HTMLInputElement;
    expect(input).not.toBeNull();
    await act(async () => { change(input, 'Drone pilot'); });
    expect(value()).toBe('Drone pilot');
    expect((host.querySelector('select') as HTMLSelectElement).value).toBe('__other__');
  });

  it('is a plain text box when there is no list, and the label reaches it', async () => {
    await act(async () => { root.render(<Harness initial="" options={[]} />); });
    expect(host.querySelector('select')).toBeNull();
    const input = host.querySelector('input') as HTMLInputElement;
    expect(host.querySelector('label')!.getAttribute('for')).toBe(input.id);
    await act(async () => { change(input, 'Lead'); });
    expect(value()).toBe('Lead');
  });
});

describe('SuggestionChips', () => {
  it('fills nothing until tapped, then reports the pressed one', async () => {
    const onChange = vi.fn();
    await act(async () => { root.render(<SuggestionChips suggestions={['one', 'two']} value="" onChange={onChange} />); });
    expect(onChange).not.toHaveBeenCalled();
    const chips = Array.from(host.querySelectorAll('button'));
    expect(chips.map(c => c.getAttribute('aria-pressed'))).toEqual(['false', 'false']);
    await act(async () => { chips[1].click(); });
    expect(onChange).toHaveBeenCalledWith('two');
  });

  it('marks the chip that matches the text and renders nothing without suggestions or when disabled', async () => {
    await act(async () => { root.render(<SuggestionChips suggestions={['one', 'two']} value="two" onChange={vi.fn()} />); });
    expect(Array.from(host.querySelectorAll('button')).map(c => c.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    await act(async () => { root.render(<SuggestionChips suggestions={[]} value="" onChange={vi.fn()} />); });
    expect(host.querySelector('button')).toBeNull();
    await act(async () => { root.render(<SuggestionChips suggestions={['a']} value="" onChange={vi.fn()} disabled />); });
    expect(host.querySelector('button')).toBeNull();
  });
});
