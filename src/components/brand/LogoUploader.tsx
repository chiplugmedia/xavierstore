import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2, Loader2, Sun, Moon, CheckCircle2, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { brandingService, logoUrl, type BrandAssetMode } from '../../services/api';
import { setBrandingVersions, useBranding, DEFAULT_ICON } from './BrandLogo';

/* Admin → Settings → Branding: upload the light and dark mode logos */

const MB = 1024 * 1024;
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ICON_TYPES = [...LOGO_TYPES, 'image/gif'];

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read the file.'));
    r.readAsDataURL(file);
  });

const Slot: React.FC<{ mode: BrandAssetMode; version: number | null; onMsg: (m: { tone: 'ok' | 'err'; text: string }) => void }> = ({ mode, version, onMsg }) => {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'up' | 'rm' | null>(null);
  const dark = mode.endsWith('dark');
  const isIcon = mode.startsWith('icon_');
  const Icon = dark ? Moon : Sun;
  const max = isIcon ? 3 * MB : MB;
  const types = isIcon ? ICON_TYPES : LOGO_TYPES;
  const what = isIcon ? 'icon' : 'logo';

  const pick = async (file?: File) => {
    if (!file) return;
    if (!types.includes(file.type)) return onMsg({ tone: 'err', text: isIcon ? 'Use a PNG, JPG, WEBP or GIF image.' : 'Use a PNG, JPG or WEBP image.' });
    if (file.size > max) return onMsg({ tone: 'err', text: `The image is too large (max ${max / MB} MB).` });
    setBusy('up');
    try {
      const res = await brandingService.upload(mode, await readAsDataUrl(file));
      setBrandingVersions(res.data?.logo);
      onMsg({ tone: 'ok', text: res.data?.message || `${isIcon ? 'Icon' : 'Logo'} updated.` });
    } catch (e: any) {
      onMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || 'Upload failed.' });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = '';
    }
  };

  const remove = async () => {
    setBusy('rm');
    try {
      const res = await brandingService.remove(mode);
      setBrandingVersions(res.data?.logo);
      onMsg({ tone: 'ok', text: res.data?.message || `${isIcon ? 'Icon' : 'Logo'} removed.` });
    } catch (e: any) {
      onMsg({ tone: 'err', text: e?.response?.data?.error || e?.message || `Could not remove the ${what}.` });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        <Icon className="h-3.5 w-3.5" /> {dark ? 'Dark' : 'Light'} mode {what}
      </p>
      {/* preview on the background it will be shown on */}
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={!!busy}
        className={`relative flex ${isIcon ? 'h-36' : 'h-28'} w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-4 ${
          dark ? 'border-white/15 bg-[#09090B]' : 'border-zinc-300 bg-white'
        }`}
      >
        {version ? (
          <img src={logoUrl(mode, version)} alt={`${mode} ${what}`} className="max-h-full max-w-full object-contain" />
        ) : isIcon ? (
          <span className={`flex flex-col items-center gap-2 text-[11px] font-semibold ${dark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            <img src={dark ? DEFAULT_ICON.dark : DEFAULT_ICON.light} alt="" className="h-20 w-20 object-contain opacity-60" />
            Default icon — tap to upload yours
          </span>
        ) : (
          <span className={`flex flex-col items-center gap-1 text-xs font-semibold ${dark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            <ImageIcon className="h-6 w-6" /> No logo yet — tap to upload
          </span>
        )}
        {busy === 'up' && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </span>
        )}
      </button>
      <input ref={input} type="file" accept={types.join(',')} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={!!busy}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-xs font-bold text-white active:scale-[0.98] disabled:opacity-50 dark:bg-brand dark:text-white"
        >
          <ImagePlus className="h-4 w-4" /> {version ? 'Replace' : 'Upload'}
        </button>
        {version && (
          <button
            type="button"
            onClick={remove}
            disabled={!!busy}
            aria-label={`Remove ${what}`}
            className="flex items-center justify-center rounded-xl border border-zinc-200 px-3 text-zinc-600 active:scale-95 disabled:opacity-50 dark:border-white/10 dark:text-zinc-300"
          >
            {busy === 'rm' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
};

export const LogoUploader: React.FC = () => {
  const v = useBranding();
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#111113]">
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:bg-brand dark:text-white">
          <ImageIcon className="h-4 w-4" />
        </div>
        <h5 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Branding · Logo &amp; Icon</h5>
      </div>
      <p className="mb-5 text-xs text-zinc-500 dark:text-zinc-400">
        Shown on the website, login pages, user dashboard and admin. Use a transparent PNG or WEBP, max 1 MB. Without a dark logo, the light one is used.
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        <Slot mode="light" version={v?.light ?? null} onMsg={setMsg} />
        <Slot mode="dark" version={v?.dark ?? null} onMsg={setMsg} />
      </div>

      <div className="mt-6 border-t border-zinc-100 pt-5 dark:border-white/5">
        <h6 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">Icon (square mark)</h6>
        <p className="mb-4 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Shown on the loading screen and as the browser-tab icon. Use a square PNG (512×512 or larger), max 3 MB — animated PNG or GIF also works.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Slot mode="icon_light" version={v?.icon_light ?? null} onMsg={setMsg} />
          <Slot mode="icon_dark" version={v?.icon_dark ?? null} onMsg={setMsg} />
        </div>
      </div>
      {msg && (
        <p
          className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
            msg.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.tone === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {msg.text}
        </p>
      )}
    </div>
  );
};

export default LogoUploader;
