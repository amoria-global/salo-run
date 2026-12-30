import Page from '@/app/pages/event-coordinator/home';
import RoleHomeSwitch from '@/app/components/glass/home/RoleHomeSwitch';

/** The home before this look, exactly as it was. Leaves with it. */
export default function Before() {
  return <RoleHomeSwitch role="event-coordinator"><Page /></RoleHomeSwitch>;
}
