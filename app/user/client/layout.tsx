'use client';

import { useEffect, useState } from 'react';
import PendingMilestonePaymentModal from '@/app/components/PendingMilestonePaymentModal';
import RouteGuard from '@/app/components/RouteGuard';
import { useLook } from '@/app/look/LookContext';
import GlassShell from '@/app/components/glass/GlassShell';

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const look = useLook();
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Show modal on page load (every navigation)
  useEffect(() => {
    setShowPaymentModal(true);
  }, []);

  // RouteGuard consults ROUTE_RULES and bounces restricted team
  // members to /user/not-authorized when the current pathname
  // requires permissions they don't hold. Owners pass every gate.
  return (
    <RouteGuard>
      <GlassShell>{children}</GlassShell>
      {/* In the look of the website what is to be paid stands first on Home and in the bar of every page, instead of a window over it. */}
      {!look && <PendingMilestonePaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
      />}
    </RouteGuard>
  );
}
