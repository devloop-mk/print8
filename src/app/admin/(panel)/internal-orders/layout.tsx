import { InternalOrdersSubNav } from '@/components/internal-orders/InternalOrdersSubNav';
import { InternalStaffBar } from '@/components/internal-orders/InternalStaffBar';

export default function InternalOrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <InternalStaffBar />
      <InternalOrdersSubNav />
      {children}
    </div>
  );
}