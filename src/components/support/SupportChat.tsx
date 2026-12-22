import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Headphones,
  Loader2,
  Lock,
  MessageCircle,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { supportService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { CATEGORIES, FAQS } from './supportData';

/* ------------------------------------------------------------------ */
/* Support chat                                                         */
/* - A bot answers from the FAQ first.                                  */
/* - "Talk to a person" turns the chat into a support ticket, and the   */
/*   conversation carries on with the team in the same window.          */
/* - <SupportChatWidget/> = floating launcher on every dashboard page.  */
/* - <SupportChat inline/> = the same chat embedded in a page.          */
/* Brand: black / white / silver, no blur, no hover effects.            */
/* ------------------------------------------------------------------ */

type Status = 'open' | 'answered' | 'closed';
interface ApiMessage { id: number; sender: 'user' | 'support'; author: string; body: string; createdAt: string }
interface Ticket {
  id: number;
  ref: string;
  subject: string;
  category: string;
  orderRef: string | null;
  status: Status;
  createdAt: string;
  updatedAt: string;
  messages?: number | ApiMessage[];
}

type Chip = { id: string; label: string };
type BotMsg = { id: number; from: 'bot' | 'me'; text: string; chips?: Chip[] };

/** Where the bot is in the hand-over flow. */
type Step = 'chat' | 'category' | 'orderRef' | 'detail' | 'sending';

const errText = (e: any, fallback: string) => e?.response?.data?.error || e?.message || fallback;
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' });
const day = (iso: string) => new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });

const STATUS_LABEL: Record<Status, string> = { open: 'Waiting for team', answered: 'Team replied', closed: 'Solved' };

const HUMAN: Chip = { id: 'human', label: 'Talk to a person' };
const START_CHIPS: Chip[] = [
  { id: 'faq:0', label: 'Add money' },
  { id: 'faq:1', label: 'Wallet not credited' },
  { id: 'faq:3', label: 'Boost not started' },
  { id: 'faq:9', label: 'No SMS code' },
  { id: 'faq:6', label: 'Account login details' },
  HUMAN,
];

const GROUP_CAT: Record<string, string> = { Wallet: 'deposit', Boost: 'boost', Accounts: 'order', Numbers: 'number', Security: 'account' };

const STOP = new Set('i my me the a an to is it and or of in on for do how what why can was not did with have has be are you your this that when'.split(' '));
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Best FAQ for a free-text question, or null when nothing is close enough. */
function findFaq(text: string): number | null {
  const q = words(text);
  if (!q.length) return null;
  let best = -1;
  let score = 0;
  FAQS.forEach((f, i) => {
    const qw = new Set(words(f.q));
    const aw = new Set(words(f.a));
    let s = 0;
    for (const w of q) {
      if (qw.has(w)) s += 3;
      else if ([...qw].some((x) => x.startsWith(w.slice(0, 5)))) s += 2;
      else if (aw.has(w)) s += 1;
    }
    if (s > score) { score = s; best = i; }
  });
  return score >= 3 ? best : null;
}

/* ------------------------------------------------------------------ */

const Bubble: React.FC<{ mine: boolean; children: React.ReactNode; meta?: string; label?: string }> = ({ mine, children, meta, label }) => (
  <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
    <div
      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
        mine
          ? 'rounded-br-md bg-brand text-white dark:bg-brand dark:text-white'
          : 'rounded-bl-md border border-zinc-200 bg-white text-zinc-800 dark:border-white/10 dark:bg-[#18181B] dark:text-zinc-100'
      }`}
    >
      {label && <p className="mb-0.5 text-[11px] font-bold">{label}</p>}
      <p className="whitespace-pre-wrap break-words">{children}</p>
      {meta && <p className={`mt-1 text-[10px] ${mine ? 'opacity-60' : 'text-zinc-400'}`}>{meta}</p>}
    </div>
  </div>
);

const Typing: React.FC = () => (
  <div className="flex justify-start">
    <div className="flex gap-1 rounded-2xl rounded-bl-md border border-zinc-200 bg-white px-3.5 py-3 dark:border-white/10 dark:bg-[#18181B]">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400" style={{ animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */

export const SupportChat: React.FC<{ inline?: boolean; onClose?: () => void; onUnread?: (n: number) => void; startTicketId?: number | null }> = ({
  inline,
  onClose,
  onUnread,
  startTicketId,
}) => {
  const { user } = useAuth() as any;
  const firstName = (user?.firstname || user?.username || '').split(' ')[0];

  const [view, setView] = useState<'bot' | 'list' | 'thread'>(startTicketId ? 'thread' : 'bot');
  const [threadId, setThreadId] = useState<number | null>(startTicketId || null);
  const [tickets, setTickets] = useState<Ticket[] | null>(null);

  // bot
  const seq = useRef(1);
  const greeting = (): BotMsg => ({
    id: seq.current++,
    from: 'bot',
    text: `Hi${firstName ? ` ${firstName}` : ''}! I'm the Xavierstore assistant. Ask me anything, or pick a topic below.`,
    chips: START_CHIPS,
  });
  const [msgs, setMsgs] = useState<BotMsg[]>(() => [greeting()]);
  const [typing, setTyping] = useState(false);
  const [step, setStep] = useState<Step>('chat');
  const draft = useRef<{ category: string; orderRef: string; topic: string; notes: string[] }>({ category: '', orderRef: '', topic: '', notes: [] });

  // thread
  const [thread, setThread] = useState<(Ticket & { messages: ApiMessage[] }) | null>(null);
  const [confirmSolved, setConfirmSolved] = useState(false);

  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  /* ---------- tickets ---------- */
  const loadTickets = useCallback(async () => {
    try {
      const res = await supportService.tickets();
      const list: Ticket[] = res.data?.tickets || [];
      setTickets(list);
      onUnread?.(list.filter((t) => t.status === 'answered').length);
    } catch {
      setTickets((t) => t ?? []);
    }
  }, [onUnread]);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const loadThread = useCallback(async (id: number) => {
    try {
      const res = await supportService.ticket(id);
      setThread(res.data?.ticket);
    } catch (e) {
      setErr(errText(e, 'Could not load this chat.'));
    }
  }, []);

  useEffect(() => {
    if (view !== 'thread' || !threadId) return;
    setThread(null);
    setConfirmSolved(false);
    loadThread(threadId);
    const t = window.setInterval(() => loadThread(threadId), 10000);
    return () => window.clearInterval(t);
  }, [view, threadId, loadThread]);

  /* ---------- scroll to newest ---------- */
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [msgs, typing, thread?.messages?.length, view]);

  /* ---------- bot helpers ---------- */
  const me = (text: string) => setMsgs((m) => [...m, { id: seq.current++, from: 'me', text }]);
  const bot = (text: string, chips?: Chip[], delay = 650) =>
    new Promise<void>((resolve) => {
      setTyping(true);
      window.setTimeout(() => {
        setTyping(false);
        setMsgs((m) => [...m, { id: seq.current++, from: 'bot', text, chips }]);
        resolve();
      }, delay);
    });

  const askCategory = () => {
    setStep('category');
    const pre = draft.current.category;
    if (pre) return askOrderRef();
    return bot("Sure, I'll pass you to our team. What is it about?", CATEGORIES.map((c) => ({ id: `cat:${c.id}`, label: c.label })));
  };

  const askOrderRef = () => {
    if (draft.current.category === 'order' || draft.current.category === 'boost' || draft.current.category === 'number') {
      setStep('orderRef');
      return bot('Do you have the order reference? You can copy it from Orders.', [{ id: 'skip', label: 'Skip' }]);
    }
    return askDetail();
  };

  const askDetail = () => {
    setStep('detail');
    const have = draft.current.notes.join(' ').trim().length >= 10;
    return bot(
      have
        ? 'Anything to add before I send it? Amounts, times or usernames help. Never share your password or PIN.'
        : 'Please tell me what happened, in one message. Include amounts and times if you can. Never share your password or PIN.',
      have ? [{ id: 'sendnow', label: 'Send as is' }] : []
    );
  };

  const send = async () => {
    setStep('sending');
    setTyping(true);
    const d = draft.current;
    const message = [d.topic, ...d.notes].filter(Boolean).join('\n\n').trim();
    const first = d.topic || d.notes[0] || CATEGORIES.find((c) => c.id === d.category)?.label || 'Support request';
    const subject = (first.length > 80 ? `${first.slice(0, 77)}…` : first).padEnd(4, '.');
    try {
      const res = await supportService.create({
        subject,
        category: d.category || 'other',
        priority: 'normal',
        orderRef: d.orderRef || undefined,
        message: message.length >= 10 ? message : `${subject}\n\n${message}`.padEnd(10, '.'),
      });
      const t: Ticket = res.data?.ticket;
      setTyping(false);
      draft.current = { category: '', orderRef: '', topic: '', notes: [] };
      setStep('chat');
      await bot(`Done! I've sent this to our team as ${t.ref}. They usually reply within a few hours, here and by email.`, [], 300);
      loadTickets();
      window.setTimeout(() => { setThreadId(t.id); setView('thread'); }, 1200);
    } catch (e) {
      setTyping(false);
      setStep('chat');
      await bot(errText(e, 'Sorry, I could not send that. Please try again.'), [HUMAN], 200);
    }
  };

  const onChip = async (c: Chip) => {
    if (busy || typing) return;
    me(c.label);
    if (c.id === 'human') return askCategory();
    if (c.id === 'helped') { await bot('Great! Anything else I can help with?', START_CHIPS); return; }
    if (c.id === 'skip') { draft.current.orderRef = ''; return askDetail(); }
    if (c.id === 'sendnow') return send();
    if (c.id.startsWith('faq:')) {
      const f = FAQS[Number(c.id.slice(4))];
      draft.current.topic = f.q;
      draft.current.category = GROUP_CAT[f.group] || 'other';
      await bot(f.a, [{ id: 'helped', label: 'That helped' }, HUMAN]);
      return;
    }
    if (c.id.startsWith('cat:')) {
      draft.current.category = c.id.slice(4);
      return askOrderRef();
    }
  };

  const onBotText = async (text: string) => {
    me(text);
    if (step === 'orderRef') { draft.current.orderRef = text.slice(0, 60); return askDetail(); }
    if (step === 'category') { draft.current.category = 'other'; draft.current.notes.push(text); return askOrderRef(); }
    draft.current.notes.push(text);
    if (step === 'detail') return send();

    if (/\b(human|person|agent|someone|staff|admin|ticket|complain)\b/i.test(text)) return askCategory();
    const hit = findFaq(text);
    if (hit !== null) {
      const f = FAQS[hit];
      draft.current.category = GROUP_CAT[f.group] || 'other';
      await bot(`${f.a}`, [{ id: 'helped', label: 'That helped' }, HUMAN]);
    } else {
      await bot("I don't have an answer for that yet. I can pass it to our team and they'll reply here.", [HUMAN, { id: 'faq:0', label: 'Add money' }]);
    }
  };

  /* ---------- send box ---------- */
  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setErr(null);

    if (view === 'thread' && threadId) {
      if (text.length < 2) return;
      setBusy(true);
      try {
        const res = await supportService.reply(threadId, text);
        setThread(res.data?.ticket);
        setInput('');
        loadTickets();
      } catch (e) {
        setErr(errText(e, 'Could not send your message.'));
      } finally {
        setBusy(false);
      }
      return;
    }
    if (typing || step === 'sending') return;
    setInput('');
    await onBotText(text.slice(0, 2000));
  };

  const markSolved = async () => {
    if (!threadId) return;
    setBusy(true);
    try {
      const res = await supportService.close(threadId);
      setThread(res.data?.ticket);
      setConfirmSolved(false);
      loadTickets();
    } catch (e) {
      setErr(errText(e, 'Could not update this chat.'));
    } finally {
      setBusy(false);
    }
  };

  const newChat = () => {
    seq.current = 1;
    draft.current = { category: '', orderRef: '', topic: '', notes: [] };
    setStep('chat');
    setMsgs([greeting()]);
    setView('bot');
    setErr(null);
  };

  const lastBot = useMemo(() => [...msgs].reverse().find((m) => m.from === 'bot'), [msgs]);
  const unread = (tickets || []).filter((t) => t.status === 'answered').length;
  const closed = view === 'thread' && thread?.status === 'closed';

  /* ---------- render ---------- */
  return (
    <div
      className={`flex flex-col overflow-hidden border border-zinc-200 bg-[#FAFAFA] text-[#09090B] dark:border-white/10 dark:bg-[#0B0B0D] dark:text-white ${
        inline ? 'h-[36rem] max-h-[75vh] rounded-3xl' : 'h-full rounded-3xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.45)]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center gap-3 bg-brand px-4 py-3.5 text-white dark:bg-brand dark:text-white">
        {view !== 'bot' ? (
          <button type="button" onClick={() => (view === 'thread' ? setView('list') : newChat())} aria-label="Back" className="-ml-1 rounded-lg p-1.5 active:scale-95">
            <ArrowLeft className="h-4 w-4" />
          </button>
        ) : null}
        <div className="relative shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 dark:bg-black/10">
            <Headphones className="h-4 w-4" />
          </span>
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#09090B] bg-emerald-400 dark:border-[#E4E4E7]" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">
            {view === 'thread' && thread ? thread.subject : view === 'list' ? 'Your chats' : 'Xavierstore Support'}
          </p>
          <p className="truncate text-[11px] opacity-70">
            {view === 'thread' && thread ? `${thread.ref} · ${STATUS_LABEL[thread.status]}` : view === 'list' ? 'Conversations with our team' : 'Assistant · Team replies within hours'}
          </p>
        </div>
        {view === 'bot' && (
          <button type="button" onClick={() => setView('list')} className="relative rounded-lg px-2 py-1.5 text-[11px] font-bold active:scale-95" aria-label="Your chats">
            <MessageCircle className="h-4 w-4" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-bold text-white">{unread}</span>}
          </button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close chat" className="rounded-lg p-1.5 active:scale-95">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Body */}
      <div ref={scroller} className="flex-1 space-y-2.5 overflow-y-auto p-3.5 [scrollbar-width:thin]">
        {view === 'list' && (
          <>
            <button type="button" onClick={newChat} className="flex w-full items-center gap-3 rounded-2xl bg-brand p-3.5 text-left text-white active:scale-[0.99] dark:bg-brand dark:text-white">
              <Plus className="h-4 w-4" />
              <span className="flex-1 text-sm font-bold">New chat</span>
              <ChevronRight className="h-4 w-4 opacity-60" />
            </button>
            {tickets === null ? (
              <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-zinc-400" />
            ) : tickets.length === 0 ? (
              <p className="py-10 text-center text-xs text-zinc-500">No conversations with our team yet.</p>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { setThreadId(t.id); setView('thread'); }}
                  className="flex w-full items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-3 text-left active:scale-[0.99] dark:border-white/10 dark:bg-[#111113]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 dark:bg-white/[0.06]">
                    <Headphones className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{t.subject}</span>
                    <span className="block truncate text-[11px] text-zinc-500 dark:text-zinc-400">{t.ref} · {day(t.updatedAt)}</span>
                  </span>
                  {t.status === 'answered' ? (
                    <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">New reply</span>
                  ) : t.status === 'closed' ? (
                    <CheckCircle2 className="h-4 w-4 text-zinc-400" />
                  ) : (
                    <span className="text-[10px] font-semibold text-zinc-400">Waiting</span>
                  )}
                </button>
              ))
            )}
          </>
        )}

        {view === 'bot' && (
          <>
            {msgs.map((m) => (
              <React.Fragment key={m.id}>
                <Bubble mine={m.from === 'me'}>{m.text}</Bubble>
                {m === lastBot && m.chips && m.chips.length > 0 && !typing && (
                  <div className="flex flex-wrap gap-1.5 pl-1">
                    {m.chips.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onChip(c)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold active:scale-95 ${
                          c.id === 'human'
                            ? 'border-brand bg-brand text-white dark:border-brand dark:bg-brand dark:text-white'
                            : 'border-zinc-300 bg-white text-zinc-700 dark:border-white/15 dark:bg-[#111113] dark:text-zinc-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </React.Fragment>
            ))}
            {typing && <Typing />}
          </>
        )}

        {view === 'thread' && (
          <>
            {!thread && !err && <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-zinc-400" />}
            {thread && (
              <p className="pb-1 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Started {day(thread.createdAt)}
              </p>
            )}
            {thread?.messages.map((m) => (
              <Bubble key={m.id} mine={m.sender === 'user'} label={m.sender === 'support' ? 'Support team' : undefined} meta={time(m.createdAt)}>
                {m.body}
              </Bubble>
            ))}
            {thread && thread.status === 'open' && (
              <p className="pt-1 text-center text-[11px] text-zinc-400">Our team will reply here. You'll also get an email.</p>
            )}
            {closed && (
              <div className="pt-2 text-center">
                <p className="text-[11px] text-zinc-400">This chat is marked as solved.</p>
                <button type="button" onClick={newChat} className="mt-2 rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-semibold active:scale-95 dark:border-white/15">
                  Start a new chat
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {err && <p className="mx-3.5 mb-2 rounded-xl border border-rose-200 px-3 py-2 text-[11px] text-rose-600 dark:border-rose-500/30 dark:text-rose-400">{err}</p>}

      {/* Composer */}
      {view !== 'list' && !closed && (
        <div className="border-t border-zinc-200 bg-white p-2.5 dark:border-white/10 dark:bg-[#111113]">
          {view === 'thread' && thread && (
            <div className="mb-2 flex items-center justify-between px-1 text-[11px]">
              <span className="flex items-center gap-1 text-zinc-400"><Lock className="h-3 w-3" /> We never ask for your password, PIN or OTP</span>
              {confirmSolved ? (
                <span className="flex items-center gap-2">
                  <button type="button" onClick={markSolved} disabled={busy} className="font-bold text-zinc-900 dark:text-white">Yes, solved</button>
                  <button type="button" onClick={() => setConfirmSolved(false)} className="text-zinc-400">No</button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmSolved(true)} className="font-bold text-zinc-600 dark:text-zinc-300">Mark as solved</button>
              )}
            </div>
          )}
          <form onSubmit={submit} className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
              }}
              rows={1}
              maxLength={2000}
              placeholder={
                view === 'thread' ? 'Message our team…' : step === 'orderRef' ? 'Paste the order reference…' : step === 'detail' ? 'Describe what happened…' : 'Type your question…'
              }
              className="max-h-28 min-h-[42px] flex-1 resize-none rounded-2xl border border-zinc-200 bg-[#FAFAFA] px-3.5 py-2.5 text-[13px] outline-none focus:border-zinc-400 dark:border-white/10 dark:bg-[#0B0B0D] dark:focus:border-brand"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy || typing || step === 'sending'}
              aria-label="Send"
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-2xl bg-brand text-white active:scale-95 disabled:opacity-30 dark:bg-brand dark:text-white"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Floating launcher                                                    */
/* ------------------------------------------------------------------ */

export const SupportChatWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const { pathname } = useLocation();

  // Keep the badge fresh while the window is closed.
  useEffect(() => {
    if (open) return;
    const check = () =>
      supportService
        .tickets()
        .then((r) => setUnread((r.data?.tickets || []).filter((t: Ticket) => t.status === 'answered').length))
        .catch(() => {});
    check();
    const t = window.setInterval(check, 60000);
    return () => window.clearInterval(t);
  }, [open]);

  useEffect(() => {
    const openIt = () => setOpen(true);
    window.addEventListener('logtek:open-support', openIt);
    return () => window.removeEventListener('logtek:open-support', openIt);
  }, []);

  // The Support page already shows the chat inline.
  if (pathname.startsWith('/dashboard/support')) return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            style={{ transformOrigin: 'bottom right' }}
            className="fixed inset-x-2 bottom-2 top-[calc(env(safe-area-inset-top)+0.5rem)] z-[60] sm:inset-x-auto sm:right-5 sm:top-auto sm:bottom-24 sm:h-[min(38rem,calc(100vh-8rem))] sm:w-[24rem]"
          >
            <SupportChat onClose={() => setOpen(false)} onUnread={setUnread} />
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close support chat' : 'Open support chat'}
        className={`fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] z-[61] h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_12px_30px_-8px_rgba(0,0,0,0.5)] active:scale-95 dark:bg-brand dark:text-white md:bottom-5 sm:right-5 ${
          open ? 'hidden sm:flex' : 'flex'
        }`}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 px-1 text-[10px] font-bold text-white dark:border-[#09090B]">
            {unread}
          </span>
        )}
      </button>
    </>
  );
};

export default SupportChatWidget;
