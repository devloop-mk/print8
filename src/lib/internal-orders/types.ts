export type InternalLifecycleStatus =
  | 'confirmed'
  | 'in_progress'
  | 'ready'
  | 'completed'
  | 'cancelled';

/** Main employee-facing order progress (4 steps). */
export type InternalPipelineStatus =
  | 'confirmed'
  | 'design_ready'
  | 'printed'
  | 'dispatched';

export type InternalPriority = 'normal' | 'urgent';

export type InternalOrderSource =
  | 'instagram'
  | 'facebook'
  | 'phone'
  | 'whatsapp'
  | 'walk_in'
  | 'other';

export type InternalPaymentMethod = 'cash' | 'card' | 'bank' | 'other';

export type InternalPaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';

export type InternalDeliveryMethod = 'pickup' | 'cargo';

export type InternalFulfillmentStatus =
  | 'not_ready'
  | 'ready_to_pack'
  | 'packing'
  | 'packed'
  | 'ready_for_pickup'
  | 'shipped'
  | 'fulfillment_completed';

export type InternalDesignStatus =
  | 'not_started'
  | 'in_progress'
  | 'waiting_info'
  | 'waiting_approval'
  | 'approved'
  | 'not_required';

export type InternalProductionStatus =
  | 'waiting'
  | 'in_progress'
  | 'partial'
  | 'completed'
  | 'problem';

export type InternalAttachmentKind =
  | 'customer_reference'
  | 'design_source'
  | 'finished_artwork'
  | 'other';

export type InternalStaffRole =
  | 'administrator'
  | 'order_manager'
  | 'designer'
  | 'production'
  | 'packing';

export type InternalDeliveryAddress = {
  city?: string;
  address?: string;
  notes?: string;
};

export type InternalOrderItemInput = {
  id: string;
  catalogProductId?: string | null;
  title: string;
  quantity: number;
  size?: string | null;
  color?: string | null;
  printPosition?: string | null;
  printDimensions?: string | null;
  unitPriceMkd?: number | null;
  designInstructions?: string | null;
  designNotRequired?: boolean;
  itemNotes?: string | null;
};

export type InternalOrderDraftPayload = {
  customerId?: string | null;
  customerName: string;
  customerPhone?: string | null;
  /** When true, order can be saved without a phone number. */
  phoneNotRequired?: boolean;
  instagramUsername?: string | null;
  orderSource?: InternalOrderSource | null;
  deliveryMethod: InternalDeliveryMethod;
  deliveryAddress?: InternalDeliveryAddress | null;
  deliveryCostMkd?: number | null;
  discountMkd?: number | null;
  priority?: InternalPriority;
  deadlineAt?: string | null;
  paymentMethod?: InternalPaymentMethod | null;
  paymentStatus?: InternalPaymentStatus;
  internalNotes?: string | null;
  manualSerial?: string | null;
  items: InternalOrderItemInput[];
  /** Uploaded file IDs to link after order is created. */
  pendingAttachments?: Array<{
    uploadedFileId: string;
    kind?: InternalAttachmentKind;
    itemId?: string | null;
    label?: string | null;
  }>;
};

export type InternalOrderItemRecord = InternalOrderItemInput & {
  sortIndex: number;
  lineTotalMkd: number | null;
  designStatus: InternalDesignStatus;
  productionStatus: InternalProductionStatus;
  productionQtyDone: number;
  productionNotes: string | null;
  assignedDesignerStaffId: string | null;
};

/** One line on the internal orders list (product + customization text). */
export type InternalOrderListLine = {
  title: string;
  quantity: number;
  designBrief: string | null;
};

export type InternalOrderListEntry = InternalOrderRecord & {
  lines: InternalOrderListLine[];
};

export type InternalOrderRecord = {
  id: string;
  orderNumber: string;
  /** Staff-assigned sequence / ledger number (optional). */
  manualSerial: string | null;
  pipelineStatus: InternalPipelineStatus;
  lifecycleStatus: InternalLifecycleStatus;
  priority: InternalPriority;
  deadlineAt: string | null;
  orderSource: InternalOrderSource | null;
  paymentMethod: InternalPaymentMethod | null;
  paymentStatus: InternalPaymentStatus;
  deliveryMethod: InternalDeliveryMethod;
  deliveryAddress: InternalDeliveryAddress | null;
  deliveryCostMkd: number | null;
  discountMkd: number | null;
  subtotalMkd: number | null;
  totalMkd: number | null;
  fulfillmentStatus: InternalFulfillmentStatus;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  instagramUsername: string | null;
  internalNotes: string | null;
  cargoCompany: string | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  pickedUpAt: string | null;
  createdByStaffId: string | null;
  submittedAt: string;
  cancelledAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InternalOrderAttachmentView = {
  id: string;
  kind: InternalAttachmentKind;
  uploadedFileId: string;
  label: string | null;
  originalName: string | null;
  mimeType: string | null;
  itemId: string | null;
  createdAt: string;
};

export type InternalOrderWithItems = InternalOrderRecord & {
  items: InternalOrderItemRecord[];
  attachments: InternalOrderAttachmentView[];
};

export type InternalCustomerRecord = {
  id: string;
  fullName: string;
  phone: string | null;
  instagramUsername: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InternalStaffRecord = {
  id: string;
  displayName: string;
  roles: InternalStaffRole[];
  active: boolean;
};

export type InternalActivityRecord = {
  id: string;
  orderId: string;
  itemId: string | null;
  staffId: string | null;
  action: string;
  detail: Record<string, unknown>;
  createdAt: string;
};

export type InternalOverviewMetrics = {
  newToday: number;
  awaitingDesign: number;
  designInProgress: number;
  waitingApproval: number;
  readyForProduction: number;
  productionInProgress: number;
  readyForPacking: number;
  packed: number;
  overdue: number;
  completedToday: number;
};