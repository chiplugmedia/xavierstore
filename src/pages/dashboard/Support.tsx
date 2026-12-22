import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Headphones, HelpCircle, Search, X, ChevronDown, MessageCircle, ShoppingBag, Lock } from 'lucide-react';
import { PageHeader, cardCls, fieldCls } from '../../components/dashboard/ServiceKit';
import { FAQS, FAQ_GROUPS, type FaqGroup } from '../../components/support/supportData';
import { SupportChat } from '../../components/support/SupportChat';

/* ------------------------------------------------------------------ */
/* Help & Support: chat (bot + team) · FAQ                              */
/* ------------------------------------------------------------------ */

type Tab = 'chat' | 'faq';

/* ------------------------------------------------------------------ */
/* FAQ                                                                  */
/* ------------------------------------------------------------------ */

const FaqPanel: React.FC<{ onAsk: () => void }> = ({ onAsk }) => {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<FaqGroup>('All');
  const [open, setOpen] = useState<number | null>(0);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return FAQS.map((f, i) => ({ ...f, i })).filter(
      (f) => (group === 'All' || f.group === group) && (!t || f.q.toLowerCase().includes(t) || f.a.toLowerCase().includes(t))
    );
  }, [q, group]);

  return (
    <section className={`${cardCls} dx-reveal p-4 sm:p-6`} style={{ ['--d' as any]: '80ms' }}>
      <label className="relative mb-4 block">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions…" className={`${fieldCls} py-3 pl-11 pr-10`} />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label="Clear" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400">
            <X className="h-4 w-4" />
          </button>
        )}
      </label>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {FAQ_GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroup(g)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              group === g
                ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white'
                : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-zinc-500">No answer matches “{q}”.</p>
          <button type="button" onClick={onAsk} className="dx-btn-glow mt-4 inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold active:scale-95">
            <MessageCircle className="h-4 w-4" /> Ask our team
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 dark:divide-white/[0.06] dark:border-white/[0.07]">
          {list.map((f) => {
            const isOpen = open === f.i;
            return (
              <li key={f.i}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : f.i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center gap-3 px-4 py-4 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">{f.group}</span>
                    <span className="block text-sm font-semibold text-zinc-900 dark:text-white">{f.q}</span>
                  </span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <div className={`grid transition-all duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <div className="overflow-hidden">
                    <p className="px-4 pb-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{f.a}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-5 flex flex-col items-start gap-3 rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">Still need help? Our team replies right here in your dashboard.</p>
        <button type="button" onClick={onAsk} className="dx-btn-glow inline-flex shrink-0 items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold active:scale-95">
          <MessageCircle className="h-4 w-4" /> Chat with our team
        </button>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */

export const Support: React.FC = () => {
  const [params, setParams] = useSearchParams();
  // Old links (?tab=ticket / ?tab=tickets&id=) open the chat.
  const tab: Tab = params.get('tab') === 'faq' ? 'faq' : 'chat';
  const openId = Number(params.get('id')) || null;
  const [unread, setUnread] = useState(0);

  const go = (next: Tab) => setParams({ tab: next }, { replace: false });

  const TABS: { id: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'chat', label: 'Chat with us', icon: MessageCircle, badge: unread || undefined },
    { id: 'faq', label: 'FAQ', icon: HelpCircle },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-28 lg:pb-10">
      <PageHeader icon={Headphones} title="Help & Support" subtitle="Ask our assistant, or chat with our team." />

      <div className="dx-reveal grid grid-cols-2 gap-1 rounded-2xl border border-zinc-200 bg-white p-1 dark:border-white/[0.07] dark:bg-[#111113]" style={{ ['--d' as any]: '40ms' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => go(t.id)}
              className={`relative flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
                active ? 'bg-brand text-white dark:bg-brand dark:text-white' : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{t.label}</span>
              {t.badge ? (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-white">{t.badge}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {tab === 'faq' ? (
            <FaqPanel onAsk={() => go('chat')} />
          ) : (
            <div className="dx-reveal" style={{ ['--d' as any]: '80ms' }}>
              <SupportChat inline startTicketId={openId} onUnread={setUnread} />
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className={`${cardCls} dx-reveal p-5`} style={{ ['--d' as any]: '140ms' }}>
            <p className="mb-2 flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
              <MessageCircle className="h-4 w-4" /> How the chat works
            </p>
            <ol className="space-y-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              <li>1. Our assistant answers common questions straight away.</li>
              <li>2. Tap <b>Talk to a person</b> to reach our team.</li>
              <li>3. Replies show up in the chat, and you'll get an email.</li>
            </ol>
          </section>

          <section className="dx-reveal rounded-3xl border-2 border-dashed border-zinc-900/20 p-5 dark:border-white/20" style={{ ['--d' as any]: '200ms' }}>
            <p className="mb-2 flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
              <ShoppingBag className="h-4 w-4" /> Problem with an order?
            </p>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              Copy the order reference from{' '}
              <Link to="/dashboard/orders" className="font-bold underline underline-offset-2">
                Orders
              </Link>{' '}
              and paste it when the assistant asks, so we can check it faster.
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <Lock className="h-3.5 w-3.5" /> We never ask for your password, PIN or OTP.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default Support;
