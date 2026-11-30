'use client';

import { useEffect, useMemo, useState } from 'react';
import { adminStrings } from '@/lib/admin/strings';
import { parseNewsletterBodyBlocks } from '@/lib/email/newsletter-email';
import { buildNewsletterDedupeKeyFromTemplateId } from '@/lib/email/newsletter-dedupe';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

type SubscriberRow = {
  id: string;
  email: string;
  locale: string | null;
  status: 'active' | 'unsubscribed';
  createdAt: string;
};

type TemplateLocaleCopy = {
  subject: string;
  body: string;
  headline: string;
  subtitle: string;
  ctaLabel: string;
  ctaPath: string;
};

type TemplateRow = {
  id: string;
  label: string;
  labelEn: string;
  description?: string;
  heroImagePath?: string | null;
  mk: TemplateLocaleCopy;
  en: TemplateLocaleCopy;
};

type BroadcastRow = {
  id: string;
  dedupeKey: string;
  templateId: string | null;
  subjectMk: string;
  subjectEn: string | null;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  createdAt: string;
};

type DeliveryRow = {
  id: string;
  subscriberId: string;
  email: string;
  status: 'sent' | 'failed';
  createdAt: string;
};

const emptyMeta = {
  headline: '',
  subtitle: '',
  headlineEn: '',
  subtitleEn: '',
  ctaLabel: '',
  ctaLabelEn: '',
  ctaPath: '/',
};

export function NewsletterAdminPanel() {
  const t = adminStrings.newsletter;
  const [counts, setCounts] = useState({ active: 0, unsubscribed: 0 });
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [subjectEn, setSubjectEn] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [meta, setMeta] = useState(emptyMeta);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [testing, setTesting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [recipientQuery, setRecipientQuery] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [testLocale, setTestLocale] = useState<'mk' | 'en'>('mk');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newSubscriberEmails, setNewSubscriberEmails] = useState('');
  const [newSubscriberLocale, setNewSubscriberLocale] = useState<'mk' | 'en' | ''>(
    '',
  );
  const [addingSubscribers, setAddingSubscribers] = useState(false);
  const [addSubscriberMessage, setAddSubscriberMessage] = useState<string | null>(
    null,
  );
  const [addSubscriberError, setAddSubscriberError] = useState<string | null>(
    null,
  );
  const [recentSends, setRecentSends] = useState<BroadcastRow[]>([]);
  const [historyUnavailable, setHistoryUnavailable] = useState(false);
  const [alreadySentIds, setAlreadySentIds] = useState<Set<string>>(new Set());
  const [skipAlreadySent, setSkipAlreadySent] = useState(true);
  const [expandedBroadcastId, setExpandedBroadcastId] = useState<string | null>(
    null,
  );
  const [deliveriesByBroadcast, setDeliveriesByBroadcast] = useState<
    Record<string, DeliveryRow[]>
  >({});
  const [loadingDeliveriesId, setLoadingDeliveriesId] = useState<string | null>(
    null,
  );

  async function load(dedupeKey?: string) {
    setLoading(true);
    setError(null);
    try {
      const query = dedupeKey
        ? `?dedupeKey=${encodeURIComponent(dedupeKey)}`
        : '';
      const res = await fetch(`/api/admin/newsletter${query}`);
      if (!res.ok) throw new Error('load failed');
      const data = await res.json();
      setCounts(data.counts);
      setSubscribers(data.subscribers ?? []);
      setTemplates(data.templates ?? []);
      setRecentSends(data.recentSends ?? []);
      setHistoryUnavailable(Boolean(data.historyUnavailable));
      const sentIds = Array.isArray(data.alreadySentSubscriberIds)
        ? (data.alreadySentSubscriberIds as string[])
        : [];
      setAlreadySentIds(new Set(sentIds));
    } catch {
      setError(t.loadError);
    } finally {
      setLoading(false);
    }
  }

  const campaignDedupeKey = useMemo(() => {
    if (templateId) return buildNewsletterDedupeKeyFromTemplateId(templateId);
    return null;
  }, [templateId]);

  useEffect(() => {
    void load(campaignDedupeKey ?? undefined);
  }, [campaignDedupeKey]);

  useEffect(() => {
    if (templateId) return;
    if (subject.trim().length < 3 || body.trim().length < 10) {
      setAlreadySentIds(new Set());
      return;
    }

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch('/api/admin/newsletter/already-sent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              templateId: null,
              subject,
              body,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) return;
          const ids = Array.isArray(data.subscriberIds)
            ? (data.subscriberIds as string[])
            : [];
          setAlreadySentIds(new Set(ids));
        } catch {
          // history tables may be missing
        }
      })();
    }, 400);

    return () => clearTimeout(timer);
  }, [templateId, subject, body]);

  function applyTemplate(id: string) {
    setTemplateId(id);
    setMessage(null);
    if (!id) {
      setMeta(emptyMeta);
      return;
    }
    const selected = templates.find((item) => item.id === id);
    if (!selected) return;
    setSubject(selected.mk.subject);
    setBody(selected.mk.body);
    setSubjectEn(selected.en.subject);
    setBodyEn(selected.en.body);
    setMeta({
      headline: selected.mk.headline,
      subtitle: selected.mk.subtitle,
      headlineEn: selected.en.headline,
      subtitleEn: selected.en.subtitle,
      ctaLabel: selected.mk.ctaLabel,
      ctaLabelEn: selected.en.ctaLabel,
      ctaPath: selected.mk.ctaPath,
    });
  }

  const previewBlocks = useMemo(() => parseNewsletterBodyBlocks(body), [body]);

  const previewHero = useMemo(
    () => templates.find((item) => item.id === templateId)?.heroImagePath ?? null,
    [templates, templateId],
  );

  const activeSubscribers = useMemo(
    () => subscribers.filter((item) => item.status === 'active'),
    [subscribers],
  );

  const filteredSubscribers = useMemo(() => {
    const query = recipientQuery.trim().toLowerCase();
    const list = query
      ? subscribers.filter((item) => item.email.toLowerCase().includes(query))
      : subscribers;
    return [...list].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
      return a.email.localeCompare(b.email);
    });
  }, [subscribers, recipientQuery]);

  const visibleActiveIds = useMemo(
    () =>
      filteredSubscribers
        .filter((item) => item.status === 'active')
        .map((item) => item.id),
    [filteredSubscribers],
  );

  function composePayload(mode: 'broadcast' | 'test') {
    return {
      subject,
      body,
      subjectEn: subjectEn || null,
      bodyEn: bodyEn || null,
      templateId: templateId || null,
      headline: meta.headline || null,
      subtitle: meta.subtitle || null,
      headlineEn: meta.headlineEn || null,
      subtitleEn: meta.subtitleEn || null,
      ctaLabel: meta.ctaLabel || null,
      ctaLabelEn: meta.ctaLabelEn || null,
      ctaPath: meta.ctaPath || null,
      mode,
      recipientIds: mode === 'broadcast' ? Array.from(selectedIds) : undefined,
      skipAlreadySent: mode === 'broadcast' ? skipAlreadySent : undefined,
      testEmail: mode === 'test' ? testEmail.trim() : undefined,
      testLocale: mode === 'test' ? testLocale : undefined,
    };
  }

  function toggleRecipient(id: string, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function selectVisible() {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const id of visibleActiveIds) next.add(id);
      return next;
    });
  }

  function selectNewRecipientsOnly() {
    const next = new Set<string>();
    for (const item of activeSubscribers) {
      if (!alreadySentIds.has(item.id)) next.add(item.id);
    }
    setSelectedIds(next);
  }

  async function toggleBroadcastHistory(broadcastId: string) {
    if (expandedBroadcastId === broadcastId) {
      setExpandedBroadcastId(null);
      return;
    }
    setExpandedBroadcastId(broadcastId);
    if (deliveriesByBroadcast[broadcastId]) return;

    setLoadingDeliveriesId(broadcastId);
    try {
      const res = await fetch(
        `/api/admin/newsletter/history?broadcastId=${encodeURIComponent(broadcastId)}`,
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return;
      setDeliveriesByBroadcast((current) => ({
        ...current,
        [broadcastId]: (data.deliveries ?? []) as DeliveryRow[],
      }));
    } finally {
      setLoadingDeliveriesId(null);
    }
  }

  function formatBroadcastWhen(iso: string) {
    try {
      return new Date(iso).toLocaleString('mk-MK');
    } catch {
      return iso;
    }
  }

  async function handleSend(event: React.FormEvent) {
    event.preventDefault();
    if (sending || testing) return;
    if (selectedIds.size === 0) {
      setError(t.sendDisabled);
      return;
    }
    if (!window.confirm(t.confirmSend.replace('{count}', String(selectedIds.size)))) {
      return;
    }

    setSending(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch('/api/admin/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(composePayload('broadcast')),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === 'all_already_sent') {
          setError(t.allAlreadySent);
        } else {
          setError(typeof data.error === 'string' ? data.error : t.sendError);
        }
        return;
      }

      const skipped = Number(data.skipped ?? 0);
      setMessage(
        skipped > 0
          ? t.sendSuccessSkipped
              .replace('{sent}', String(data.sent ?? 0))
              .replace('{failed}', String(data.failed ?? 0))
              .replace('{skipped}', String(skipped))
          : t.sendSuccess
              .replace('{sent}', String(data.sent ?? 0))
              .replace('{failed}', String(data.failed ?? 0)),
      );
      await load(campaignDedupeKey ?? undefined);
    } catch {
      setError(t.sendError);
    } finally {
      setSending(false);
    }
  }

  async function handleAddSubscribers() {
    if (addingSubscribers) return;
    const emails = newSubscriberEmails.trim();
    if (!emails) {
      setAddSubscriberError(t.addSubscribersRequired);
      return;
    }

    setAddingSubscribers(true);
    setAddSubscriberMessage(null);
    setAddSubscriberError(null);

    try {
      const res = await fetch('/api/admin/newsletter/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emails,
          locale: newSubscriberLocale || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAddSubscriberError(
          typeof data.error === 'string' ? data.error : t.addSubscribersError,
        );
        return;
      }

      const created = Number(data.created ?? 0);
      const alreadyActive = Number(data.alreadyActive ?? 0);
      let success = t.addSubscribersSuccess
        .replace('{created}', String(created))
        .replace('{alreadyActive}', String(alreadyActive));

      const invalid = Array.isArray(data.invalid)
        ? (data.invalid as string[]).filter(Boolean)
        : [];
      if (invalid.length > 0) {
        success += ` ${t.addSubscribersInvalid.replace('{list}', invalid.join(', '))}`;
      }

      setAddSubscriberMessage(success);
      setNewSubscriberEmails('');

      const countsRes = await fetch('/api/admin/newsletter');
      if (countsRes.ok) {
        const countsData = await countsRes.json();
        setCounts(countsData.counts);
        if (Array.isArray(countsData.subscribers)) {
          const rows = countsData.subscribers as SubscriberRow[];
          setSubscribers(rows);
          const newActiveIds = new Set(
            (data.subscribers as SubscriberRow[] | undefined)
              ?.filter((row) => row.status === 'active')
              .map((row) => row.id) ?? [],
          );
          if (newActiveIds.size > 0) {
            setSelectedIds((current) => {
              const next = new Set(current);
              for (const id of newActiveIds) next.add(id);
              return next;
            });
          }
        }
      }
    } catch {
      setAddSubscriberError(t.addSubscribersError);
    } finally {
      setAddingSubscribers(false);
    }
  }

  async function handleTestSend() {
    if (sending || testing) return;
    if (!testEmail.trim()) {
      setError(t.testEmailRequired);
      return;
    }

    setTesting(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch('/api/admin/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(composePayload('test')),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : t.testError);
        return;
      }
      setMessage(t.testSuccess.replace('{email}', testEmail.trim()));
    } catch {
      setError(t.testError);
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="border border-ink-200 bg-white p-4">
          <p className="text-sm text-ink-500">{t.activeCount}</p>
          <p className="mt-1 text-2xl font-bold text-ink-900">
            {loading ? '…' : counts.active}
          </p>
        </div>
        <div className="border border-ink-200 bg-white p-4">
          <p className="text-sm text-ink-500">{t.unsubscribedCount}</p>
          <p className="mt-1 text-2xl font-bold text-ink-900">
            {loading ? '…' : counts.unsubscribed}
          </p>
        </div>
      </div>

      <div className="border border-ink-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-ink-900">{t.historyTitle}</h2>
        <p className="mt-1 text-xs text-ink-500">{t.historyHelp}</p>
        {historyUnavailable ? (
          <p className="mt-3 text-sm text-amber-800 bg-amber-50 px-3 py-2">
            {t.historyHelp}
          </p>
        ) : loading && recentSends.length === 0 ? (
          <p className="mt-3 text-sm text-ink-500">{t.loading}</p>
        ) : recentSends.length === 0 ? (
          <p className="mt-3 text-sm text-ink-500">{t.historyEmpty}</p>
        ) : (
          <ul className="mt-4 divide-y divide-ink-100 border border-ink-200">
            {recentSends.map((item) => {
              const expanded = expandedBroadcastId === item.id;
              const templateLabel = item.templateId
                ? templates.find((tpl) => tpl.id === item.templateId)?.label ??
                  item.templateId
                : null;
              const deliveries = deliveriesByBroadcast[item.id] ?? [];
              return (
                <li key={item.id} className="bg-white">
                  <button
                    type="button"
                    onClick={() => void toggleBroadcastHistory(item.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-3 text-left hover:bg-brand-50/40"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-900">
                        {item.subjectMk}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-500">
                        {formatBroadcastWhen(item.createdAt)}
                        {templateLabel
                          ? ` · ${t.historyTemplate}: ${templateLabel}`
                          : ` · ${t.historyCustom}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-ink-600">
                      {item.sentCount} {t.historySent}
                      {item.failedCount > 0
                        ? ` · ${item.failedCount} ${t.historyFailed}`
                        : ''}
                      {item.skippedCount > 0
                        ? ` · ${item.skippedCount} ${t.historySkipped}`
                        : ''}
                      <span className="ml-2 font-medium text-brand-700">
                        {expanded ? t.historyCollapse : t.historyExpand}
                      </span>
                    </span>
                  </button>
                  {expanded ? (
                    <div className="border-t border-ink-100 bg-ink-50/50 px-3 py-3">
                      {loadingDeliveriesId === item.id ? (
                        <p className="text-sm text-ink-500">
                          {t.historyLoadingDeliveries}
                        </p>
                      ) : deliveries.length === 0 ? (
                        <p className="text-sm text-ink-500">{t.historyEmpty}</p>
                      ) : (
                        <ul className="max-h-56 overflow-y-auto divide-y divide-ink-100 border border-ink-200 bg-white text-sm">
                          {deliveries.map((delivery) => (
                            <li
                              key={delivery.id}
                              className="flex items-center justify-between gap-2 px-3 py-2"
                            >
                              <span className="truncate font-medium text-ink-900">
                                {delivery.email}
                              </span>
                              <span
                                className={cn(
                                  'shrink-0 text-xs font-medium',
                                  delivery.status === 'sent'
                                    ? 'text-emerald-700'
                                    : 'text-rose-700',
                                )}
                              >
                                {delivery.status === 'sent'
                                  ? t.historyDeliverySent
                                  : t.historyDeliveryFailed}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border border-ink-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-ink-900">
          {t.addSubscribersTitle}
        </h2>
        <p className="mt-1 text-xs text-ink-500">{t.addSubscribersHelp}</p>
        <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto_auto] lg:items-end">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">
              {t.addSubscribersEmails}
            </label>
            <textarea
              value={newSubscriberEmails}
              onChange={(e) => setNewSubscriberEmails(e.target.value)}
              rows={3}
              placeholder={t.addSubscribersEmailsPlaceholder}
              className="w-full border border-ink-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="min-w-[140px]">
            <label className="mb-1 block text-sm font-medium text-ink-700">
              {t.addSubscribersLocale}
            </label>
            <select
              value={newSubscriberLocale}
              onChange={(e) => {
                const v = e.target.value;
                setNewSubscriberLocale(v === 'en' ? 'en' : v === 'mk' ? 'mk' : '');
              }}
              className="w-full border border-ink-300 px-3 py-2 text-sm"
            >
              <option value="">{t.addSubscribersLocaleAuto}</option>
              <option value="mk">MK</option>
              <option value="en">EN</option>
            </select>
          </div>
          <Button
            type="button"
            loading={addingSubscribers}
            disabled={addingSubscribers}
            onClick={() => void handleAddSubscribers()}
          >
            {t.addSubscribersSubmit}
          </Button>
        </div>
        {addSubscriberError ? (
          <p className="mt-3 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {addSubscriberError}
          </p>
        ) : null}
        {addSubscriberMessage ? (
          <p className="mt-3 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {addSubscriberMessage}
          </p>
        ) : null}
      </div>

      <form
        onSubmit={handleSend}
        className="space-y-5 border border-ink-200 bg-white p-4 sm:p-6"
      >
        <h2 className="text-lg font-semibold text-ink-900">{t.composeTitle}</h2>

        <div>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <label className="block text-sm font-medium text-ink-700">
              {t.template}
            </label>
            <button
              type="button"
              onClick={() => {
                setTemplateId('');
                setSubject('');
                setBody('');
                setSubjectEn('');
                setBodyEn('');
                setMeta(emptyMeta);
              }}
              className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline"
            >
              {t.templateCustom}
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((item) => {
              const selected = templateId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => applyTemplate(item.id)}
                  className={cn(
                    'border px-3 py-3 text-left transition',
                    selected
                      ? 'border-brand-600 bg-brand-50 shadow-lift-brand'
                      : 'border-ink-200 bg-ink-50/40 hover:border-brand-300 hover:bg-white',
                  )}
                >
                  <p className="text-sm font-semibold text-ink-900">{item.label}</p>
                  <p className="mt-0.5 text-xs text-ink-500">{item.labelEn}</p>
                  {item.description ? (
                    <p className="mt-2 text-xs leading-snug text-ink-600">
                      {item.description}
                    </p>
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-ink-500">{t.templateHelp}</p>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <p className="text-sm font-semibold text-ink-800">{t.localeMk}</p>
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink-700">
                    {t.subject}
                  </label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                    minLength={3}
                    className="w-full border border-ink-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink-700">
                    {t.headline}
                  </label>
                  <input
                    value={meta.headline}
                    onChange={(e) =>
                      setMeta((m) => ({ ...m, headline: e.target.value }))
                    }
                    className="w-full border border-ink-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink-700">
                    {t.emailSubtitle}
                  </label>
                  <input
                    value={meta.subtitle}
                    onChange={(e) =>
                      setMeta((m) => ({ ...m, subtitle: e.target.value }))
                    }
                    className="w-full border border-ink-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink-700">
                    {t.body}
                  </label>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    required
                    minLength={10}
                    rows={14}
                    placeholder={t.bodyPlaceholder}
                    className="w-full border border-ink-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-semibold text-ink-800">{t.localeEn}</p>
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink-700">
                    {t.subject}
                  </label>
                  <input
                    value={subjectEn}
                    onChange={(e) => setSubjectEn(e.target.value)}
                    className="w-full border border-ink-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink-700">
                    {t.headline}
                  </label>
                  <input
                    value={meta.headlineEn}
                    onChange={(e) =>
                      setMeta((m) => ({ ...m, headlineEn: e.target.value }))
                    }
                    className="w-full border border-ink-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink-700">
                    {t.emailSubtitle}
                  </label>
                  <input
                    value={meta.subtitleEn}
                    onChange={(e) =>
                      setMeta((m) => ({ ...m, subtitleEn: e.target.value }))
                    }
                    className="w-full border border-ink-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-ink-700">
                    {t.body}
                  </label>
                  <textarea
                    value={bodyEn}
                    onChange={(e) => setBodyEn(e.target.value)}
                    rows={14}
                    placeholder={t.bodyEnPlaceholder}
                    className="w-full border border-ink-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-700">
                  {t.ctaLabel}
                </label>
                <input
                  value={meta.ctaLabel}
                  onChange={(e) =>
                    setMeta((m) => ({ ...m, ctaLabel: e.target.value }))
                  }
                  className="w-full border border-ink-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-700">
                  {t.ctaLabelEn}
                </label>
                <input
                  value={meta.ctaLabelEn}
                  onChange={(e) =>
                    setMeta((m) => ({ ...m, ctaLabelEn: e.target.value }))
                  }
                  className="w-full border border-ink-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-700">
                  {t.ctaPath}
                </label>
                <input
                  value={meta.ctaPath}
                  onChange={(e) =>
                    setMeta((m) => ({ ...m, ctaPath: e.target.value }))
                  }
                  placeholder="/"
                  className="w-full border border-ink-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border border-ink-200 bg-ink-50/50 p-3">
            <p className="mb-3 text-sm font-semibold text-ink-800">
              {t.previewTitle}
            </p>
            {meta.headline || subject ? (
              <div className="overflow-hidden border border-ink-200 bg-white shadow-sm">
                <div className="h-1.5 bg-[#e85d04]" />
                <div className="bg-[#225376] px-4 py-5 text-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/email/newsletter-logo.png"
                    alt="Print 8"
                    width={140}
                    height={38}
                    className="mb-4 h-8 w-auto"
                  />
                  {meta.subtitle ? (
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#f4c7a8]">
                      {meta.subtitle}
                    </p>
                  ) : (
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#b9d5e9]">
                      Print 8
                    </p>
                  )}
                  <p className="mt-1 text-lg font-bold leading-snug">
                    {meta.headline || subject}
                  </p>
                </div>
                {previewHero ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewHero}
                    alt=""
                    className="h-auto w-full object-cover"
                  />
                ) : null}
                <div className="space-y-3 px-4 py-4 text-sm leading-relaxed text-ink-800">
                  {previewBlocks.length > 0 ? (
                    previewBlocks.map((block, index) => {
                      switch (block.kind) {
                        case 'divider':
                          return (
                            <hr
                              key={index}
                              className="border-0 border-t border-ink-200"
                            />
                          );
                        case 'heading':
                          return (
                            <div key={index}>
                              <p className="text-base font-bold text-[#225376]">
                                {block.title}
                              </p>
                              {block.lines.length > 0 ? (
                                <p className="mt-2 whitespace-pre-wrap">
                                  {block.lines.join('\n')}
                                </p>
                              ) : null}
                            </div>
                          );
                        case 'list':
                          return (
                            <ul
                              key={index}
                              className="list-none space-y-1.5 rounded-md border border-ink-200 border-l-4 border-l-[#2f7cb2] bg-ink-50/80 px-3 py-3"
                            >
                              {block.items.map((item) => (
                                <li
                                  key={item}
                                  className="flex gap-2 text-[13px] leading-snug"
                                >
                                  <span className="font-bold text-[#2f7cb2]">
                                    •
                                  </span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          );
                        case 'highlight':
                          return (
                            <div
                              key={index}
                              className="rounded-md border border-[#fcd9bd] border-l-4 border-l-[#e85d04] bg-[#fff8f3] px-3 py-3"
                            >
                              {block.lines[0] ? (
                                <p className="text-[13px] font-bold text-[#225376]">
                                  {block.lines[0]}
                                </p>
                              ) : null}
                              {block.lines.length > 1 ? (
                                <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed">
                                  {block.lines.slice(1).join('\n')}
                                </p>
                              ) : null}
                            </div>
                          );
                        case 'paragraph':
                          return (
                            <p key={index} className="whitespace-pre-wrap">
                              {block.lines.join('\n')}
                            </p>
                          );
                        default:
                          return null;
                      }
                    })
                  ) : (
                    <p className="text-ink-400">{t.bodyPlaceholder}</p>
                  )}
                </div>
                {meta.ctaLabel ? (
                  <div className="px-4 pb-4 text-center">
                    <span className="inline-block rounded-md bg-[#e85d04] px-5 py-2.5 text-xs font-bold tracking-wide text-white">
                      {meta.ctaLabel}
                    </span>
                    <p className="mt-2 text-[11px] text-ink-400">{meta.ctaPath}</p>
                  </div>
                ) : null}
                <div className="border-t border-ink-200 bg-ink-50 px-4 py-4 text-[13px] leading-relaxed text-ink-800">
                  <p className="font-bold">PRINT8</p>
                  <p className="mt-1">Тел: 074 606 906</p>
                  <p>print8mk@gmail.com · print8mk@hotmail.com</p>
                  <p>www.print8.mk</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-500">{t.previewEmpty}</p>
            )}
          </div>
        </div>

        <div className="border border-ink-200 bg-ink-50/40 p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-ink-900">{t.recipientsTitle}</h3>
              <p className="mt-1 text-xs text-ink-500">{t.recipientsHelp}</p>
            </div>
            <p className="text-sm font-medium text-ink-800">
              {t.selectedCount.replace('{count}', String(selectedIds.size))}
              {activeSubscribers.length
                ? ` / ${activeSubscribers.length}`
                : ''}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              value={recipientQuery}
              onChange={(e) => setRecipientQuery(e.target.value)}
              placeholder={t.searchRecipients}
              className="min-w-[220px] flex-1 border border-ink-300 bg-white px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={selectVisible}
              className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline"
            >
              {t.selectAll}
            </button>
            <button
              type="button"
              onClick={selectNewRecipientsOnly}
              disabled={alreadySentIds.size === 0 && !templateId}
              className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-ink-300"
            >
              {t.selectNewOnly}
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs font-medium text-ink-600 underline-offset-2 hover:underline"
            >
              {t.selectNone}
            </button>
          </div>
          {loading ? (
            <p className="mt-3 text-sm text-ink-500">{t.loading}</p>
          ) : filteredSubscribers.length === 0 ? (
            <p className="mt-3 text-sm text-ink-500">{t.empty}</p>
          ) : (
            <ul className="mt-3 max-h-72 divide-y divide-ink-100 overflow-y-auto border border-ink-200 bg-white">
              {filteredSubscribers.map((item) => {
                const disabled = item.status !== 'active';
                const checked = selectedIds.has(item.id);
                return (
                  <li key={item.id}>
                    <label
                      className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm ${
                        disabled ? 'cursor-not-allowed bg-ink-50 text-ink-400' : 'hover:bg-brand-50/60'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={(e) => toggleRecipient(item.id, e.target.checked)}
                          className="h-4 w-4 accent-brand-700"
                        />
                        <span className="truncate font-medium text-ink-900">
                          {item.email}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs text-ink-500">
                        <span>
                          {item.status === 'active' ? t.statusActive : t.statusUnsubscribed}
                          {item.locale ? ` · ${item.locale}` : ''}
                        </span>
                        {alreadySentIds.has(item.id) ? (
                          <span className="rounded bg-ink-100 px-1.5 py-0.5 font-semibold text-ink-600">
                            {t.alreadySentBadge}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border border-ink-200 p-4">
          <h3 className="text-sm font-semibold text-ink-900">{t.testTitle}</h3>
          <p className="mt-1 text-xs text-ink-500">{t.testHelp}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">
                {t.testEmail}
              </label>
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="print8mk@gmail.com"
                className="w-full border border-ink-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">
                {t.testLocale}
              </label>
              <select
                value={testLocale}
                onChange={(e) => setTestLocale(e.target.value === 'en' ? 'en' : 'mk')}
                className="w-full border border-ink-300 px-3 py-2 text-sm"
              >
                <option value="mk">MK</option>
                <option value="en">EN</option>
              </select>
            </div>
            <Button
              type="button"
              variant="outline"
              loading={testing}
              disabled={sending || testing || !subject || body.length < 10}
              onClick={() => void handleTestSend()}
            >
              {t.testSend}
            </Button>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2 text-sm text-ink-800">
          <input
            type="checkbox"
            checked={skipAlreadySent}
            onChange={(e) => setSkipAlreadySent(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand-700"
          />
          <span>
            <span className="font-medium">{t.skipAlreadySent}</span>
            <span className="mt-0.5 block text-xs text-ink-500">
              {t.skipAlreadySentHelp}
            </span>
          </span>
        </label>

        {error ? (
          <p className="bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
        ) : null}
        {message ? (
          <p className="bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {message}
          </p>
        ) : null}
        <Button
          type="submit"
          loading={sending}
          disabled={sending || testing || selectedIds.size === 0}
        >
          {t.send}
        </Button>
      </form>
    </div>
  );
}
