import 'server-only';

import { nanoid } from 'nanoid';
import { getSupabaseAdmin, formatSupabaseError } from '@/lib/supabase/client';
import { computeOrderTotals, internalOrderProductRevenueMkd, lineTotal } from './money';
import {
  deriveLifecycleStatus,
  designStatusOnItemEdit,
  initialDesignStatusForItem,
  initialProductionStatus,
  itemProductionComplete,
  itemReadyForProduction,
} from './derive';
import { normalizePhoneMk } from './phone';
import { buildSupabaseIlikeOr } from './search';
import type { InternalOrderSortColumn, InternalOrderSortDir } from './sort';
import {
  periodStartSkopjeIso,
  type InternalOrderPeriodStats,
  type InternalOrderStatsPeriod,
} from './stats';
import { linkOrderAttachments, listOrderAttachments } from './attachments';
import { itemDesignBrief } from './design-instructions';
import { INTERNAL_ORDERS_PAGE_SIZE } from './list-pagination';
import type {
  InternalActivityRecord,
  InternalCustomerRecord,
  InternalOrderDraftPayload,
  InternalOrderItemInput,
  InternalOrderItemRecord,
  InternalOrderListEntry,
  InternalOrderListLine,
  InternalOrderRecord,
  InternalOrderWithItems,
  InternalOverviewMetrics,
  InternalPipelineStatus,
  InternalStaffRecord,
  InternalStaffRole,
} from './types';

function mapStaff(row: {
  id: string;
  display_name: string;
  roles: unknown;
  active: boolean;
}): InternalStaffRecord {
  const roles = Array.isArray(row.roles)
    ? (row.roles as InternalStaffRole[])
    : [];
  return {
    id: row.id,
    displayName: row.display_name,
    roles,
    active: row.active,
  };
}

function mapCustomer(row: {
  id: string;
  full_name: string;
  phone: string | null;
  instagram_username: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}): InternalCustomerRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    instagramUsername: row.instagram_username,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOrder(row: Record<string, unknown>): InternalOrderRecord {
  return {
    id: row.id as string,
    orderNumber: row.order_number as string,
    manualSerial: (row.manual_serial as string | null) ?? null,
    pipelineStatus:
      (row.pipeline_status as InternalPipelineStatus | undefined) ?? 'confirmed',
    lifecycleStatus: row.lifecycle_status as InternalOrderRecord['lifecycleStatus'],
    priority: row.priority as InternalOrderRecord['priority'],
    deadlineAt: (row.deadline_at as string | null) ?? null,
    orderSource: (row.order_source as InternalOrderRecord['orderSource']) ?? null,
    paymentMethod: (row.payment_method as InternalOrderRecord['paymentMethod']) ?? null,
    paymentStatus: row.payment_status as InternalOrderRecord['paymentStatus'],
    deliveryMethod: row.delivery_method as InternalOrderRecord['deliveryMethod'],
    deliveryAddress: (row.delivery_address as InternalOrderRecord['deliveryAddress']) ?? null,
    deliveryCostMkd: row.delivery_cost_mkd != null ? Number(row.delivery_cost_mkd) : null,
    discountMkd: row.discount_mkd != null ? Number(row.discount_mkd) : null,
    subtotalMkd: row.subtotal_mkd != null ? Number(row.subtotal_mkd) : null,
    totalMkd: row.total_mkd != null ? Number(row.total_mkd) : null,
    fulfillmentStatus: row.fulfillment_status as InternalOrderRecord['fulfillmentStatus'],
    customerId: (row.customer_id as string | null) ?? null,
    customerName: row.customer_name as string,
    customerPhone: (row.customer_phone as string | null) ?? null,
    instagramUsername: (row.instagram_username as string | null) ?? null,
    internalNotes: (row.internal_notes as string | null) ?? null,
    cargoCompany: (row.cargo_company as string | null) ?? null,
    trackingNumber: (row.tracking_number as string | null) ?? null,
    shippedAt: (row.shipped_at as string | null) ?? null,
    pickedUpAt: (row.picked_up_at as string | null) ?? null,
    createdByStaffId: (row.created_by_staff_id as string | null) ?? null,
    submittedAt: row.submitted_at as string,
    cancelledAt: (row.cancelled_at as string | null) ?? null,
    completedAt: (row.completed_at as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapItem(row: Record<string, unknown>): InternalOrderItemRecord {
  return {
    id: row.id as string,
    sortIndex: row.sort_index as number,
    catalogProductId: (row.catalog_product_id as string | null) ?? null,
    title: row.title as string,
    quantity: row.quantity as number,
    size: (row.size as string | null) ?? null,
    color: (row.color as string | null) ?? null,
    printPosition: (row.print_position as string | null) ?? null,
    printDimensions: (row.print_dimensions as string | null) ?? null,
    unitPriceMkd: row.unit_price_mkd != null ? Number(row.unit_price_mkd) : null,
    lineTotalMkd: row.line_total_mkd != null ? Number(row.line_total_mkd) : null,
    designInstructions: (row.design_instructions as string | null) ?? null,
    designNotRequired: Boolean(row.design_not_required),
    designStatus: row.design_status as InternalOrderItemRecord['designStatus'],
    productionStatus: row.production_status as InternalOrderItemRecord['productionStatus'],
    productionQtyDone: row.production_qty_done as number,
    productionNotes: (row.production_notes as string | null) ?? null,
    assignedDesignerStaffId: (row.assigned_designer_staff_id as string | null) ?? null,
    itemNotes: (row.item_notes as string | null) ?? null,
  };
}

function mapActivity(row: Record<string, unknown>): InternalActivityRecord {
  return {
    id: row.id as string,
    orderId: row.order_id as string,
    itemId: (row.item_id as string | null) ?? null,
    staffId: (row.staff_id as string | null) ?? null,
    action: row.action as string,
    detail: (row.detail as Record<string, unknown>) ?? {},
    createdAt: row.created_at as string,
  };
}

async function allocateOrderNumber(): Promise<string> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('allocate_internal_order_number');
  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  if (typeof data !== 'string' || !data) {
    throw new Error('allocate_internal_order_number returned invalid value');
  }
  return data;
}

async function upsertCustomerFromPayload(
  payload: InternalOrderDraftPayload,
): Promise<string | null> {
  if (payload.customerId) {
    return payload.customerId;
  }

  const phoneNorm = normalizePhoneMk(payload.customerPhone ?? null);
  const supabase = getSupabaseAdmin();

  if (phoneNorm) {
    const { data: existing } = await supabase
      .from('internal_customers')
      .select('id')
      .eq('phone_normalized', phoneNorm)
      .maybeSingle();
    if (existing?.id) {
      await supabase
        .from('internal_customers')
        .update({
          full_name: payload.customerName.trim(),
          phone: payload.customerPhone?.trim() || null,
          instagram_username: payload.instagramUsername?.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id);
      return existing.id;
    }
  }

  const id = nanoid();
  const { error } = await supabase.from('internal_customers').insert({
    id,
    full_name: payload.customerName.trim(),
    phone: payload.customerPhone?.trim() || null,
    phone_normalized: phoneNorm,
    instagram_username: payload.instagramUsername?.trim() || null,
  });

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  return id;
}

function buildItemRows(
  orderId: string,
  items: InternalOrderItemInput[],
  options?: { orderHasDesignAttachments?: boolean; freshItemIds?: boolean },
) {
  const now = new Date().toISOString();
  return items.map((item, index) => {
    const designStatus = initialDesignStatusForItem(item, options);
    return {
      id: options?.freshItemIds ? nanoid() : item.id || nanoid(),
      order_id: orderId,
      sort_index: index,
      catalog_product_id: item.catalogProductId ?? null,
      title: item.title.trim(),
      quantity: item.quantity,
      size: item.size?.trim() || null,
      color: item.color?.trim() || null,
      print_position: item.printPosition?.trim() || null,
      print_dimensions: item.printDimensions?.trim() || null,
      unit_price_mkd: item.unitPriceMkd ?? null,
      line_total_mkd: lineTotal(item),
      design_instructions: item.designInstructions?.trim() || null,
      design_not_required: Boolean(item.designNotRequired),
      design_status: designStatus,
      production_status: initialProductionStatus(designStatus),
      production_qty_done: 0,
      item_notes: item.itemNotes?.trim() || null,
      created_at: now,
      updated_at: now,
    };
  });
}

export async function listStaff(): Promise<InternalStaffRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_staff')
    .select('*')
    .eq('active', true)
    .order('display_name');

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  return (data ?? []).map(mapStaff);
}

export async function listCustomers(search?: string): Promise<InternalCustomerRecord[]> {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from('internal_customers')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(50);

  const q = search?.trim();
  if (q) {
    const digits = normalizePhoneMk(q);
    const nameFilter = buildSupabaseIlikeOr(['full_name'], q);
    if (digits) {
      query = query.or(`phone_normalized.eq.${digits},${nameFilter}`);
    } else {
      query = query.or(nameFilter);
    }
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  return (data ?? []).map(mapCustomer);
}

export async function findCustomerByPhone(
  phone: string,
): Promise<InternalCustomerRecord | null> {
  const phoneNorm = normalizePhoneMk(phone);
  if (!phoneNorm) return null;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_customers')
    .select('*')
    .eq('phone_normalized', phoneNorm)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  if (!data) return null;
  return mapCustomer(data);
}

export async function getCustomerById(id: string): Promise<InternalCustomerRecord | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_customers')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  if (!data) return null;
  return mapCustomer(data);
}

export async function countOrdersForCustomer(customerId: string): Promise<number> {
  const supabase = getSupabaseAdmin();
  const { count, error } = await supabase
    .from('internal_orders')
    .select('id', { count: 'exact', head: true })
    .eq('customer_id', customerId);

  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  return count ?? 0;
}

export async function listOrdersForCustomer(
  customerId: string,
): Promise<InternalOrderRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_orders')
    .select('*')
    .eq('customer_id', customerId)
    .order('submitted_at', { ascending: false });

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  return (data ?? []).map((row) => mapOrder(row as Record<string, unknown>));
}

const INTERNAL_ORDER_SEARCH_COLUMNS = [
  'order_number',
  'manual_serial',
  'customer_name',
  'customer_phone',
  'instagram_username',
  'internal_notes',
] as const;

const INTERNAL_ORDER_ITEM_SEARCH_COLUMNS = [
  'title',
  'design_instructions',
  'item_notes',
] as const;

async function internalOrderIdsMatchingSearch(search: string): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  const orderOr = buildSupabaseIlikeOr([...INTERNAL_ORDER_SEARCH_COLUMNS], search);
  const itemOr = buildSupabaseIlikeOr([...INTERNAL_ORDER_ITEM_SEARCH_COLUMNS], search);

  const [orderHits, itemHits] = await Promise.all([
    supabase.from('internal_orders').select('id').or(orderOr),
    supabase.from('internal_order_items').select('order_id').or(itemOr),
  ]);

  if (orderHits.error) {
    throw new Error(formatSupabaseError(orderHits.error));
  }
  if (itemHits.error) {
    throw new Error(formatSupabaseError(itemHits.error));
  }

  const ids = new Set<string>();
  for (const row of orderHits.data ?? []) {
    ids.add(row.id as string);
  }
  for (const row of itemHits.data ?? []) {
    ids.add(row.order_id as string);
  }

  return [...ids];
}

async function listLinesForOrders(
  orderIds: string[],
): Promise<Map<string, InternalOrderListLine[]>> {
  const grouped = new Map<string, InternalOrderListLine[]>();
  if (orderIds.length === 0) {
    return grouped;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_order_items')
    .select('order_id, title, quantity, design_instructions, item_notes, sort_index')
    .in('order_id', orderIds)
    .order('sort_index');

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  for (const row of data ?? []) {
    const orderId = row.order_id as string;
    const line: InternalOrderListLine = {
      title: (row.title as string).trim(),
      quantity: Number(row.quantity),
      designBrief: itemDesignBrief({
        designInstructions: (row.design_instructions as string | null) ?? null,
        itemNotes: (row.item_notes as string | null) ?? null,
      }),
    };
    const list = grouped.get(orderId) ?? [];
    list.push(line);
    grouped.set(orderId, list);
  }

  return grouped;
}

export async function listInternalOrders(options?: {
  search?: string;
  page?: number;
  pageSize?: number;
  lifecycle?: string;
  pipelineStatus?: string;
  priority?: string;
  sortColumn?: InternalOrderSortColumn;
  sortDir?: InternalOrderSortDir;
  statsPeriod?: InternalOrderStatsPeriod;
}): Promise<{ orders: InternalOrderListEntry[]; total: number }> {
  const supabase = getSupabaseAdmin();
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? INTERNAL_ORDERS_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const sortColumn = options?.sortColumn ?? 'submitted_at';
  const ascending = (options?.sortDir ?? 'desc') === 'asc';

  const search = options?.search?.trim();
  let searchOrderIds: string[] | null = null;
  if (search) {
    const matchedIds = await internalOrderIdsMatchingSearch(search);
    if (matchedIds.length === 0) {
      return { orders: [], total: 0 };
    }
    searchOrderIds = matchedIds;
  }

  let query = supabase
    .from('internal_orders')
    .select('*', { count: 'exact' })
    .order(sortColumn, {
      ascending,
      nullsFirst: !ascending,
    })
    .order('id', { ascending: true })
    .range(from, to);

  if (searchOrderIds) {
    query = query.in('id', searchOrderIds);
  }

  if (options?.lifecycle && options.lifecycle !== 'all') {
    query = query.eq('lifecycle_status', options.lifecycle);
  }

  if (options?.pipelineStatus && options.pipelineStatus !== 'all') {
    query = query.eq('pipeline_status', options.pipelineStatus);
  }

  if (options?.priority && options.priority !== 'all') {
    query = query.eq('priority', options.priority);
  }

  const since = submittedSinceForPeriod(options?.statsPeriod);
  if (since) {
    query = query.gte('submitted_at', since);
  }

  const { data, error, count } = await query;
  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  const orders = (data ?? []).map((row) => mapOrder(row as Record<string, unknown>));
  const linesByOrder = await listLinesForOrders(orders.map((order) => order.id));

  return {
    orders: orders.map((order) => ({
      ...order,
      lines: linesByOrder.get(order.id) ?? [],
    })),
    total: count ?? 0,
  };
}

export async function getInternalOrder(id: string): Promise<InternalOrderWithItems | null> {
  const supabase = getSupabaseAdmin();
  const { data: orderRow, error: orderError } = await supabase
    .from('internal_orders')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (orderError) {
    throw new Error(formatSupabaseError(orderError));
  }
  if (!orderRow) return null;

  const { data: items, error: itemsError } = await supabase
    .from('internal_order_items')
    .select('*')
    .eq('order_id', id)
    .order('sort_index');

  if (itemsError) {
    throw new Error(formatSupabaseError(itemsError));
  }

  const attachments = await listOrderAttachments(id);

  return {
    ...mapOrder(orderRow as Record<string, unknown>),
    items: (items ?? []).map((row) => mapItem(row as Record<string, unknown>)),
    attachments: attachments.map((a) => ({
      id: a.id,
      kind: a.kind,
      uploadedFileId: a.uploadedFileId,
      label: a.label,
      originalName: a.originalName,
      mimeType: a.mimeType,
      itemId: a.itemId,
      createdAt: a.createdAt,
    })),
  };
}

export async function getOrderActivity(orderId: string): Promise<InternalActivityRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_order_activity')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  return (data ?? []).map((row) => mapActivity(row as Record<string, unknown>));
}

/** Permanent delete — child rows cascade; order number is not reused. */
function normalizeManualSerial(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed.slice(0, 32) : null;
}

export async function updateInternalOrderManualSerial(
  orderId: string,
  manualSerial: string | null,
  staffId?: string | null,
): Promise<InternalOrderRecord> {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();
  const value = normalizeManualSerial(manualSerial);

  const { data, error } = await supabase
    .from('internal_orders')
    .update({ manual_serial: value, updated_at: now })
    .eq('id', orderId)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  if (!data) {
    throw new Error('Order not found');
  }

  await logActivity(orderId, 'manual_serial_updated', staffId, { manualSerial: value });
  return mapOrder(data as Record<string, unknown>);
}

export async function deleteInternalOrder(id: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error, count } = await supabase
    .from('internal_orders')
    .delete({ count: 'exact' })
    .eq('id', id);

  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  if ((count ?? 0) === 0) {
    throw new Error('Order not found');
  }
}

/** Drop stale localStorage staff ids so FK inserts do not fail mid-submit. */
async function resolveStaffIdForWrite(
  staffId: string | null | undefined,
): Promise<string | null> {
  if (!staffId) return null;
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_staff')
    .select('id')
    .eq('id', staffId)
    .maybeSingle();
  if (error || !data) return null;
  return staffId;
}

async function logActivity(
  orderId: string,
  action: string,
  staffId: string | null | undefined,
  detail?: Record<string, unknown>,
  itemId?: string | null,
) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('internal_order_activity').insert({
    id: nanoid(),
    order_id: orderId,
    item_id: itemId ?? null,
    staff_id: staffId ?? null,
    action,
    detail: detail ?? {},
  });
  if (error) {
    console.error('[internal-orders] activity log failed:', formatSupabaseError(error));
  }
}

export async function saveDraft(
  payload: InternalOrderDraftPayload,
  options?: { draftId?: string; staffId?: string | null },
): Promise<{ id: string }> {
  const supabase = getSupabaseAdmin();
  const id = options?.draftId ?? nanoid();
  const now = new Date().toISOString();

  const { error } = await supabase.from('internal_order_drafts').upsert({
    id,
    payload,
    created_by_staff_id: options?.staffId ?? null,
    updated_at: now,
  });

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  return { id };
}

export async function getDraft(id: string): Promise<{
  id: string;
  payload: InternalOrderDraftPayload;
  updatedAt: string;
} | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_order_drafts')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  if (!data) return null;

  return {
    id: data.id,
    payload: data.payload as InternalOrderDraftPayload,
    updatedAt: data.updated_at,
  };
}

export async function submitInternalOrder(
  payload: InternalOrderDraftPayload,
  options?: { draftId?: string; staffId?: string | null },
): Promise<InternalOrderWithItems> {
  const staffId = await resolveStaffIdForWrite(options?.staffId);
  const orderNumber = await allocateOrderNumber();
  const orderId = nanoid();
  const now = new Date().toISOString();
  const customerId = await upsertCustomerFromPayload(payload);
  const totals = computeOrderTotals(payload);

  const supabase = getSupabaseAdmin();
  const orderInsert = {
    id: orderId,
    order_number: orderNumber,
    lifecycle_status: 'confirmed',
    pipeline_status: 'confirmed',
    priority: payload.priority ?? 'normal',
    deadline_at: payload.deadlineAt ?? null,
    order_source: payload.orderSource ?? null,
    payment_method: payload.paymentMethod ?? null,
    payment_status: payload.paymentStatus ?? 'unpaid',
    delivery_method: payload.deliveryMethod,
    delivery_address: payload.deliveryAddress ?? null,
    delivery_cost_mkd: payload.deliveryCostMkd ?? null,
    discount_mkd: payload.discountMkd ?? null,
    subtotal_mkd: totals.subtotalMkd,
    total_mkd: totals.totalMkd,
    fulfillment_status: 'not_ready',
    customer_id: customerId,
    customer_name: payload.customerName.trim(),
    customer_phone: payload.customerPhone?.trim() || null,
    instagram_username: payload.instagramUsername?.trim() || null,
    internal_notes: payload.internalNotes?.trim() || null,
    manual_serial: normalizeManualSerial(payload.manualSerial),
    created_by_staff_id: staffId,
    submitted_at: now,
    created_at: now,
    updated_at: now,
  };

  const { error: orderError } = await supabase.from('internal_orders').insert(orderInsert);
  if (orderError) {
    throw new Error(formatSupabaseError(orderError));
  }

  const orderHasDesignAttachments = (payload.pendingAttachments?.length ?? 0) > 0;
  const itemRows = buildItemRows(orderId, payload.items, {
    orderHasDesignAttachments,
    freshItemIds: true,
  });
  if (itemRows.length > 0) {
    const { error: itemsError } = await supabase.from('internal_order_items').insert(itemRows);
    if (itemsError) {
      throw new Error(formatSupabaseError(itemsError));
    }
  }

  if (options?.draftId) {
    await supabase.from('internal_order_drafts').delete().eq('id', options.draftId);
  }

  if (payload.pendingAttachments?.length) {
    await linkOrderAttachments(orderId, payload.pendingAttachments, staffId);
  }

  await logActivity(orderId, 'order_submitted', staffId, {
    orderNumber,
  });

  const order = await getInternalOrder(orderId);
  if (!order) {
    throw new Error('Order missing after submit');
  }
  return order;
}

function itemRowFromInput(
  orderId: string,
  item: InternalOrderItemInput,
  index: number,
  existing: InternalOrderItemRecord | undefined,
  now: string,
  options?: { orderHasDesignAttachments?: boolean },
): Record<string, unknown> {
  const id = existing ? (item.id || existing.id) : nanoid();
  const designStatus = designStatusOnItemEdit(item, existing, options);
  const productionStatus =
    existing && existing.designStatus === designStatus
      ? existing.productionStatus
      : initialProductionStatus(designStatus);

  return {
    id,
    order_id: orderId,
    sort_index: index,
    catalog_product_id: item.catalogProductId ?? null,
    title: item.title.trim(),
    quantity: item.quantity,
    size: item.size?.trim() || null,
    color: item.color?.trim() || null,
    print_position: item.printPosition?.trim() || null,
    print_dimensions: item.printDimensions?.trim() || null,
    unit_price_mkd: item.unitPriceMkd ?? null,
    line_total_mkd: lineTotal(item),
    design_instructions: item.designInstructions?.trim() || null,
    design_not_required: Boolean(item.designNotRequired),
    design_status: designStatus,
    production_status: productionStatus,
    production_qty_done: existing?.productionQtyDone ?? 0,
    production_notes: existing?.productionNotes ?? null,
    assigned_designer_staff_id: existing?.assignedDesignerStaffId ?? null,
    item_notes: item.itemNotes?.trim() || null,
    updated_at: now,
  };
}

export async function updateInternalOrder(
  orderId: string,
  payload: InternalOrderDraftPayload,
  options?: { staffId?: string | null },
): Promise<InternalOrderWithItems> {
  const existingOrder = await getInternalOrder(orderId);
  if (!existingOrder) {
    throw new Error('Order not found');
  }

  const customerId = await upsertCustomerFromPayload(payload);
  const totals = computeOrderTotals(payload);
  const now = new Date().toISOString();
  const supabase = getSupabaseAdmin();

  const existingItemsById = new Map(existingOrder.items.map((item) => [item.id, item]));

  const orderPatch = {
    priority: payload.priority ?? 'normal',
    deadline_at: payload.deadlineAt ?? null,
    order_source: payload.orderSource ?? null,
    payment_method: payload.paymentMethod ?? null,
    payment_status: payload.paymentStatus ?? 'unpaid',
    delivery_method: payload.deliveryMethod,
    delivery_address: payload.deliveryAddress ?? null,
    delivery_cost_mkd: payload.deliveryCostMkd ?? null,
    discount_mkd: payload.discountMkd ?? null,
    subtotal_mkd: totals.subtotalMkd,
    total_mkd: totals.totalMkd,
    customer_id: customerId,
    customer_name: payload.customerName.trim(),
    customer_phone: payload.customerPhone?.trim() || null,
    instagram_username: payload.instagramUsername?.trim() || null,
    internal_notes: payload.internalNotes?.trim() || null,
    manual_serial: normalizeManualSerial(payload.manualSerial),
    updated_at: now,
  };

  const { error: orderError } = await supabase
    .from('internal_orders')
    .update(orderPatch)
    .eq('id', orderId);

  if (orderError) {
    throw new Error(formatSupabaseError(orderError));
  }

  const existingAttachments = await listOrderAttachments(orderId);
  const orderHasDesignAttachments =
    (payload.pendingAttachments?.length ?? 0) > 0 || existingAttachments.length > 0;

  const keptIds = new Set<string>();
  for (let index = 0; index < payload.items.length; index += 1) {
    const item = payload.items[index];
    const prev = item.id ? existingItemsById.get(item.id) : undefined;
    const itemId = prev ? item.id! : nanoid();
    const row = itemRowFromInput(
      orderId,
      { ...item, id: itemId },
      index,
      prev,
      now,
      { orderHasDesignAttachments },
    );
    keptIds.add(itemId);

    if (prev) {
      const { error } = await supabase.from('internal_order_items').update(row).eq('id', itemId);
      if (error) {
        throw new Error(formatSupabaseError(error));
      }
    } else {
      const { error } = await supabase.from('internal_order_items').insert({ ...row, created_at: now });
      if (error) {
        throw new Error(formatSupabaseError(error));
      }
    }
  }

  const removedIds = existingOrder.items
    .map((item) => item.id)
    .filter((id) => !keptIds.has(id));

  if (removedIds.length > 0) {
    const { error } = await supabase.from('internal_order_items').delete().in('id', removedIds);
    if (error) {
      throw new Error(formatSupabaseError(error));
    }
  }

  await logActivity(orderId, 'order_updated', options?.staffId, {
    orderNumber: existingOrder.orderNumber,
  });

  const order = await getInternalOrder(orderId);
  if (!order) {
    throw new Error('Order missing after update');
  }
  return order;
}

export async function listDesignQueueItems(): Promise<
  Array<InternalOrderItemRecord & { order: InternalOrderRecord }>
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_order_items')
    .select('*, order:internal_orders!inner(*)')
    .in('design_status', [
      'not_started',
      'in_progress',
      'waiting_info',
      'waiting_approval',
    ])
    .neq('order.lifecycle_status', 'cancelled')
    .order('sort_index');

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  return (data ?? []).map((row) => {
    const orderRaw = (row as { order: Record<string, unknown> }).order;
    const { order: _, ...itemRaw } = row as Record<string, unknown>;
    return {
      ...mapItem(itemRaw),
      order: mapOrder(orderRaw),
    };
  });
}

export async function listProductionQueueItems(): Promise<
  Array<InternalOrderItemRecord & { order: InternalOrderRecord }>
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('internal_order_items')
    .select('*, order:internal_orders!inner(*)')
    .in('design_status', ['approved', 'not_required'])
    .in('production_status', ['waiting', 'in_progress', 'partial', 'problem'])
    .neq('order.lifecycle_status', 'cancelled')
    .order('sort_index');

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  return (data ?? []).map((row) => {
    const orderRaw = (row as { order: Record<string, unknown> }).order;
    const { order: _, ...itemRaw } = row as Record<string, unknown>;
    return {
      ...mapItem(itemRaw),
      order: mapOrder(orderRaw),
    };
  });
}

export async function listPackingOrders(): Promise<InternalOrderWithItems[]> {
  const supabase = getSupabaseAdmin();
  const { data: orders, error } = await supabase
    .from('internal_orders')
    .select('*')
    .neq('lifecycle_status', 'cancelled')
    .in('fulfillment_status', ['not_ready', 'ready_to_pack', 'packing'])
    .order('deadline_at', { ascending: true, nullsFirst: false });

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  const orderRows = orders ?? [];
  if (orderRows.length === 0) {
    return [];
  }

  const orderIds = orderRows.map((row) => row.id as string);
  const { data: itemRows, error: itemsError } = await supabase
    .from('internal_order_items')
    .select('*')
    .in('order_id', orderIds)
    .order('sort_index');

  if (itemsError) {
    throw new Error(formatSupabaseError(itemsError));
  }

  const itemsByOrder = new Map<string, InternalOrderItemRecord[]>();
  for (const row of itemRows ?? []) {
    const orderId = row.order_id as string;
    const mapped = mapItem(row as Record<string, unknown>);
    const list = itemsByOrder.get(orderId) ?? [];
    list.push(mapped);
    itemsByOrder.set(orderId, list);
  }

  const result: InternalOrderWithItems[] = [];
  for (const row of orderRows) {
    const order = mapOrder(row as Record<string, unknown>);
    const items = itemsByOrder.get(order.id) ?? [];
    if (items.length === 0 || !items.every(itemProductionComplete)) {
      continue;
    }
    result.push({ ...order, items, attachments: [] });
  }
  return result;
}

export async function patchItemDesignStatus(
  itemId: string,
  designStatus: InternalOrderItemRecord['designStatus'],
  staffId?: string | null,
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { data: item, error: fetchError } = await supabase
    .from('internal_order_items')
    .select('*, order_id')
    .eq('id', itemId)
    .maybeSingle();

  if (fetchError || !item) {
    throw new Error(fetchError ? formatSupabaseError(fetchError) : 'Item not found');
  }

  const productionStatus =
    designStatus === 'approved' || designStatus === 'not_required'
      ? 'waiting'
      : item.production_status;

  const { error } = await supabase
    .from('internal_order_items')
    .update({
      design_status: designStatus,
      production_status: productionStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId);

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  await logActivity(item.order_id as string, 'design_status_changed', staffId, {
    designStatus,
    itemId,
  });

  await refreshOrderLifecycle(item.order_id as string);
}

export async function patchItemProduction(
  itemId: string,
  input: {
    productionStatus?: InternalOrderItemRecord['productionStatus'];
    productionQtyDone?: number;
    productionNotes?: string | null;
    staffId?: string | null;
  },
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { data: item, error: fetchError } = await supabase
    .from('internal_order_items')
    .select('*')
    .eq('id', itemId)
    .maybeSingle();

  if (fetchError || !item) {
    throw new Error(fetchError ? formatSupabaseError(fetchError) : 'Item not found');
  }

  const mapped = mapItem(item as Record<string, unknown>);
  if (!itemReadyForProduction(mapped)) {
    throw new Error('Design must be approved before production');
  }

  const qtyDone = input.productionQtyDone ?? item.production_qty_done;
  const quantity = item.quantity as number;
  let status = input.productionStatus ?? (item.production_status as string);

  if (qtyDone >= quantity) {
    status = 'completed';
  } else if (qtyDone > 0 && status === 'waiting') {
    status = 'partial';
  }

  const { error } = await supabase
    .from('internal_order_items')
    .update({
      production_status: status,
      production_qty_done: Math.min(qtyDone, quantity),
      production_notes: input.productionNotes ?? item.production_notes,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId);

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  await logActivity(item.order_id as string, 'production_updated', input.staffId, {
    itemId,
    productionStatus: status,
    productionQtyDone: qtyDone,
  });

  await refreshOrderLifecycle(item.order_id as string);
}

async function refreshOrderLifecycle(orderId: string) {
  const order = await getInternalOrder(orderId);
  if (!order) return;

  let fulfillment = order.fulfillmentStatus;
  const allProduced = order.items.every(itemProductionComplete);
  if (allProduced && order.items.length > 0 && fulfillment === 'not_ready') {
    fulfillment = 'ready_to_pack';
  }

  const lifecycle = deriveLifecycleStatus(order.items, order.lifecycleStatus, fulfillment);

  const supabase = getSupabaseAdmin();
  await supabase
    .from('internal_orders')
    .update({
      lifecycle_status: lifecycle,
      fulfillment_status: fulfillment,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);
}

export async function patchOrderPipelineStatus(
  orderId: string,
  pipelineStatus: InternalPipelineStatus,
  staffId?: string | null,
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const lifecycle =
    pipelineStatus === 'dispatched'
      ? 'completed'
      : pipelineStatus === 'printed'
        ? 'ready'
        : pipelineStatus === 'design_ready'
          ? 'in_progress'
          : 'confirmed';

  const fulfillment =
    pipelineStatus === 'dispatched'
      ? 'fulfillment_completed'
      : pipelineStatus === 'printed'
        ? 'ready_to_pack'
        : 'not_ready';

  const { error } = await supabase
    .from('internal_orders')
    .update({
      pipeline_status: pipelineStatus,
      lifecycle_status: lifecycle,
      fulfillment_status: fulfillment,
      completed_at: pipelineStatus === 'dispatched' ? now : null,
      updated_at: now,
    })
    .eq('id', orderId);

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  await logActivity(orderId, 'pipeline_status_changed', staffId, {
    pipelineStatus,
  });
}

export async function markOrderPacked(
  orderId: string,
  staffId?: string | null,
): Promise<void> {
  const order = await getInternalOrder(orderId);
  if (!order) throw new Error('Order not found');

  const incomplete = order.items.some((i) => !itemProductionComplete(i));
  if (incomplete) {
    throw new Error('Cannot pack: production is not complete for all items');
  }

  const fulfillment =
    order.deliveryMethod === 'pickup' ? 'ready_for_pickup' : 'packed';

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('internal_orders')
    .update({
      fulfillment_status: fulfillment,
      lifecycle_status: 'ready',
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  await logActivity(orderId, 'order_packed', staffId, { fulfillment });
}

function submittedSinceForPeriod(
  period?: InternalOrderStatsPeriod,
): string | null {
  if (!period || period === 'all') return null;
  return periodStartSkopjeIso(period);
}

async function supabaseExactCount(
  run: (client: ReturnType<typeof getSupabaseAdmin>) => PromiseLike<{
    count: number | null;
    error: unknown;
  }>,
): Promise<number> {
  const { count, error } = await run(getSupabaseAdmin());
  if (error) {
    throw new Error(formatSupabaseError(error));
  }
  return count ?? 0;
}

function itemRowProductionComplete(row: {
  production_status: string;
  production_qty_done: number;
  quantity: number;
}): boolean {
  return (
    row.production_status === 'completed' ||
    Number(row.production_qty_done) >= Number(row.quantity)
  );
}

/** Batch item check — same rules as listPackingOrders, without N+1 getInternalOrder. */
async function getPackingOverviewCounts(): Promise<{
  readyForPacking: number;
  packed: number;
}> {
  const supabase = getSupabaseAdmin();

  const [packed, candidatesRes] = await Promise.all([
    supabaseExactCount((db) =>
      db
        .from('internal_orders')
        .select('*', { count: 'exact', head: true })
        .neq('lifecycle_status', 'cancelled')
        .in('fulfillment_status', ['packed', 'ready_for_pickup', 'shipped']),
    ),
    supabase
      .from('internal_orders')
      .select('id, fulfillment_status')
      .neq('lifecycle_status', 'cancelled')
      .in('fulfillment_status', ['not_ready', 'ready_to_pack', 'packing']),
  ]);

  if (candidatesRes.error) {
    throw new Error(formatSupabaseError(candidatesRes.error));
  }

  const candidates = candidatesRes.data ?? [];
  if (candidates.length === 0) {
    return { readyForPacking: 0, packed };
  }

  const orderIds = candidates.map((row) => row.id as string);
  const { data: itemRows, error: itemsError } = await supabase
    .from('internal_order_items')
    .select('order_id, production_status, production_qty_done, quantity')
    .in('order_id', orderIds);

  if (itemsError) {
    throw new Error(formatSupabaseError(itemsError));
  }

  type ProdRow = {
    order_id: string;
    production_status: string;
    production_qty_done: number;
    quantity: number;
  };

  const itemsByOrder = new Map<string, ProdRow[]>();
  for (const row of itemRows ?? []) {
    const prod = row as ProdRow;
    const list = itemsByOrder.get(prod.order_id) ?? [];
    list.push(prod);
    itemsByOrder.set(prod.order_id, list);
  }

  let readyForPacking = 0;
  for (const order of candidates) {
    const items = itemsByOrder.get(order.id as string) ?? [];
    if (items.length === 0 || !items.every(itemRowProductionComplete)) {
      continue;
    }
    const status = order.fulfillment_status as string;
    if (status === 'not_ready' || status === 'ready_to_pack') {
      readyForPacking += 1;
    }
  }

  return { readyForPacking, packed };
}

export async function getInternalOrderPeriodStats(
  period: InternalOrderStatsPeriod,
): Promise<InternalOrderPeriodStats> {
  const supabase = getSupabaseAdmin();
  const since = submittedSinceForPeriod(period);

  let orderCountQuery = supabase
    .from('internal_orders')
    .select('*', { count: 'exact', head: true })
    .neq('lifecycle_status', 'cancelled');

  let revenueQuery = supabase
    .from('internal_orders')
    .select('total_mkd, delivery_cost_mkd')
    .neq('lifecycle_status', 'cancelled');

  let itemsQuery = supabase
    .from('internal_order_items')
    .select('quantity, order:internal_orders!inner(lifecycle_status, submitted_at)')
    .neq('order.lifecycle_status', 'cancelled');

  if (since) {
    orderCountQuery = orderCountQuery.gte('submitted_at', since);
    revenueQuery = revenueQuery.gte('submitted_at', since);
    itemsQuery = itemsQuery.gte('order.submitted_at', since);
  }

  const [orderCountRes, revenueRes, itemsRes] = await Promise.all([
    orderCountQuery,
    revenueQuery,
    itemsQuery,
  ]);

  if (orderCountRes.error) {
    throw new Error(formatSupabaseError(orderCountRes.error));
  }
  if (revenueRes.error) {
    throw new Error(formatSupabaseError(revenueRes.error));
  }
  if (itemsRes.error) {
    throw new Error(formatSupabaseError(itemsRes.error));
  }

  const revenueMkd = (revenueRes.data ?? []).reduce(
    (sum, row) =>
      sum +
      internalOrderProductRevenueMkd({
        totalMkd: row.total_mkd != null ? Number(row.total_mkd) : null,
        deliveryCostMkd:
          row.delivery_cost_mkd != null ? Number(row.delivery_cost_mkd) : null,
      }),
    0,
  );

  const productCount = (itemsRes.data ?? []).reduce(
    (sum, row) => sum + Number(row.quantity ?? 0),
    0,
  );

  return {
    period,
    orderCount: orderCountRes.count ?? 0,
    productCount,
    revenueMkd: Math.round(revenueMkd),
  };
}

function startOfTodaySkopjeIso(): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Skopje',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const [y, m, d] = fmt.format(new Date()).split('-');
  return `${y}-${m}-${d}T00:00:00+01:00`;
}

export async function getOverviewMetrics(): Promise<InternalOverviewMetrics> {
  const todayStart = startOfTodaySkopjeIso();
  const now = new Date().toISOString();

  const [
    newToday,
    completedToday,
    awaitingDesign,
    designInProgress,
    waitingApproval,
    readyForProduction,
    productionInProgress,
    overdue,
    packingCounts,
  ] = await Promise.all([
    supabaseExactCount((db) =>
      db
        .from('internal_orders')
        .select('*', { count: 'exact', head: true })
        .gte('submitted_at', todayStart),
    ),
    supabaseExactCount((db) =>
      db
        .from('internal_orders')
        .select('*', { count: 'exact', head: true })
        .eq('lifecycle_status', 'completed')
        .gte('completed_at', todayStart),
    ),
    supabaseExactCount((db) =>
      db
        .from('internal_orders')
        .select('*', { count: 'exact', head: true })
        .eq('pipeline_status', 'confirmed')
        .neq('lifecycle_status', 'cancelled'),
    ),
    supabaseExactCount((db) =>
      db
        .from('internal_order_items')
        .select('*, order:internal_orders!inner()', { count: 'exact', head: true })
        .in('design_status', ['in_progress', 'waiting_info'])
        .neq('order.lifecycle_status', 'cancelled'),
    ),
    supabaseExactCount((db) =>
      db
        .from('internal_order_items')
        .select('*', { count: 'exact', head: true })
        .eq('design_status', 'waiting_approval'),
    ),
    supabaseExactCount((db) =>
      db
        .from('internal_orders')
        .select('*', { count: 'exact', head: true })
        .eq('pipeline_status', 'design_ready')
        .neq('lifecycle_status', 'cancelled'),
    ),
    supabaseExactCount((db) =>
      db
        .from('internal_orders')
        .select('*', { count: 'exact', head: true })
        .eq('pipeline_status', 'printed')
        .neq('lifecycle_status', 'cancelled'),
    ),
    supabaseExactCount((db) =>
      db
        .from('internal_orders')
        .select('*', { count: 'exact', head: true })
        .lt('deadline_at', now)
        .neq('lifecycle_status', 'completed')
        .neq('lifecycle_status', 'cancelled'),
    ),
    getPackingOverviewCounts(),
  ]);

  return {
    newToday,
    awaitingDesign,
    designInProgress,
    waitingApproval,
    readyForProduction,
    productionInProgress,
    readyForPacking: packingCounts.readyForPacking,
    packed: packingCounts.packed,
    overdue,
    completedToday,
  };
}