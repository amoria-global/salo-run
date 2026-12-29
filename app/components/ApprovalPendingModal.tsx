"use client";

import Modal from "./ui/Modal";
import Button from "./ui/Button";

/** Said after a profile that is not accepted yet was saved. Its only button used to sign the photographer out. */
export default function ApprovalPendingModal({ isOpen, waiting, onClose }: { isOpen: boolean; /** Nothing is missing: the team looks at it now. */ waiting: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" title={waiting ? 'Your profile is with our team' : 'Your changes are saved'} footer={<Button variant="primary" fullWidth onClick={onClose}>Go on</Button>}>
      <p style={{ margin: 0, color: 'var(--ck-text-soft)', lineHeight: 1.6 }}>
        {waiting ? 'We look at it and write to you as soon as clients can find you. Until then you can keep working on it.' : 'Something our team needs is still missing. The card at the top of this page says what.'}
      </p>
    </Modal>
  );
}
