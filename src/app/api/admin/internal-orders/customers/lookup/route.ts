import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin/api-auth';
import { countOrdersForCustomer, findCustomerByPhone } from '@/lib/internal-orders/db';

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi(request);
  if (error) return error;

  const phone = request.nextUrl.searchParams.get('phone')?.trim() ?? '';
  if (!phone) {
    return NextResponse.json({ customer: null, orderCount: 0 });
  }

  try {
    const customer = await findCustomerByPhone(phone);
    if (!customer) {
      return NextResponse.json({ customer: null, orderCount: 0 });
    }
    const orderCount = await countOrdersForCustomer(customer.id);
    return NextResponse.json({ customer, orderCount });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Lookup failed' },
      { status: 500 },
    );
  }
}