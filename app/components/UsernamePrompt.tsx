'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDashboardAuth } from '@/app/providers/AuthProvider';

const PROFILE_PATH = '/user/photographer/profile';

/**
 * A photographer without a username is asked to choose one, on every page of their area, until they do. It is a banner,
 * not a gate: the username is the name clients see, but profile completion does not depend on it.
 */
export default function UsernamePrompt() {
  const { user } = useDashboardAuth();
  const pathname = usePathname();
  if (!user?.needsUsername) return null;
  const onProfile = pathname?.startsWith(PROFILE_PATH);
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F20C8F]/30 bg-[#F20C8F]/10 px-4 py-2 text-sm text-[var(--ck-text)] sm:px-6">
      <span>
        <i className="bi bi-at mr-2 text-[#F20C8F]" aria-hidden />
        <strong>Choose your username.</strong> It is the name clients see on your card, in search, chats and bookings. Your real name stays on your profile page only.
      </span>
      {!onProfile && (
        <Link href={`${PROFILE_PATH}?focus=username`} className="rounded-full border border-[#F20C8F] px-3 py-1 text-xs font-semibold text-[#F20C8F] hover:bg-[#F20C8F] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F20C8F]">
          Set username
        </Link>
      )}
    </div>
  );
}
