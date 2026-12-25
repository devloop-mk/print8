'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { nanoid } from 'nanoid';
import { Button } from '@/components/ui/Button';
import {
  applyOrderLevelDesignInstructions,
  sharedDesignTextFromItems,
} from '@/lib/internal-orders/design-instructions';
import { computeOrderTotals, lineTotal } from '@/lib/internal-orders/money';
import type { InternalOrderDraftPayload, InternalOrderItemInput } from '@/lib/internal-orders/types';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import {
  formatApiValidationError,
  internalOrderDraftSchema,
  internalOrderSubmitSchema,
  zodFieldsToRecord,
} from '@/lib/internal-orders/schemas';
import { internalStaffHeaders } from '@/components/internal-orders/InternalStaffBar';
import {
  fieldErrorClass,
  InternalOrderFieldError,
  InternalOrderFormAlert,
} from '@/components/internal-orders/InternalOrderFieldError';
import { formatPrice } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { InternalOrderDesignUpload } from '@/components/internal-orders/InternalOrderDesignUpload';
import { InternalOrderCustomerPhoneLookup } from '@/components/internal-orders/InternalOrderCustomerPhoneLookup';
import type { InternalCustomerRecord } from '@/lib/internal-orders/types';
import type {
  InternalAttachmentKind,
  InternalOrderAttachmentView,
} from '@/lib/internal-orders/types';

function emptyItem(): InternalOrderItemInput {
  return {
    id: nanoid(),
    title: '',
    quantity: 1,
    designNotRequired: false,
  };
}

const defaultPayload: InternalOrderDraftPayload = {
  customerName: '',
  customerPhone: '',
  instagramUsername: '',
  orderSource: 'instagram',
  deliveryMethod: 'pickup',
  priority: 'normal',
  paymentStatus: 'unpaid',
  manualSerial: null,
  phoneNotRequired: false,
  items: [emptyItem()],
};

function scrollToFirstField(fields: Record<string, string>) {
  const firstKey = Object.keys(fields)[0];
  if (!firstKey) return;
  const el = document.getElementById(`field-${firstKey.replace(/\./g, '-')}`);
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.focus();
  }
}

export function InternalOrderCreateForm({
  initialDraftId,
  initialPayload,
  editOrderId,
  editOrderNumber,
  initialAttachments = [],
}: {
  initialDraftId?: string;
  initialPayload?: InternalOrderDraftPayload;
  /** When set, form updates an existing order instead of creating one. */
  editOrderId?: string;
  editOrderNumber?: string;
  initialAttachments?: InternalOrderAttachmentView[];
}) {
  const isEdit = Boolean(editOrderId);
  const router = useRouter();
  const formTopRef = useRef<HTMLDivElement>(null);
  const [payload, setPayload] = useState<InternalOrderDraftPayload>(
    initialPayload ?? defaultPayload,
  );
  const [draftId, setDraftId] = useState(initialDraftId);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formSummary, setFormSummary] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<'draft' | 'submit' | 'update' | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<
    Array<{ uploadedFileId: string; originalName: string; kind: InternalAttachmentKind }>
  >([]);
  const [orderDesignText, setOrderDesignText] = useState(() =>
    sharedDesignTextFromItems(initialPayload?.items ?? defaultPayload.items),
  );

  const totals = useMemo(() => computeOrderTotals(payload), [payload]);

  function payloadForSubmit(base: InternalOrderDraftPayload): InternalOrderDraftPayload {
    const withDesign = applyOrderLevelDesignInstructions(base, orderDesignText);
    return {
      ...withDesign,
      pendingAttachments: pendingAttachments.map((p) => ({
        uploadedFileId: p.uploadedFileId,
        kind: p.kind,
        label: p.originalName,
      })),
    };
  }

  function clearFieldError(...keys: string[]) {
    setFieldErrors((prev) => {
      const next = { ...prev };
      for (const key of keys) {
        delete next[key];
      }
      return next;
    });
  }

  function err(key: string) {
    return fieldErrors[key];
  }

  function updateItem(index: number, patch: Partial<InternalOrderItemInput>) {
    clearFieldError(`items.${index}.title`, `items.${index}.unitPriceMkd`, 'items');
    setSuccessMessage(null);
    setPayload((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], ...patch };
      return { ...prev, items };
    });
  }

  function addItem() {
    setPayload((prev) => ({ ...prev, items: [...prev.items, emptyItem()] }));
  }

  function removeItem(index: number) {
    setPayload((prev) => ({
      ...prev,
      items: prev.items.length <= 1 ? prev.items : prev.items.filter((_, i) => i !== index),
    }));
    clearFieldError('items');
  }

  async function saveDraft() {
    setFormSummary(null);
    setSuccessMessage(null);
    const draftCheck = internalOrderDraftSchema.safeParse(payload);
    if (!draftCheck.success) {
      const fields = zodFieldsToRecord(draftCheck.error);
      setFieldErrors(fields);
      setFormSummary('Нацртот не може да се зачува — проверете ги ставките.');
      scrollToFirstField(fields);
      return;
    }

    setLoading('draft');
    const res = await fetch('/api/admin/internal-orders/drafts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...internalStaffHeaders() },
      body: JSON.stringify({ payload, draftId }),
    });
    const data = await res.json();
    setLoading(null);
    if (!res.ok) {
      const { summary, fields } = formatApiValidationError(data);
      setFieldErrors(fields);
      setFormSummary(summary);
      scrollToFirstField(fields);
      return;
    }
    setFieldErrors({});
    setDraftId(data.id);
    setSuccessMessage('Нацртот е зачуван. Можете да продолжите подоцна.');
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function submitOrder() {
    setFormSummary(null);
    setSuccessMessage(null);

    const payloadWithFiles = payloadForSubmit(payload);

    const check = internalOrderSubmitSchema.safeParse(payloadWithFiles);
    if (!check.success) {
      const fields = zodFieldsToRecord(check.error);
      setFieldErrors(fields);
      setFormSummary('Поправете ги означените полиња пред да ја потврдите нарачката.');
      scrollToFirstField(fields);
      return;
    }

    setLoading('submit');
    const res = await fetch('/api/admin/internal-orders/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...internalStaffHeaders() },
      body: JSON.stringify({ payload: check.data, draftId }),
    });
    const data = await res.json();
    setLoading(null);
    if (!res.ok) {
      const { summary, fields } = formatApiValidationError(data);
      setFieldErrors(fields);
      setFormSummary(summary);
      scrollToFirstField(fields);
      return;
    }
    router.push(`/admin/internal-orders/orders/${data.order.id}`);
    router.refresh();
  }

  async function updateOrder() {
    if (!editOrderId) return;
    setFormSummary(null);
    setSuccessMessage(null);

    const check = internalOrderSubmitSchema.safeParse(
      applyOrderLevelDesignInstructions(payload, orderDesignText),
    );
    if (!check.success) {
      const fields = zodFieldsToRecord(check.error);
      setFieldErrors(fields);
      setFormSummary('Поправете ги означените полиња пред да зачувате.');
      scrollToFirstField(fields);
      return;
    }

    setLoading('update');
    const res = await fetch(`/api/admin/internal-orders/orders/${editOrderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...internalStaffHeaders() },
      body: JSON.stringify({ payload: check.data }),
    });
    const data = await res.json();
    setLoading(null);
    if (!res.ok) {
      const { summary, fields } = formatApiValidationError(data);
      setFieldErrors(fields);
      setFormSummary(summary);
      scrollToFirstField(fields);
      return;
    }
    router.push(`/admin/internal-orders/orders/${editOrderId}`);
    router.refresh();
  }

  const inputBase =
    'mt-1 w-full rounded-md border border-ink-300 px-3 py-2 outline-none focus:ring-2 focus:ring-brand-500';

  return (
    <div ref={formTopRef} className="space-y-4">
      <InternalOrderFormAlert summary={formSummary ?? ''} fields={fieldErrors} />
      {successMessage ? (
        <div
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900"
          role="status"
        >
          {successMessage}
        </div>
      ) : null}

      <div className="space-y-8">
        <section className="space-y-4 rounded-xl border border-ink-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-ink-900">Клиент</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldLabel
              htmlFor="field-customerName"
              label="Име и презиме *"
              error={err('customerName')}
            >
              <input
                id="field-customerName"
                className={cn(inputBase, fieldErrorClass(Boolean(err('customerName'))))}
                value={payload.customerName}
                aria-invalid={Boolean(err('customerName'))}
                aria-describedby={err('customerName') ? 'err-customerName' : undefined}
                onChange={(e) => {
                  clearFieldError('customerName');
                  setPayload({ ...payload, customerName: e.target.value });
                }}
              />
            </FieldLabel>
            <div>
              <FieldLabel
                htmlFor="field-customerPhone"
                label={payload.phoneNotRequired ? 'Телефон' : 'Телефон *'}
                error={err('customerPhone')}
              >
                <input
                  id="field-customerPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="07X XXX XXX"
                  disabled={Boolean(payload.phoneNotRequired)}
                  className={cn(
                    inputBase,
                    fieldErrorClass(Boolean(err('customerPhone'))),
                    payload.phoneNotRequired && 'opacity-60',
                  )}
                  value={payload.customerPhone ?? ''}
                  aria-invalid={Boolean(err('customerPhone'))}
                  aria-describedby={err('customerPhone') ? 'err-customerPhone' : undefined}
                  onChange={(e) => {
                    clearFieldError('customerPhone');
                    const nextPhone = e.target.value;
                    setPayload((prev) => ({
                      ...prev,
                      customerPhone: nextPhone,
                      ...(prev.customerId ? { customerId: null } : {}),
                    }));
                  }}
                />
              </FieldLabel>
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-sm text-ink-700">
                <input
                  type="checkbox"
                  className="mt-1 rounded border-ink-300"
                  checked={Boolean(payload.phoneNotRequired)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    clearFieldError('customerPhone');
                    setPayload((prev) => ({
                      ...prev,
                      phoneNotRequired: checked,
                      ...(checked
                        ? { customerPhone: null, customerId: null }
                        : {}),
                    }));
                  }}
                />
                <span>Без телефон (нарачката може да се зачува без број)</span>
              </label>
            </div>
            {!payload.phoneNotRequired ? (
              <div className="sm:col-span-2">
                <InternalOrderCustomerPhoneLookup
                  phone={payload.customerPhone ?? ''}
                  linkedCustomerId={payload.customerId}
                  onUseCustomer={(customer: InternalCustomerRecord) => {
                    setPayload((prev) => ({
                      ...prev,
                      customerId: customer.id,
                      customerName: customer.fullName,
                      customerPhone: customer.phone ?? prev.customerPhone,
                      instagramUsername:
                        customer.instagramUsername ?? prev.instagramUsername,
                      phoneNotRequired: false,
                    }));
                    clearFieldError('customerName', 'customerPhone');
                  }}
                  onClearLink={() => setPayload((prev) => ({ ...prev, customerId: null }))}
                />
              </div>
            ) : null}
            <label className="block text-sm">
              <span className="text-ink-600">Instagram</span>
              <input
                className={inputBase}
                placeholder="@"
                value={payload.instagramUsername ?? ''}
                onChange={(e) =>
                  setPayload({ ...payload, instagramUsername: e.target.value })
                }
              />
            </label>
            <label className="block text-sm">
              <span className="text-ink-600">Извор</span>
              <select
                className={inputBase}
                value={payload.orderSource ?? 'instagram'}
                onChange={(e) =>
                  setPayload({
                    ...payload,
                    orderSource: e.target.value as InternalOrderDraftPayload['orderSource'],
                  })
                }
              >
                {Object.entries(internalOrderLabels.orderSource).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-ink-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-ink-900">Испорака и плаќање</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldLabel
              htmlFor="field-manualSerial"
              label="Реден број (опционално)"
              error={err('manualSerial')}
            >
              <input
                id="field-manualSerial"
                type="text"
                maxLength={32}
                placeholder="на пр. 15"
                className={cn(inputBase, fieldErrorClass(Boolean(err('manualSerial'))))}
                value={payload.manualSerial ?? ''}
                onChange={(e) => {
                  clearFieldError('manualSerial');
                  const v = e.target.value;
                  setPayload({ ...payload, manualSerial: v.trim() ? v : null });
                }}
              />
            </FieldLabel>
            <label className="block text-sm">
              <span className="text-ink-600">Начин</span>
              <select
                className={inputBase}
                value={payload.deliveryMethod}
                onChange={(e) => {
                  clearFieldError('deliveryAddress.address', 'deliveryAddress.city');
                  setPayload({
                    ...payload,
                    deliveryMethod: e.target.value as 'pickup' | 'cargo',
                  });
                }}
              >
                {Object.entries(internalOrderLabels.deliveryMethod).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-ink-600">Приоритет</span>
              <select
                className={inputBase}
                value={payload.priority ?? 'normal'}
                onChange={(e) =>
                  setPayload({
                    ...payload,
                    priority: e.target.value as 'normal' | 'urgent',
                  })
                }
              >
                {Object.entries(internalOrderLabels.priority).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-ink-600">Рок</span>
              <input
                type="datetime-local"
                className={inputBase}
                value={payload.deadlineAt?.slice(0, 16) ?? ''}
                onChange={(e) =>
                  setPayload({
                    ...payload,
                    deadlineAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                  })
                }
              />
            </label>
            <label className="block text-sm">
              <span className="text-ink-600">Плаќање</span>
              <select
                className={inputBase}
                value={payload.paymentStatus ?? 'unpaid'}
                onChange={(e) =>
                  setPayload({
                    ...payload,
                    paymentStatus: e.target.value as InternalOrderDraftPayload['paymentStatus'],
                  })
                }
              >
                {Object.entries(internalOrderLabels.paymentStatus).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {payload.deliveryMethod === 'cargo' && (
              <>
                <FieldLabel
                  htmlFor="field-deliveryAddress-address"
                  label="Адреса *"
                  className="sm:col-span-2"
                  error={err('deliveryAddress.address')}
                >
                  <input
                    id="field-deliveryAddress-address"
                    className={cn(
                      inputBase,
                      fieldErrorClass(Boolean(err('deliveryAddress.address'))),
                    )}
                    value={payload.deliveryAddress?.address ?? ''}
                    aria-invalid={Boolean(err('deliveryAddress.address'))}
                    onChange={(e) => {
                      clearFieldError('deliveryAddress.address');
                      setPayload({
                        ...payload,
                        deliveryAddress: {
                          ...payload.deliveryAddress,
                          address: e.target.value,
                        },
                      });
                    }}
                  />
                </FieldLabel>
                <FieldLabel
                  htmlFor="field-deliveryAddress-city"
                  label="Град *"
                  error={err('deliveryAddress.city')}
                >
                  <input
                    id="field-deliveryAddress-city"
                    className={cn(
                      inputBase,
                      fieldErrorClass(Boolean(err('deliveryAddress.city'))),
                    )}
                    value={payload.deliveryAddress?.city ?? ''}
                    aria-invalid={Boolean(err('deliveryAddress.city'))}
                    onChange={(e) => {
                      clearFieldError('deliveryAddress.city');
                      setPayload({
                        ...payload,
                        deliveryAddress: {
                          ...payload.deliveryAddress,
                          city: e.target.value,
                        },
                      });
                    }}
                  />
                </FieldLabel>
                <label className="block text-sm">
                  <span className="text-ink-600">Карго (MKD)</span>
                  <input
                    type="number"
                    min={0}
                    className={inputBase}
                    value={payload.deliveryCostMkd ?? ''}
                    onChange={(e) =>
                      setPayload({
                        ...payload,
                        deliveryCostMkd: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </label>
              </>
            )}
          </div>
        </section>

        <section
          className={cn(
            'space-y-4 rounded-xl border bg-white p-4 sm:p-6',
            err('items') ? 'border-red-300' : 'border-ink-200',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-ink-900">Производи</h2>
            <Button type="button" variant="outline" size="sm" onClick={addItem}>
              + Ставка
            </Button>
          </div>
          <InternalOrderFieldError message={err('items')} />

          {payload.items.map((item, index) => (
            <div
              key={item.id}
              className={cn(
                'space-y-3 rounded-lg border p-3',
                err(`items.${index}.title`) || err(`items.${index}.unitPriceMkd`)
                  ? 'border-red-200 bg-red-50/30'
                  : 'border-ink-100 bg-ink-50/50',
              )}
            >
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <FieldLabel
                  htmlFor={`field-items-${index}-title`}
                  label="Назив *"
                  className="sm:col-span-2 lg:col-span-4"
                  error={err(`items.${index}.title`)}
                >
                  <input
                    id={`field-items-${index}-title`}
                    className={cn(
                      inputBase,
                      fieldErrorClass(Boolean(err(`items.${index}.title`))),
                    )}
                    value={item.title}
                    aria-invalid={Boolean(err(`items.${index}.title`))}
                    onChange={(e) => updateItem(index, { title: e.target.value })}
                  />
                </FieldLabel>
                <label className="block text-sm">
                  <span className="text-ink-600">Кол.</span>
                  <input
                    type="number"
                    min={1}
                    className={inputBase}
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, {
                        quantity: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-ink-600">Големина</span>
                  <input
                    className={inputBase}
                    value={item.size ?? ''}
                    onChange={(e) => updateItem(index, { size: e.target.value })}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-ink-600">Боја</span>
                  <input
                    className={inputBase}
                    value={item.color ?? ''}
                    onChange={(e) => updateItem(index, { color: e.target.value })}
                  />
                </label>
                <FieldLabel
                  htmlFor={`field-items-${index}-unitPriceMkd`}
                  label="Цена (MKD) *"
                  error={err(`items.${index}.unitPriceMkd`)}
                >
                  <input
                    id={`field-items-${index}-unitPriceMkd`}
                    type="number"
                    min={0}
                    step={1}
                    className={cn(
                      inputBase,
                      fieldErrorClass(Boolean(err(`items.${index}.unitPriceMkd`))),
                    )}
                    value={item.unitPriceMkd ?? ''}
                    aria-invalid={Boolean(err(`items.${index}.unitPriceMkd`))}
                    onChange={(e) =>
                      updateItem(index, {
                        unitPriceMkd: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </FieldLabel>
                <p className="text-sm text-ink-500 sm:col-span-2 sm:self-end">
                  Ред: {formatPrice(lineTotal(item), 'mk')}
                </p>
              </div>
              <label className="block text-sm">
                <span className="text-ink-600">
                  Дизајн инструкции (само за оваа ставка, опционално)
                </span>
                <textarea
                  className={inputBase}
                  rows={2}
                  placeholder="Оставете празно ако го пополнивте текстот под „Дизајн · текст“ подолу"
                  value={item.designInstructions ?? ''}
                  onChange={(e) => updateItem(index, { designInstructions: e.target.value })}
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-700">
                <input
                  type="checkbox"
                  checked={Boolean(item.designNotRequired)}
                  onChange={(e) => updateItem(index, { designNotRequired: e.target.checked })}
                />
                Не бара дизајн подготовка
              </label>
              {payload.items.length > 1 && (
                <Button type="button" variant="ghost" size="sm" onClick={() => removeItem(index)}>
                  Отстрани ставка
                </Button>
              )}
            </div>
          ))}
        </section>

        <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-ink-900">Дизајн · текст и слики</h2>
          <label className="mt-3 block text-sm">
            <span className="font-medium text-ink-800">Текст за дизајн</span>
            <span className="mt-0.5 block text-ink-600">
              Опишете што треба да содржи дизајнот (за сите ставки, освен ако погоре имате
              посебен текст по ставка).
            </span>
            <textarea
              className={cn(inputBase, 'mt-2')}
              rows={4}
              value={orderDesignText}
              onChange={(e) => {
                setOrderDesignText(e.target.value);
                setSuccessMessage(null);
              }}
            />
          </label>
          <p className="mt-4 text-sm text-ink-600">
            Слики / PDF (референца од клиент) — не внесуваат текст, само фајл.
          </p>
          <div className="mt-4">
            {isEdit && editOrderId ? (
              <InternalOrderDesignUpload
                orderId={editOrderId}
                initialAttachments={initialAttachments}
              />
            ) : (
              <InternalOrderDesignUpload
                pendingFiles={pendingAttachments}
                onPendingChange={setPendingAttachments}
              />
            )}
          </div>
        </section>

        <section className="rounded-xl border border-ink-200 bg-white p-4 sm:p-6">
          <label className="block text-sm">
            <span className="text-ink-600">Внатрешни белешки</span>
            <textarea
              className={cn(inputBase, 'mt-1')}
              rows={2}
              value={payload.internalNotes ?? ''}
              onChange={(e) =>
                setPayload({ ...payload, internalNotes: e.target.value || null })
              }
            />
          </label>
        </section>

        <section className="rounded-xl border border-ink-200 bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <label className="block text-sm">
                <span className="text-ink-600">Попуст (MKD)</span>
                <input
                  type="number"
                  min={0}
                  className="mt-1 w-32 rounded-md border border-ink-300 px-3 py-2"
                  value={payload.discountMkd ?? ''}
                  onChange={(e) =>
                    setPayload({
                      ...payload,
                      discountMkd: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </label>
              <p className="mt-3 text-lg font-semibold text-ink-900">
                Вкупно: {formatPrice(totals.totalMkd, 'mk')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isEdit ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push(`/admin/internal-orders/orders/${editOrderId}`)}
                  >
                    Откажи
                  </Button>
                  <Button
                    type="button"
                    loading={loading === 'update'}
                    onClick={() => void updateOrder()}
                  >
                    Зачувај промени
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    loading={loading === 'draft'}
                    onClick={() => void saveDraft()}
                  >
                    Зачувај нацрт
                  </Button>
                  <Button
                    type="button"
                    loading={loading === 'submit'}
                    onClick={() => void submitOrder()}
                  >
                    Потврди нарачка
                  </Button>
                </>
              )}
            </div>
          </div>
          {isEdit && editOrderNumber ? (
            <p className="mt-2 text-xs text-ink-500">
              Уредување на нарачка {editOrderNumber} — бројот и статусот не се менуваат тука.
            </p>
          ) : null}
          {!isEdit && draftId ? (
            <p className="mt-2 text-xs text-ink-500">Нацрт ID: {draftId}</p>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function FieldLabel({
  htmlFor,
  label,
  error,
  className,
  children,
}: {
  htmlFor: string;
  label: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  const errId = error ? `err-${htmlFor.replace(/^field-/, '')}` : undefined;
  return (
    <label className={cn('block text-sm', className)}>
      <span className={cn('text-ink-600', error && 'text-red-700')}>{label}</span>
      {children}
      <InternalOrderFieldError message={error} id={errId} />
    </label>
  );
}