import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, AudioLines, CheckCircle2, Copy, Download, FileAudio, Loader2, Mic, Pause, Play, Star, Upload } from 'lucide-react';
import { voiceNoteService } from '../../services/api';

/**
 * Dashboard → Voice Notes
 *  - Text → voice: pick a voice, type, pay → MP3 (and OGG for WhatsApp voice notes).
 *  - Voice → text: upload audio → transcript. A hold is taken and the unused part returned.
 */

type Voice = { id: string; name: string; category: string };
type Catalog = { enabled: boolean; voices: Voice[]; maxChars?: number; charsPerSecond?: number; nairaPerSecond?: number; minPrice?: number; transcribeHold?: number };

const naira = (n: number) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const errText = (e: any, fb: string) => e?.response?.data?.error || e?.message || fb;
const card = 'rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#111113]';
const input =
  'w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-brand dark:border-white/10 dark:bg-white/[0.03] dark:text-white';
const ghost = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:text-zinc-200';
const sub = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-500';

const LANGS: [string, string][] = [
  ['', 'Auto / voice default'],
  ['en', 'English'],
  ['fr', 'French'],
  ['es', 'Spanish'],
  ['pt', 'Portuguese'],
  ['de', 'German'],
  ['it', 'Italian'],
  ['ar', 'Arabic'],
  ['hi', 'Hindi'],
  ['zh', 'Chinese'],
];

export const VoiceNotes: React.FC = () => {
  const [cat, setCat] = useState<Catalog | null>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [loadErr, setLoadErr] = useState('');
  const [tab, setTab] = useState<'tts' | 'stt'>('tts');

  const [voiceId, setVoiceId] = useState('');
  const [language, setLanguage] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // audio player
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urls = useRef<Record<number, string>>({});
  const [playing, setPlaying] = useState<number | null>(null);

  // rating
  const [rateFor, setRateFor] = useState<number | null>(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');

  const load = useCallback(
    () =>
      voiceNoteService
        .get()
        .then((r) => {
          const d = r.data || {};
          setCat({ enabled: !!d.enabled, voices: d.voices || [], maxChars: d.maxChars, charsPerSecond: d.charsPerSecond, nairaPerSecond: d.nairaPerSecond, minPrice: d.minPrice, transcribeHold: d.transcribeHold });
          setNotes(d.notes || []);
          setVoiceId((cur) => cur || d.voices?.[0]?.id || '');
        })
        .catch((e) => setLoadErr(errText(e, 'Could not load voice notes.'))),
    []
  );

  useEffect(() => {
    load();
    const held = urls.current;
    return () => {
      audioRef.current?.pause();
      Object.values(held).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [load]);

  const byCategory = useMemo(() => {
    const m = new Map<string, Voice[]>();
    for (const v of cat?.voices || []) m.set(v.category, [...(m.get(v.category) || []), v]);
    return [...m.entries()];
  }, [cat]);

  const price = useMemo(() => {
    if (!cat?.enabled || !text.trim()) return 0;
    const secs = text.trim().length / (cat.charsPerSecond || 15);
    return Math.max(cat.minPrice || 0, Math.ceil(secs * (cat.nairaPerSecond || 0)));
  }, [cat, text]);
  const estSeconds = cat?.charsPerSecond ? Math.max(1, Math.round(text.trim().length / cat.charsPerSecond)) : 0;
  const tooLong = !!cat?.maxChars && text.length > cat.maxChars;

  const create = async () => {
    setBusy('create');
    setMsg(null);
    try {
      const r = await voiceNoteService.create({ text: text.trim(), voiceId, language: language || undefined, price });
      setMsg({ tone: 'ok', text: r.data?.message || 'Your voice note is ready.' });
      setText('');
      await load();
      if (r.data?.note?.id) play(r.data.note.id);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not make the voice note.') });
    } finally {
      setBusy(null);
    }
  };

  const runTranscribe = async () => {
    if (!file) return;
    setBusy('stt');
    setMsg(null);
    try {
      const f = new FormData();
      f.set('audio', file);
      if (language) f.set('language', language);
      const r = await voiceNoteService.transcribe(f);
      setMsg({ tone: 'ok', text: `Done. You paid ${naira(r.data?.note?.amount || 0)}; the rest of the hold is back in your wallet.` });
      setFile(null);
      await load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not transcribe the audio.') });
    } finally {
      setBusy(null);
    }
  };

  const blobUrl = async (id: number) => {
    if (urls.current[id]) return urls.current[id];
    const r = await voiceNoteService.audio(id, 'mp3');
    const u = URL.createObjectURL(r.data as Blob);
    urls.current[id] = u;
    return u;
  };

  const play = async (id: number) => {
    if (playing === id) {
      audioRef.current?.pause();
      setPlaying(null);
      return;
    }
    try {
      setBusy(`p${id}`);
      const u = await blobUrl(id);
      audioRef.current?.pause();
      const a = new Audio(u);
      audioRef.current = a;
      a.onended = () => setPlaying(null);
      await a.play();
      setPlaying(id);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not play this voice note.') });
    } finally {
      setBusy(null);
    }
  };

  const download = async (id: number, ref: string, format: 'mp3' | 'ogg') => {
    try {
      setBusy(`d${id}${format}`);
      const r = await voiceNoteService.audio(id, format);
      const u = URL.createObjectURL(r.data as Blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `${ref}.${format}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 5000);
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not download.') });
    } finally {
      setBusy(null);
    }
  };

  const sendRating = async (id: number) => {
    setBusy(`r${id}`);
    try {
      await voiceNoteService.review(id, stars, comment.trim());
      setRateFor(null);
      setStars(0);
      setComment('');
      await load();
    } catch (e) {
      setMsg({ tone: 'err', text: errText(e, 'Could not send the rating.') });
    } finally {
      setBusy(null);
    }
  };

  const note = msg && (
    <p
      className={`mt-3 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
        msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
      }`}
    >
      {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {msg.text}
      {/insufficient/i.test(msg.text) && (
        <Link to="/dashboard/deposit" className="ml-auto underline">
          Fund wallet
        </Link>
      )}
    </p>
  );

  return (
    <div className="space-y-6 px-4 pb-10 pt-4 sm:px-6 lg:px-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
          <AudioLines className="h-6 w-6 text-brand" /> Voice Notes
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Turn text into a natural voice note, or turn a voice note into text. Paid from your wallet by length.</p>
      </div>

      <div className={card}>
        {loadErr ? (
          <p className="text-sm text-rose-500">{loadErr}</p>
        ) : !cat ? (
          <p className="flex items-center gap-2 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </p>
        ) : !cat.enabled ? (
          <p className="rounded-2xl bg-zinc-50 p-6 text-center text-sm text-zinc-500 dark:bg-white/[0.03]">Voice notes are coming soon.</p>
        ) : (
          <>
            <div className="mb-5 inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-white/[0.05]">
              {(
                [
                  ['tts', 'Text → Voice', AudioLines],
                  ['stt', 'Voice → Text', Mic],
                ] as const
              ).map(([k, l, Icon]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setTab(k);
                    setMsg(null);
                  }}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold ${tab === k ? 'bg-white text-zinc-900 shadow-sm dark:bg-white/10 dark:text-white' : 'text-zinc-500'}`}
                >
                  <Icon className="h-4 w-4" /> {l}
                </button>
              ))}
            </div>

            {tab === 'tts' ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className={sub}>Voice</span>
                    <select value={voiceId} onChange={(e) => setVoiceId(e.target.value)} className={input} disabled={!!busy}>
                      {byCategory.map(([c, vs]) => (
                        <optgroup key={c} label={c}>
                          {vs.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className={sub}>Language</span>
                    <select value={language} onChange={(e) => setLanguage(e.target.value)} className={input} disabled={!!busy}>
                      {LANGS.map(([c, n]) => (
                        <option key={c} value={c}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block">
                  <span className={sub}>Text</span>
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={6}
                    placeholder="e.g. Hello! Your package is out for delivery and should arrive today."
                    className={input}
                    disabled={!!busy}
                  />
                  <span className={`mt-1 block text-right text-[11px] ${tooLong ? 'font-bold text-rose-500' : 'text-zinc-500'}`}>
                    {text.length.toLocaleString()} / {(cat.maxChars || 5000).toLocaleString()} characters{text.trim() ? ` · about ${estSeconds}s of audio` : ''}
                  </span>
                </label>
                <div className="flex items-center justify-between rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.03]">
                  <span className="text-sm text-zinc-600 dark:text-zinc-300">Price</span>
                  <span className="text-xl font-black text-zinc-900 dark:text-white">{text.trim() ? naira(price) : '—'}</span>
                </div>
                {note}
                <button
                  type="button"
                  onClick={create}
                  disabled={!voiceId || !text.trim() || tooLong || !!busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-black text-white active:scale-[0.98] disabled:opacity-40"
                >
                  {busy === 'create' && <Loader2 className="h-4 w-4 animate-spin" />} {text.trim() ? `Make voice note · ${naira(price)}` : 'Type your text'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <label className={`${ghost} w-full cursor-pointer py-6 text-sm`}>
                  <Upload className="h-5 w-5" />
                  {file ? `${file.name} (${(file.size / 1048576).toFixed(1)} MB)` : 'Choose an audio file (OGG, MP3, M4A, WAV · up to 10 MB)'}
                  <input
                    type="file"
                    accept="audio/*,.ogg,.opus,.mp3,.m4a,.wav,.webm"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      if (f && f.size > 10 * 1024 * 1024) {
                        setMsg({ tone: 'err', text: 'The audio must be smaller than 10 MB.' });
                        return;
                      }
                      setMsg(null);
                      setFile(f);
                    }}
                  />
                </label>
                <label className="block">
                  <span className={sub}>Spoken language</span>
                  <select value={language} onChange={(e) => setLanguage(e.target.value)} className={input} disabled={!!busy}>
                    {LANGS.map(([c, n]) => (
                      <option key={c} value={c}>
                        {c ? n : 'Detect automatically'}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-xs text-zinc-500">
                  You pay by length (minimum {naira(cat.minPrice || 0)}). We hold {naira(cat.transcribeHold || 0)} while it runs and return the unused part straight away.
                </p>
                {note}
                <button
                  type="button"
                  onClick={runTranscribe}
                  disabled={!file || !!busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-black text-white active:scale-[0.98] disabled:opacity-40"
                >
                  {busy === 'stt' && <Loader2 className="h-4 w-4 animate-spin" />} Convert to text
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {notes.length > 0 && (
        <div className={card}>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">My voice notes</h2>
          <ul className="divide-y divide-zinc-100 dark:divide-white/5">
            {notes.map((n) => (
              <li key={n.id} className="py-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    {n.kind === 'stt' ? <FileAudio className="h-5 w-5" /> : <AudioLines className="h-5 w-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-zinc-500">
                      {n.ref} · {n.kind === 'stt' ? 'Voice → text' : n.voiceName} · {n.seconds ? `${Math.round(n.seconds)}s · ` : ''}
                      {naira(n.amount)} · {new Date(n.createdAt).toLocaleString()}
                    </p>
                    <p className="mt-0.5 line-clamp-3 whitespace-pre-wrap text-sm text-zinc-800 dark:text-zinc-200">{n.text || (n.status === 'ready' ? '' : '…')}</p>
                    {n.refunded ? (
                      <p className="mt-1 text-xs font-semibold text-zinc-500">Could not be made · {naira(n.refundAmount)} refunded</p>
                    ) : n.status === 'review' ? (
                      <p className="mt-1 text-xs font-semibold text-amber-600 dark:text-amber-400">Being checked. If it didn’t go through you’ll be refunded.</p>
                    ) : null}
                    {n.status === 'ready' && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {n.kind === 'tts' && n.hasMp3 && (
                          <>
                            <button type="button" onClick={() => play(n.id)} disabled={busy === `p${n.id}`} className={ghost}>
                              {busy === `p${n.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : playing === n.id ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                              {playing === n.id ? 'Pause' : 'Play'}
                            </button>
                            <button type="button" onClick={() => download(n.id, n.ref, 'mp3')} className={ghost}>
                              <Download className="h-3.5 w-3.5" /> MP3
                            </button>
                          </>
                        )}
                        {n.kind === 'tts' && n.hasOgg && (
                          <button type="button" onClick={() => download(n.id, n.ref, 'ogg')} className={ghost} title="Send as a WhatsApp voice note">
                            <Download className="h-3.5 w-3.5" /> OGG (WhatsApp)
                          </button>
                        )}
                        {n.kind === 'stt' && n.text && (
                          <button type="button" onClick={() => navigator.clipboard?.writeText(n.text).catch(() => {})} className={ghost}>
                            <Copy className="h-3.5 w-3.5" /> Copy text
                          </button>
                        )}
                        {n.canReview && rateFor !== n.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setRateFor(n.id);
                              setStars(0);
                              setComment('');
                            }}
                            className={ghost}
                          >
                            <Star className="h-3.5 w-3.5" /> Rate voice
                          </button>
                        )}
                        {n.review && (
                          <span className="inline-flex items-center gap-0.5 px-1 text-xs text-amber-500">
                            {Array.from({ length: n.review.stars }, (_, i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </span>
                        )}
                      </div>
                    )}
                    {rateFor === n.id && (
                      <div className="mt-2 space-y-2 rounded-2xl bg-zinc-50 p-3 dark:bg-white/[0.03]">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button key={s} type="button" onClick={() => setStars(s)} aria-label={`${s} star${s > 1 ? 's' : ''}`} className="text-amber-500">
                              <Star className={`h-6 w-6 ${s <= stars ? 'fill-current' : ''}`} />
                            </button>
                          ))}
                        </div>
                        <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} placeholder="Comment (optional)" className={input} />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setRateFor(null)} className={ghost}>
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={!stars || busy === `r${n.id}`}
                            onClick={() => sendRating(n.id)}
                            className="flex-1 rounded-xl bg-brand py-2 text-xs font-black text-white disabled:opacity-40"
                          >
                            Send rating
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default VoiceNotes;
