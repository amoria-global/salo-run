'use client';
/**
 * The building blocks of the collaboration pages (app/components/ui), drawn in the look. The pages themselves, and every rule about who may
 * see or send what, stay as they are; they only ask for a button, a window or a header. Their words come from the page translator.
 */
import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import Dialog from '../Dialog';
import { useKitWords } from '../kit';
import { Pen, Sign } from '../parts';
import './team.css';

const KIND: Record<string, string> = { primary: 'ln-btn-navy', accent: 'ln-btn-pink', ghost: 'ln-btn-line', soft: 'ln-btn-line', danger: 'ln-btn-red' };
export function LookButton({ variant = 'primary', size = 'md', loading, iconLeft, iconRight, fullWidth, disabled, className = '', children, ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size'> & { variant?: string; size?: string; loading?: boolean; iconLeft?: ReactNode; iconRight?: ReactNode; fullWidth?: boolean }) {
  return <button {...rest} disabled={disabled || loading} aria-busy={loading || undefined} className={`ln-btn ${size === 'sm' ? 'ln-btn-2 ' : ''}${KIND[variant] ?? KIND.primary} ${className}`} style={{ ...rest.style, ...(fullWidth ? { width: '100%' } : {}) }}>{!loading && iconLeft}<span>{children}</span>{!loading && iconRight}</button>;
}
/** The last word of a title by hand, as on every page of the look. */
const inked = (s: string) => { const at = s.trim().lastIndexOf(' '); return at < 0 ? `{${s.trim()}}` : `${s.trim().slice(0, at)} {${s.trim().slice(at + 1)}}`; };
export function LookHeader({ title, subtitle, actions, belowActions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; belowActions?: ReactNode }) {
  const { t } = useLanguage();
  return <header className="kt-top"><div><h1>{typeof title === 'string' ? <span data-no-translate=""><Pen text={inked(t(title))} /></span> : title}</h1>{subtitle && <p>{subtitle}</p>}{belowActions}</div>{actions && <div className="ln-acts">{actions}</div>}</header>;
}
export const LookEmpty = ({ title, description, action }: { title: string; description?: string; action?: ReactNode }) => <div className="tm-none"><h2>{title}</h2>{description && <p>{description}</p>}{action && <div className="ln-acts">{action}</div>}</div>;
export const LookTabs = ({ items, active, onChange }: { items: { key: string; label: ReactNode; count?: number }[]; active: string; onChange: (k: string) => void }) => <div className="ln-chips" role="group">{items.map((i) => <button key={i.key} type="button" className="ln-chip" aria-pressed={active === i.key} onClick={() => onChange(i.key)}>{i.label}{i.count ? ` ${i.count}` : ''}</button>)}</div>;
export const LookSearch = ({ onClear: _, ...rest }: InputHTMLAttributes<HTMLInputElement> & { onClear?: () => void }) => <label className="kt-find"><Sign name="search" size={19} /><input {...rest} type="search" /></label>;
export function LookModal({ onClose, title, description, size, lockBackdrop, footer, children }: { onClose: () => void; title?: ReactNode; description?: ReactNode; size?: string; lockBackdrop?: boolean; footer?: ReactNode; children?: ReactNode }) {
  const id = useId(), k = useKitWords();
  return <Dialog labelledBy={id} wide={size !== 'sm'} busy={lockBackdrop} onClose={onClose} closeLabel={k.close}><div className="tm" data-translate=""><h2 id={id}>{title}</h2>{description && <p>{description}</p>}{children}{footer && <div className="dg-acts">{footer}</div>}</div></Dialog>;
}
