import type { KeyboardEvent } from 'react';

type Choice = { checked: boolean; onSelect: () => void; disabled?: boolean; /** True for the one the Tab key lands on while nothing is chosen. */ first?: boolean };

/**
 * Makes a styled card behave like a radio button: Tab reaches the group, arrows move and choose, Space and Enter choose, and a
 * screen reader hears what is chosen. Put the cards inside an element with role="radiogroup" and a label.
 */
export function radioProps({ checked, onSelect, disabled = false, first = false }: Choice) {
  return {
    role: 'radio' as const,
    'aria-checked': checked,
    'aria-disabled': disabled || undefined,
    tabIndex: !disabled && (checked || first) ? 0 : -1,
    'data-radio-card': '',
    onClick: () => { if (!disabled) onSelect(); },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!disabled) onSelect();
        return;
      }
      const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const all = [...(e.currentTarget.closest('[role="radiogroup"]')?.querySelectorAll<HTMLElement>('[role="radio"]:not([aria-disabled="true"])') ?? [])];
      const next = all[(all.indexOf(e.currentTarget) + step + all.length) % all.length];
      next?.focus();
      next?.click();
    },
  };
}
