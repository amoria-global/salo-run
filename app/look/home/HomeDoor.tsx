'use client';
import dynamic from 'next/dynamic';
import { useLook } from '../LookContext';
import type { Role } from '../rooms';
import Home from './Home';

const Before = {
  client: dynamic(() => import('./before/ClientBefore'), { ssr: false }), 'event-coordinator': dynamic(() => import('./before/OrganizerBefore'), { ssr: false }), photographer: dynamic(() => import('@/app/components/glass/home/HomeSwitch'), { ssr: false }),
};
/** Home in the look of the website, or the one before it. Nobody downloads both. */
export default function HomeDoor({ role }: { role: Role }) {
  const Old = Before[role];
  return useLook() ? <Home role={role} /> : <Old />;
}
