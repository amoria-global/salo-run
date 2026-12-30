'use client';

import MilestonesPage from '@/app/components/referral/MilestonesPage';
import { useLook } from '@/app/look/LookContext';
import Steps from '@/app/look/team/Steps';

export default function Page() {
  return useLook() ? <Steps /> : <MilestonesPage />;
}
