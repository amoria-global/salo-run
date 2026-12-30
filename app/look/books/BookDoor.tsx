'use client';
import dynamic from 'next/dynamic';
import { useLook } from '../LookContext';
import type { Role } from '../rooms';

const Shelf = dynamic(() => import('./ShelfPage')), Book = dynamic(() => import('./BookPage'));
const OldShelf = dynamic(() => import('@/app/components/photobooks/PhotobooksPage'), { ssr: false }), OldBook = dynamic(() => import('@/app/components/photobooks/PhotobookDetailView'), { ssr: false });
export default function BookDoor({ role, one = false }: { role: Role; one?: boolean }) {
  const look = useLook();
  if (one) return look ? <Book role={role} /> : <OldBook role={role} />;
  return look ? <Shelf role={role} /> : <OldShelf role={role} />;
}
