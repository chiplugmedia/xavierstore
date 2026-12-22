import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Per-page <title>, description, canonical and Open Graph tags for the single-page app.
 * Google renders JavaScript, so these are what it indexes for each URL.
 * Private areas (dashboard, admin) are marked noindex.
 */

const ORIGIN = 'https://xavierstoree.com';
const SITE = 'Xavierstore';

type Seo = { title: string; description: string; index?: boolean };

const DEFAULT: Seo = {
  title: `${SITE} — Buy Followers, Social Media Accounts, Virtual Numbers & Pay Bills in Nigeria`,
  description:
    'Grow Instagram, TikTok, YouTube and Facebook with followers, likes and views, buy ready-made social media accounts, get virtual numbers for OTP, and pay airtime, data, electricity and TV bills from one wallet.',
};

const PAGES: Record<string, Seo> = {
  '/': DEFAULT,
  '/about': {
    title: `About Us — ${SITE}`,
    description: 'Who we are: Xavierstore helps creators and businesses in Nigeria grow on social media, buy accounts and numbers, and pay bills quickly and safely.',
  },
  '/services': {
    title: `All Services & Prices — ${SITE}`,
    description: 'See live prices for followers, likes and views, ready-made social accounts, virtual OTP numbers and bill payments on Xavierstore.',
  },
  '/services/boost': {
    title: `Buy Followers, Likes & Views — Instagram, TikTok, YouTube | ${SITE}`,
    description: 'Cheap Instagram followers, TikTok likes and views, YouTube views, Facebook and X engagement. Paste your link and get delivery in minutes. Live prices in naira.',
  },
  '/services/accounts': {
    title: `Buy Social Media Accounts — Facebook, Instagram, TikTok, Gmail | ${SITE}`,
    description: 'Buy ready-made, verified social media accounts. Facebook, Instagram, TikTok, Twitter/X, Gmail and more, delivered instantly after payment.',
  },
  '/services/numbers': {
    title: `Virtual Phone Numbers for OTP & SMS Verification | ${SITE}`,
    description: 'Get a virtual number to receive OTP and SMS codes for WhatsApp, Telegram, Google, Facebook and hundreds of other apps. Many countries, instant delivery.',
  },
  '/services/bills': {
    title: `Buy Airtime, Data, Electricity Token & DStv/GOtv | ${SITE}`,
    description: 'Cheap MTN, Glo, Airtel and 9mobile airtime and data, prepaid electricity tokens, DStv, GOtv and StarTimes subscriptions, exam PINs and betting top-ups.',
  },
  '/terms': { title: `Terms of Service — ${SITE}`, description: 'The terms for using Xavierstore services.' },
  '/privacy': { title: `Privacy Policy — ${SITE}`, description: 'How Xavierstore collects, uses and protects your personal data.' },
  '/login': { title: `Log In — ${SITE}`, description: 'Log in to your Xavierstore account to fund your wallet and place orders.' },
  '/register': {
    title: `Create an Account — ${SITE}`,
    description: 'Sign up free on Xavierstore and start boosting your socials, buying accounts and numbers, and paying bills in minutes.',
  },
  '/forgot-password': { title: `Reset Password — ${SITE}`, description: 'Reset your Xavierstore password.', index: false },
};

const PRIVATE = /^\/(admin|dashboard|app|verify|reset-password|delete|demo)(\/|$)/;

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

export const RouteSeo: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/';
    const known = PAGES[path];
    const seo = known || DEFAULT;
    const index = !PRIVATE.test(path) && seo.index !== false && !!known;
    const url = `${ORIGIN}${path === '/' ? '/' : path}`;

    document.title = seo.title;
    setMeta('name', 'description', seo.description);
    setMeta('name', 'robots', index ? 'index, follow, max-image-preview:large' : 'noindex, nofollow');
    setMeta('property', 'og:title', seo.title);
    setMeta('property', 'og:description', seo.description);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', seo.title);
    setMeta('name', 'twitter:description', seo.description);
    setCanonical(index ? url : `${ORIGIN}/`);
  }, [pathname]);

  return null;
};

export default RouteSeo;
