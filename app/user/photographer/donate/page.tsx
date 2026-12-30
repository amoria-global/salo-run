'use client';
import DonatePage from '@/app/pages/donate';
import Give from '@/app/look/give/Give';
import { useLook } from '@/app/look/LookContext';

export default function Page() {
  return useLook() ? <Give role="photographer" /> : <DonatePage userRole="photographer" />;
}
