import Page from '@/app/pages/client/home';
import RoleHomeSwitch from '@/app/components/glass/home/RoleHomeSwitch';

/** The home before this look, exactly as it was. Leaves with it. */
export default function Before() {
  return <RoleHomeSwitch role="client"><Page /></RoleHomeSwitch>;
}
