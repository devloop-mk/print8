import type {
  InternalOrderDraftPayload,
  InternalOrderWithItems,
} from './types';

export function internalOrderToDraftPayload(
  order: InternalOrderWithItems,
): InternalOrderDraftPayload {
  return {
    customerId: order.customerId,
    customerName: order.customerName,
    customerPhone: order.customerPhone ?? '',
    phoneNotRequired: !order.customerPhone?.trim(),
    instagramUsername: order.instagramUsername ?? '',
    orderSource: order.orderSource,
    deliveryMethod: order.deliveryMethod,
    deliveryAddress: order.deliveryAddress,
    deliveryCostMkd: order.deliveryCostMkd,
    discountMkd: order.discountMkd,
    priority: order.priority,
    deadlineAt: order.deadlineAt,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    internalNotes: order.internalNotes,
    manualSerial: order.manualSerial,
    items: order.items.map((item) => ({
      id: item.id,
      catalogProductId: item.catalogProductId,
      title: item.title,
      quantity: item.quantity,
      size: item.size,
      color: item.color,
      printPosition: item.printPosition,
      printDimensions: item.printDimensions,
      unitPriceMkd: item.unitPriceMkd,
      designInstructions: item.designInstructions,
      designNotRequired: item.designNotRequired,
      itemNotes: item.itemNotes,
    })),
  };
}