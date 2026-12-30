import DealPage from '@/app/look/deal/DealPage';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <DealPage role="event-coordinator" id={(await params).id} byEvent />;
}
