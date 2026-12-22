import React, { useEffect, useState } from 'react';
import { brandingService, logoUrl } from '../../services/api';

/* ------------------------------------------------------------------ */
/* Site logo: the images uploaded in Admin → Settings → Branding       */
/* (one for light mode, one for dark). Falls back to the wordmark.     */
/* ------------------------------------------------------------------ */

export type Versions = { light: number | null; dark: number | null; icon_light?: number | null; icon_dark?: number | null };
const EMPTY: Versions = { light: null, dark: null, icon_light: null, icon_dark: null };

let cache: Versions | null = null;
let pending: Promise<Versions> | null = null;
const listeners = new Set<(v: Versions) => void>();

/** Built-in "Xs" mark, used until an admin uploads an icon */
export const DEFAULT_ICON = { light: '/brand/xavierstore-mark-light-192.png', dark: '/brand/xavierstore-mark-dark-192.png' };

/** Icon URLs for light and dark mode (dark falls back to light, then to the default mark) */
export const iconUrls = (v: Versions | null) => {
  const light = v?.icon_light ? logoUrl('icon_light', v.icon_light) : null;
  const dark = v?.icon_dark ? logoUrl('icon_dark', v.icon_dark) : light;
  return { light: light || DEFAULT_ICON.light, dark: dark || DEFAULT_ICON.dark, custom: !!(light || dark) };
};

/** Point the browser-tab icon at the uploaded icon (if any) */
const applyFavicon = (v: Versions) => {
  if (typeof document === 'undefined') return;
  const u = iconUrls(v);
  if (!u.custom) return; // keep the static favicon from index.html
  const href = u.dark; // tabs are usually on a dark/neutral bar
  document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((l) => {
    l.href = href;
    l.removeAttribute('type');
  });
};

/* ------------------------------------------------------------------ */
/* Site name: Admin → Settings → Site Settings. Remembered locally so  */
/* the right name shows instantly on the next visit.                   */
/* ------------------------------------------------------------------ */
export const DEFAULT_SITE_NAME = 'Xavierstore';
const SITE_KEY = 'site_name';
/** Old names still saved in the database or the browser count as "not set" */
const cleanName = (n: unknown) => {
  const s = String(n || '').trim();
  return !s || /^(trendeve|emmmar motors|logtek)/i.test(s) ? DEFAULT_SITE_NAME : s;
};
const readStoredName = () => {
  try {
    return cleanName(typeof localStorage !== 'undefined' && localStorage.getItem(SITE_KEY));
  } catch {
    return DEFAULT_SITE_NAME;
  }
};
let siteName = readStoredName();
let siteFetched = false;
let pageTitle: string | null = null;
const siteListeners = new Set<(n: string) => void>();

const applyTitle = () => {
  if (typeof document === 'undefined') return;
  document.title = pageTitle ? `${pageTitle} | ${siteName}` : document.title.replace(/Xavierstore|Trendeve|Emmmar Motors/g, siteName);
};

/** Set the browser-tab title as "<page> | <site name>" (updates if the name changes) */
export const setPageTitle = (page: string) => {
  pageTitle = page;
  applyTitle();
};

/** Update the site name everywhere (call after saving Site Settings) */
export const setSiteName = (name: unknown) => {
  const next = cleanName(name);
  if (next === siteName) return;
  siteName = next;
  try {
    localStorage.setItem(SITE_KEY, next);
  } catch {
    /* private mode */
  }
  siteListeners.forEach((fn) => fn(next));
  applyTitle();
};

/** The site name from Admin → Settings (defaults to "Xavierstore") */
export const useSiteName = (): string => {
  const [n, setN] = useState(siteName);
  useEffect(() => {
    siteListeners.add(setN);
    setN(siteName);
    if (!siteFetched) fetchVersions();
    return () => {
      siteListeners.delete(setN);
    };
  }, []);
  return n;
};

/** Swap the old hard-coded name inside a piece of text for the current site name */
export const withSiteName = (text: string, name: string) => (name === DEFAULT_SITE_NAME ? text : text.replace(/Xavierstore/g, name));

/** "Xavierstore" → ["Log", "tek"]; "Acme Hub" → ["Acme", " Hub"] — the second part is drawn in blue */
export const splitSiteName = (name: string): [string, string] => {
  const sp = name.indexOf(' ');
  if (sp > 0) return [name.slice(0, sp), name.slice(sp)];
  // "Xavierstore" → ["Xavier", "store"]
  if (/.store$/i.test(name)) return [name.slice(0, -5), name.slice(-5)];
  if (name.length <= 4) return [name, ''];
  return [name.slice(0, name.length - 3), name.slice(-3)];
};

const publish = (v: Versions) => {
  cache = v;
  listeners.forEach((fn) => fn(v));
  applyFavicon(v);
};

const fetchVersions = () => {
  if (!pending) {
    pending = brandingService
      .get()
      .then((res) => {
        siteFetched = true;
        if (res.data?.site?.name) setSiteName(res.data.site.name);
        return { ...EMPTY, ...(res.data?.logo || {}) } as Versions;
      })
      .catch(() => {
        siteFetched = true;
        return EMPTY;
      })
      .then((v) => {
        publish(v);
        return v;
      });
  }
  return pending;
};

/** Call after an admin uploads/removes a logo so every BrandLogo updates */
export const setBrandingVersions = (v: Versions) => {
  const full = { ...EMPTY, ...(v || {}) };
  pending = Promise.resolve(full);
  publish(full);
};

/** The square icon mark (uploaded, or the built-in "Xs" mark), light + dark */
export const BrandIcon: React.FC<{ className?: string }> = ({ className = 'h-10 w-10' }) => {
  const v = useBranding();
  const site = useSiteName();
  const u = iconUrls(v);
  return (
    <>
      <img src={u.light} alt={site} className={`${className} block object-contain dark:hidden`} draggable={false} />
      <img src={u.dark} alt={site} className={`${className} hidden object-contain dark:block`} draggable={false} />
    </>
  );
};

export const useBranding = (): Versions | null => {
  const [v, setV] = useState<Versions | null>(cache);
  useEffect(() => {
    listeners.add(setV);
    if (!cache) fetchVersions();
    return () => {
      listeners.delete(setV);
    };
  }, []);
  return v;
};

const Wordmark: React.FC<{ className?: string; size: string; onBrand?: boolean }> = ({ className = '', size, onBrand = false }) => {
  const [a, b] = splitSiteName(useSiteName());
  return (
    <span className={`select-none font-brand font-normal tracking-tight whitespace-nowrap ${onBrand ? 'text-white' : 'text-[#09090B] dark:text-white'} ${size} ${className}`}>
      {a}
      {b && <span className={onBrand ? 'text-white/75' : 'text-brand dark:text-brand'}>{b}</span>}
    </span>
  );
};

interface Props {
  /** height classes for the image, e.g. "h-9" */
  imgClassName?: string;
  /** text size for the wordmark fallback, e.g. "text-xl" */
  wordmarkSize?: string;
  className?: string;
  /** sitting on a brand-blue surface: white wordmark, light (dark-mode) logo image in both themes */
  onBrand?: boolean;
}

export const BrandLogo: React.FC<Props> = ({ imgClassName = 'h-9', wordmarkSize = 'text-xl', className = '', onBrand = false }) => {
  const v = useBranding();
  const site = useSiteName();
  const [broken, setBroken] = useState<{ light?: boolean; dark?: boolean }>({});

  // still loading: keep the space so the layout doesn't jump
  if (!v) return <span className={`inline-block w-28 ${imgClassName} ${className}`} aria-hidden />;

  const light = v.light && !broken.light ? logoUrl('light', v.light) : null;
  // dark falls back to the light image, then to the wordmark
  const dark = v.dark && !broken.dark ? logoUrl('dark', v.dark) : light;
  const img = `w-auto max-w-[180px] object-contain ${imgClassName}`;

  if (onBrand) {
    return (
      <span className={`inline-flex items-center ${className}`}>
        {dark ? (
          <img src={dark} alt={site} className={img} onError={() => setBroken((b) => ({ ...b, dark: true }))} />
        ) : (
          <Wordmark size={wordmarkSize} onBrand />
        )}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center ${className}`}>
      {light ? (
        <img src={light} alt={site} className={`${img} block dark:hidden`} onError={() => setBroken((b) => ({ ...b, light: true }))} />
      ) : (
        <Wordmark size={wordmarkSize} className="block dark:hidden" />
      )}
      {dark ? (
        <img src={dark} alt={site} className={`${img} hidden dark:block`} onError={() => setBroken((b) => ({ ...b, dark: true }))} />
      ) : (
        <Wordmark size={wordmarkSize} className="hidden dark:block" />
      )}
    </span>
  );
};

export default BrandLogo;
