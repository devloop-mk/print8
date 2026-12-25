import Link from 'next/link';
import type { ReactNode } from 'react';
import type { InternalOrderWithItems } from '@/lib/internal-orders/types';
import { internalOrderLabels } from '@/lib/internal-orders/labels';
import { formatAdminDate } from '@/lib/admin/strings';
import { formatPrice } from '@/lib/utils';
import { InternalOrderDesignUpload } from '@/components/internal-orders/InternalOrderDesignUpload';
import { itemDesignBrief } from '@/lib/internal-orders/design-instructions';

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  if (value == null || value === '' || value === '—') {
    return null;
  }
  return (
    <DetailField label={label}>
      <dd className="text-ink-900">{value}</dd>
    </DetailField>
  );
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr] sm:gap-3">
      <dt className="text-sm font-medium text-ink-500">{label}</dt>
      {children}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-ink-200 bg-white p-4 sm:p-5">
      <h2 className="text-base font-semibold text-ink-900">{title}</h2>
      <dl className="mt-4 space-y-3">{children}</dl>
    </section>
  );
}

export function InternalOrderFullDetails({ order }: { order: InternalOrderWithItems }) {
  const addr = order.deliveryAddress;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section title="Клиент">
        <DetailRow label="Име" value={order.customerName} />
        <DetailRow label="Телефон" value={order.customerPhone} />
        <DetailRow label="Instagram" value={order.instagramUsername} />
        {order.customerId ? (
          <DetailField label="Евиденција">
            <dd>
              <Link
                href={`/admin/internal-orders/customers/${order.customerId}`}
                className="font-medium text-brand-800 hover:underline"
              >
                Сите нарачки на клиентот
              </Link>
            </dd>
          </DetailField>
        ) : null}
      </Section>

      <Section title="Нарачка">
        <DetailRow label="Број" value={order.orderNumber} />
        <DetailRow label="Реден број" value={order.manualSerial} />
        <DetailRow
          label="Статус"
          value={internalOrderLabels.pipeline[order.pipelineStatus]}
        />
        <DetailRow label="Приоритет" value={internalOrderLabels.priority[order.priority]} />
        <DetailRow
          label="Извор"
          value={
            order.orderSource
              ? internalOrderLabels.orderSource[order.orderSource]
              : null
          }
        />
        <DetailRow label="Поднесена" value={formatAdminDate(order.submittedAt, 'long')} />
        <DetailRow
          label="Рок"
          value={order.deadlineAt ? formatAdminDate(order.deadlineAt, 'long') : null}
        />
        <DetailRow label="Внатрешни белешки" value={order.internalNotes} />
      </Section>

      <Section title="Испорака">
        <DetailRow
          label="Начин"
          value={internalOrderLabels.deliveryMethod[order.deliveryMethod]}
        />
        <DetailRow label="Град" value={addr?.city} />
        <DetailRow label="Адреса" value={addr?.address} />
        <DetailRow label="Белешка за адреса" value={addr?.notes} />
        <DetailRow
          label="Карго трошок"
          value={
            order.deliveryCostMkd != null ? formatPrice(order.deliveryCostMkd, 'mk') : null
          }
        />
        <DetailRow label="Карго фирма" value={order.cargoCompany} />
        <DetailRow label="Тракинг" value={order.trackingNumber} />
        <DetailRow
          label="Испратена"
          value={order.shippedAt ? formatAdminDate(order.shippedAt, 'long') : null}
        />
        <DetailRow
          label="Подигната"
          value={order.pickedUpAt ? formatAdminDate(order.pickedUpAt, 'long') : null}
        />
      </Section>

      <Section title="Плаќање и износи">
        <DetailRow
          label="Плаќање"
          value={
            order.paymentMethod
              ? { cash: 'Готовина', card: 'Картичка', bank: 'Трансакција', other: 'Друго' }[
                  order.paymentMethod
                ]
              : null
          }
        />
        <DetailRow
          label="Статус плаќање"
          value={internalOrderLabels.paymentStatus[order.paymentStatus]}
        />
        <DetailRow
          label="Меѓузбир"
          value={order.subtotalMkd != null ? formatPrice(order.subtotalMkd, 'mk') : null}
        />
        <DetailRow
          label="Попуст"
          value={order.discountMkd != null ? formatPrice(order.discountMkd, 'mk') : null}
        />
        <DetailRow
          label="Вкупно"
          value={order.totalMkd != null ? formatPrice(order.totalMkd, 'mk') : null}
        />
      </Section>

      <section className="rounded-xl border border-amber-200 bg-amber-50/25 p-4 sm:p-5 lg:col-span-2">
        <h2 className="text-base font-semibold text-ink-900">Дизајн · текст инструкции</h2>
        <p className="mt-1 text-sm text-ink-600">
          Текст од формата при креирање (по ставка). Ако нема текст, проверете{' '}
          <span className="font-medium">Уреди нарачка</span> и полето „Текст за дизајн“.
        </p>
        <ul className="mt-4 space-y-3">
          {order.items.map((item) => {
            const brief = itemDesignBrief(item);
            return (
              <li
                key={item.id}
                className="rounded-lg border border-amber-200/80 bg-white px-4 py-3"
              >
                <p className="font-medium text-ink-900">{item.title}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink-800">
                  {brief ?? (
                    <span className="text-ink-400">Нема внесено — уредете ја нарачката.</span>
                  )}
                </p>
                {!item.designNotRequired && (
                  <p className="mt-2 text-xs text-ink-500">
                    Статус дизајн: {internalOrderLabels.designStatus[item.designStatus]}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {order.internalNotes?.trim() ? (
          <div className="mt-4 rounded-lg border border-ink-200 bg-white px-4 py-3">
            <p className="text-sm font-medium text-ink-600">Внатрешни белешки (нарачка)</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ink-800">
              {order.internalNotes.trim()}
            </p>
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-ink-200 bg-white p-4 sm:p-5 lg:col-span-2">
        <h2 className="text-base font-semibold text-ink-900">Производи</h2>
        <h3 className="sr-only">Ставки</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-ink-200 text-ink-600">
              <tr>
                <th className="px-2 py-2 font-medium">Производ</th>
                <th className="px-2 py-2 font-medium">Кол.</th>
                <th className="px-2 py-2 font-medium">Гол.</th>
                <th className="px-2 py-2 font-medium">Боја</th>
                <th className="px-2 py-2 font-medium">Цена</th>
                <th className="px-2 py-2 font-medium">Ред</th>
                <th className="px-2 py-2 font-medium">Дизајн инстр.</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id} className="border-b border-ink-100 align-top">
                  <td className="px-2 py-2 font-medium text-ink-900">{item.title}</td>
                  <td className="px-2 py-2">{item.quantity}</td>
                  <td className="px-2 py-2">{item.size ?? '—'}</td>
                  <td className="px-2 py-2">{item.color ?? '—'}</td>
                  <td className="px-2 py-2 whitespace-nowrap">
                    {item.unitPriceMkd != null ? formatPrice(item.unitPriceMkd, 'mk') : '—'}
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap">
                    {item.lineTotalMkd != null ? formatPrice(item.lineTotalMkd, 'mk') : '—'}
                  </td>
                  <td className="max-w-[14rem] px-2 py-2 text-ink-600 whitespace-pre-wrap">
                    {itemDesignBrief(item) ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-amber-200 bg-amber-50/30 p-4 sm:p-5 lg:col-span-2">
        <h2 className="text-base font-semibold text-ink-900">Дизајн · слики и прилози</h2>
        <p className="mt-1 text-sm text-ink-600">
          Само слики или PDF — текст ставете го погоре („Дизајн · текст инструкции“ или при
          уредување).
        </p>
        <div className="mt-4">
          <InternalOrderDesignUpload
            orderId={order.id}
            initialAttachments={order.attachments}
          />
        </div>
      </section>
    </div>
  );
}