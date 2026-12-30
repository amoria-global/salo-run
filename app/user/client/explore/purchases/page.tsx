'use client';
import ExploreAccountPage from '@/app/components/explore/ExploreAccountPage';
import Kept from '@/app/look/kept/Kept';
import { useLook } from '@/app/look/LookContext';

export default function Page() {
  return useLook() ? <Kept view="purchases" /> : <ExploreAccountPage view="purchases" />;
}
