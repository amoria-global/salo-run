'use client';

import MoneyInput from './MoneyInput';
import React from 'react';

interface FreeAlbumFormProps {
  recipientEmail: string;
  onEmailChange: (email: string) => void;
  /** PRIVATE: viewers need the access code. PUBLIC: anyone with the link. */
  accessMode?: 'PRIVATE' | 'PUBLIC';
  onAccessModeChange?: (mode: 'PRIVATE' | 'PUBLIC') => void;
  maxFreeDownloads?: string;
  onMaxFreeDownloadsChange?: (v: string) => void;
  pricePerExtraImage?: string;
  onPricePerExtraImageChange?: (v: string) => void;
  // Currency selector for the extras price. Only shown when
  // pricePerExtraImage is set; without one, the client cap+pay flow
  // on knockout has nothing to charge in.
  currencyId?: string;
  onCurrencyChange?: (id: string) => void;
  currencies?: Array<{ id?: string; code: string; name?: string }>;
  disabled?: boolean;
  colors?: {
    textPrimary: string;
    textSecondary: string;
    border: string;
    background: string;
  };
}

const FreeAlbumForm: React.FC<FreeAlbumFormProps> = ({
  recipientEmail,
  onEmailChange,
  accessMode = 'PRIVATE',
  onAccessModeChange,
  maxFreeDownloads = '',
  onMaxFreeDownloadsChange,
  pricePerExtraImage = '',
  onPricePerExtraImageChange,
  currencyId = '',
  onCurrencyChange,
  currencies = [],
  disabled = false,
  colors = {
    textPrimary: '#1f2937',
    textSecondary: '#6b7280',
    border: '#e5e7eb',
    background: '#ffffff',
  },
}) => {
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isValid = recipientEmail ? validateEmail(recipientEmail) : true;
  const isPublic = accessMode === 'PUBLIC';
  const modeCard = (mode: 'PRIVATE' | 'PUBLIC', title: string, body: string) => {
    const on = accessMode === mode;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        disabled={disabled}
        onClick={() => onAccessModeChange && onAccessModeChange(mode)}
        style={{
          flex: 1, textAlign: 'left', padding: '0.7rem 0.8rem', borderRadius: '0.6rem', cursor: disabled ? 'default' : 'pointer',
          border: `2px solid ${on ? '#F20C8F' : colors.border}`,
          background: on ? 'rgba(242, 12, 143, 0.06)' : colors.background,
          color: colors.textPrimary,
        }}
      >
        <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: '0.7rem', color: colors.textSecondary, marginTop: '0.2rem', lineHeight: 1.4 }}>{body}</div>
      </button>
    );
  };

  return (
    <div style={{ marginBottom: '1rem' }}>
      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: colors.textPrimary, marginBottom: '0.4rem' }}>Who can open this album?</div>
      <div role="radiogroup" aria-label="Album access" style={{ display: 'flex', gap: '0.6rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {modeCard('PRIVATE', 'Private', 'Viewers need the access code that only you share. You can also send it to one person by email.')}
        {modeCard('PUBLIC', 'Public', 'Anyone with the link can view and download. No code, no email, no sign-in.')}
      </div>
      <div style={{
        background: 'rgba(16, 185, 129, 0.05)',
        border: '1px solid rgba(16, 185, 129, 0.2)',
        borderRadius: '0.5rem',
        padding: '1rem',
        marginBottom: '1rem',
      }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--g-success, #10b981)', fontWeight: 600, marginBottom: '0.25rem' }}>
          ℹ️ FREE Album Details
        </div>
        <div style={{ fontSize: '0.7rem', color: '#6b7280', lineHeight: 1.4 }}>
          • Photos are NOT searchable via facial recognition<br />
          {isPublic
            ? <>• Anyone with the album link can open and download<br />• Always free to download, with no cap<br /></>
            : <>• Viewers enter the access code you share, or the one emailed to your recipient<br />• Free downloads (or set a cap + price for extras below)<br /></>}
          • Album expires in 6 months with 7-day warning
        </div>
      </div>

      {/* Recipient Email */}
      {!isPublic && (<>
      <div>
        <label
          htmlFor="recipientEmail"
          style={{
            fontSize: '0.8rem',
            fontWeight: 600,
            color: colors.textPrimary,
            display: 'block',
            marginBottom: '0.35rem',
          }}
        >
          Send to one person by email (optional)
        </label>
        <input
          id="recipientEmail"
          type="email"
          value={recipientEmail}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="recipient@example.com"
          disabled={disabled}
          style={{
            width: '100%',
            padding: '0.6rem 0.75rem',
            fontSize: '0.85rem',
            border: `1px solid ${!isValid && recipientEmail ? '#ef4444' : colors.border}`,
            borderRadius: '0.4rem',
            background: colors.background,
            color: colors.textPrimary,
            outline: 'none',
            transition: 'border-color 0.2s',
          }}
          onFocus={(e) => (e.target.style.borderColor = !isValid && recipientEmail ? '#ef4444' : '#10b981')}
          onBlur={(e) => (e.target.style.borderColor = !isValid && recipientEmail ? '#ef4444' : colors.border)}
        />
        {!isValid && recipientEmail && (
          <div style={{ fontSize: '0.7rem', color: 'var(--g-error, #ef4444)', marginTop: '0.25rem' }}>
            Please enter a valid email address
          </div>
        )}
        <div style={{ fontSize: '0.7rem', color: colors.textSecondary, marginTop: '0.35rem' }}>
          With an email, the invitation and code go to that person only, and only that address can open the album. Leave it empty to share the access code yourself with as many people as you like.
        </div>
      </div>

      {/* Optional: download cap + price per extra image */}
      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
        <div style={{ flex: 1 }}>
          <label htmlFor="freeMaxDownloads" style={{ fontSize: '0.8rem', fontWeight: 600, color: colors.textPrimary, display: 'block', marginBottom: '0.35rem' }}>
            Max free downloads
          </label>
          <input
            id="freeMaxDownloads"
            type="number"
            min={0}
            step={1}
            value={maxFreeDownloads}
            onChange={(e) => onMaxFreeDownloadsChange && onMaxFreeDownloadsChange(e.target.value)}
            placeholder="Blank = all free"
            disabled={disabled}
            style={{ width: '100%', padding: '0.6rem 0.75rem', fontSize: '0.85rem', border: `1px solid ${colors.border}`, borderRadius: '0.4rem', background: colors.background, color: colors.textPrimary, outline: 'none' }}
          />
        </div>
      </div>
      {/* Price per extra image and its currency in one field. The currency is required once a price is set,
          otherwise the client cap+pay flow on knockout refuses to charge. Pre-filled from props (typically the
          photographer's last-picked paid-album currency). */}
      <div style={{ marginTop: '0.75rem' }}>
        <MoneyInput
          label="Price per extra image"
          id="freeExtraPrice"
          value={pricePerExtraImage}
          onChange={(v) => onPricePerExtraImageChange && onPricePerExtraImageChange(v)}
          currencyId={currencyId}
          onCurrencyChange={(v) => onCurrencyChange && onCurrencyChange(v)}
          currencies={currencies.map((c) => ({ value: c.id || c.code, code: c.code, name: c.name }))}
          placeholder="Blank = no extras"
          showQuickPick={false}
          disabled={disabled}
          error={pricePerExtraImage && pricePerExtraImage.trim() !== '' && !currencyId ? 'A currency is required when charging for extras.' : undefined}
        />
      </div>
      <div style={{ fontSize: '0.7rem', color: colors.textSecondary, marginTop: '0.35rem' }}>
        Leave both blank for a fully free album. Set a cap and the recipient gets that many
        free; selecting more charges the price per extra image (paid like a paid album).
      </div>

      {/* Access Code Info */}
      <div
        style={{
          marginTop: '1rem',
          padding: '0.75rem',
          background: 'rgba(59, 130, 246, 0.05)',
          border: '1px solid rgba(59, 130, 246, 0.15)',
          borderRadius: '0.4rem',
        }}
      >
        <div style={{ fontSize: '0.7rem', color: '#1e40af', lineHeight: 1.4 }}>
          <strong>✓ Access Code:</strong> A 6-digit code will be generated automatically<br />
          <strong>✓ Email Verification:</strong> Viewers confirm their email with a one-time code<br />
          <strong>✓ Reusable:</strong> Viewers can return anytime within 6 months
        </div>
      </div>
      </>)}
    </div>
  );
};

export default FreeAlbumForm;
