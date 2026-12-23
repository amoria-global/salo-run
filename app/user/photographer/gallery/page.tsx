import { redirect } from 'next/navigation';

/** Ownership complaint notices sent before 2026-12-23 link here. The albums they are about live in the content tab. */
export default function Page() {
  redirect('/user/photographer/events?tab=content');
}
