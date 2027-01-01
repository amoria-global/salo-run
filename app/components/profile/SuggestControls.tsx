'use client';

import React, { useId, useState } from 'react';
import Menu from '@/app/look/Menu';

const OTHER = '__other__';

interface PickProps {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
  typePlaceholder?: string;
  disabled?: boolean;
  /** The classes or inline style of the page's own inputs, so the picker looks like its neighbours. */
  className?: string;
  style?: React.CSSProperties;
}

/**
 * A choose-one list that keeps a way out: "Something else" opens a text box, and a value that is not in the list
 * (anything already saved) shows in that text box. With no options (the list failed to load) it is a plain text box.
 * Pair it with a <label htmlFor={id}>.
 */
export function PickOrType({ id, value, onChange, options, placeholder = 'Choose one', typePlaceholder, disabled, className, style, menu }: PickProps & { /** The menu of the redesigned pages in place of the browser's. */ menu?: boolean }) {
  const auto = useId();
  const fieldId = id ?? auto;
  const [typing, setTyping] = useState(false);

  if (options.length === 0) {
    return <input id={fieldId} type="text" className={className} style={style} disabled={disabled} value={value} placeholder={typePlaceholder}
      onChange={e => onChange(e.target.value)} />;
  }
  const custom = typing || (value !== '' && !options.includes(value));
  return (
    <>
      {menu ? <Menu id={fieldId} disabled={disabled} value={custom ? OTHER : value} onChange={v => { setTyping(v === OTHER); onChange(v === OTHER ? '' : v); }}
        options={[{ value: '', label: placeholder }, ...options, { value: OTHER, label: 'Something else, I will type it' }]} /> : <select id={fieldId} className={className} style={style} disabled={disabled} value={custom ? OTHER : value}
        onChange={e => {
          if (e.target.value === OTHER) { setTyping(true); onChange(''); return; }
          setTyping(false);
          onChange(e.target.value);
        }}>
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
        <option value={OTHER}>Something else, I will type it</option>
      </select>}
      {custom && (
        <input id={`${fieldId}-own`} type="text" className={className} disabled={disabled} value={value} autoFocus={typing}
          aria-label="Your own wording" placeholder={typePlaceholder ?? 'Type it here'}
          style={{ ...style, marginTop: 6 }} onChange={e => onChange(e.target.value)} />
      )}
    </>
  );
}

interface ChipsProps {
  suggestions: string[];
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  className?: string;
  activeClassName?: string;
  style?: React.CSSProperties;
  activeStyle?: React.CSSProperties;
}

/** Tap-to-use suggestion lines under a text box. Nothing is filled until the person taps one. */
export function SuggestionChips({ suggestions, value, onChange, disabled, className, activeClassName, style, activeStyle }: ChipsProps) {
  if (suggestions.length === 0 || disabled) return null;
  return (
    <div role="group" aria-label="Suggested wording" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
      {suggestions.map((s, i) => {
        const on = value.trim() === s;
        return (
          <button key={s} type="button" aria-pressed={on} onClick={() => onChange(s)}
            className={on && activeClassName ? activeClassName : className}
            style={{ minHeight: 36, padding: '6px 12px', borderRadius: 999, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', ...style, ...(on ? activeStyle : null) }}>
            Suggestion {i + 1}
          </button>
        );
      })}
    </div>
  );
}
