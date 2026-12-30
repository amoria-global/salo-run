"use client";

import React from 'react';
import { useLook } from '@/app/look/LookContext';
import { LookHeader } from '@/app/look/team/kit';

interface PageHeaderProps {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  belowActions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow, title, subtitle, actions, belowActions,
}) => useLook() ? <LookHeader title={title} subtitle={subtitle} actions={actions} belowActions={belowActions} /> : (
  <header className="ck-page-header">
    <div style={{ minWidth: 0 }}>
      {eyebrow && (
        <div style={{
          fontSize: '0.78rem', fontWeight: 700, color: 'var(--ck-pink)',
          textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6,
        }}>{eyebrow}</div>
      )}
      <h1 className="ck-page-title">{title}</h1>
      {subtitle && <p className="ck-page-subtitle">{subtitle}</p>}
      {belowActions && <div style={{ marginTop: 14 }}>{belowActions}</div>}
    </div>
    {actions && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>{actions}</div>}
  </header>
);

export default PageHeader;
