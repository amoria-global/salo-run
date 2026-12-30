'use client';
import dynamic from 'next/dynamic';
import { useLook } from '../LookContext';
import type { Role } from '../rooms';

const Gallery = dynamic(() => import('./Gallery')), Album = dynamic(() => import('./Album'));
const OldGallery = dynamic(() => import('@/app/pages/client/gallery'), { ssr: false }), OldAlbum = dynamic(() => import('@/app/pages/client/album-detail'), { ssr: false });
export default function PhotoDoor({ role, one = false }: { role: Exclude<Role, 'photographer'>; one?: boolean }) {
  const look = useLook();
  if (one) return look ? <Album role={role} /> : <OldAlbum userRole={role} />;
  return look ? <Gallery role={role} /> : <OldGallery />;
}
