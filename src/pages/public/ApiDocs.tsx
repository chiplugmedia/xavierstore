import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, KeyRound, Zap, ShieldCheck, Clock, ArrowRight, BookOpen } from 'lucide-react';
import { setPageTitle } from '../../components/brand/BrandLogo';

/* ------------------------------------------------------------------ */
/* Xavierstore Reseller API documentation (public page: /api-docs)         */
/* Brand: black / white / silver, no hover, no blur.                    */
/* ------------------------------------------------------------------ */

const ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://xavierstoree.com';
const BASE = `${ORIGIN}/api/v1`;
const V2 = `${ORIGIN}/api/v2`;
const KEY = 'ltk_live_YOUR_API_KEY';

type Lang = 'curl' | 'node' | 'python' | 'php';
const LANGS: { id: Lang; label: string }[] = [
  { id: 'curl', label: 'cURL' },
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
  { id: 'php', label: 'PHP' },
];

type Param = { name: string; type: string; required?: boolean; desc: string };
interface Endpoint {
  id: string;
  group: string;
  method: 'GET' | 'POST';
  path: string; // after /api/v1
  title: string;
  desc: React.ReactNode;
  query?: Param[];
  body?: Param[];
  example?: Record<string, any>; // JSON body or query values
  response: any;
}

/* ---------- code samples ---------- */
function sample(lang: Lang, method: string, url: string, body?: Record<string, any>): string {
  const json = body ? JSON.stringify(body, null, 2) : '';
  if (lang === 'curl') {
    return [
      `curl -X ${method} "${url}" \\`,
      `  -H "Authorization: Bearer ${KEY}"${body ? ' \\' : ''}`,
      ...(body ? [`  -H "Content-Type: application/json" \\`, `  -d '${JSON.stringify(body)}'`] : []),
    ].join('\n');
  }
  if (lang === 'node') {
    return `const res = await fetch("${url}", {
  method: "${method}",
  headers: {
    Authorization: "Bearer ${KEY}",${body ? '\n    "Content-Type": "application/json",' : ''}
  },${body ? `\n  body: JSON.stringify(${json.replace(/\n/g, '\n  ')}),` : ''}
});
const { success, data, error } = await res.json();
console.log(success ? data : error);`;
  }
  if (lang === 'python') {
    const py = body ? JSON.stringify(body, null, 4).replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False').replace(/\bnull\b/g, 'None') : '';
    return `import requests

res = requests.${method.toLowerCase()}(
    "${url}",
    headers={"Authorization": "Bearer ${KEY}"},${body ? `\n    json=${py.replace(/\n/g, '\n    ')},` : ''}
    timeout=120,
)
print(res.json())`;
  }
  const phpArr = (o: Record<string, any>) =>
    '[\n' + Object.entries(o).map(([k, v]) => `        '${k}' => ${typeof v === 'string' ? `'${v}'` : v},`).join('\n') + '\n    ]';
  return `<?php
$ch = curl_init("${url}");
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST  => "${method}",
    CURLOPT_HTTPHEADER     => [
        "Authorization: Bearer ${KEY}",${body ? '\n        "Content-Type: application/json",' : ''}
    ],${body ? `\n    CURLOPT_POSTFIELDS     => json_encode(${phpArr(body)}),` : ''}
    CURLOPT_TIMEOUT        => 120,
]);
$result = json_decode(curl_exec($ch), true);
curl_close($ch);
print_r($result);`;
}

/* ---------- endpoints ---------- */
const ORDER_BOOST = {
  id: 412,
  ref: 'BST-000412',
  product: 'boost',
  name: 'TikTok Followers | Real | 30 days refill',
  service: '1043',
  quantity: 1000,
  link: 'https://www.tiktok.com/@yourname',
  phone: null,
  code: null,
  credentials: [],
  startCount: 1520,
  remains: 1000,
  delivered: 0,
  amount: 1850,
  refundAmount: 0,
  refunded: false,
  status: 'pending',
  createdAt: '2026-12-12T10:24:05.000Z',
  expiresAt: null,
};

const ENDPOINTS: Endpoint[] = [
  {
    id: 'balance',
    group: 'Account',
    method: 'GET',
    path: '/balance',
    title: 'Get balance',
    desc: 'Your wallet balance. Every order is paid from this wallet.',
    response: { balance: 25000, currency: 'NGN' },
  },
  {
    id: 'boost-categories',
    group: 'Boost',
    method: 'GET',
    path: '/boost/categories',
    title: 'List boost categories',
    desc: 'Every category that has at least one service you can order.',
    response: [{ category: 'TikTok Followers', services: 14, fromRatePer1000: 1350, platform: 'tiktok' }],
  },
  {
    id: 'boost-services',
    group: 'Boost',
    method: 'GET',
    path: '/boost/services',
    title: 'List boost services',
    desc: 'Services with their price per 1,000 and the allowed quantity. Leave out category to get everything.',
    query: [{ name: 'category', type: 'string', desc: 'Only services in this category.' }],
    example: { category: 'TikTok Followers' },
    response: [
      { service: '1043', name: 'TikTok Followers | Real | 30 days refill', category: 'TikTok Followers', platform: 'tiktok', ratePer1000: 1850, min: 100, max: 50000 },
    ],
  },
  {
    id: 'numbers-services',
    group: 'Numbers',
    method: 'GET',
    path: '/numbers/services',
    title: 'List number services',
    desc: 'Apps you can get a verification number for (WhatsApp, Telegram …), with the cheapest price.',
    response: [{ service: 'wa', name: 'WhatsApp', countries: 62, fromPrice: 450, stock: 18342, platform: 'whatsapp' }],
  },
  {
    id: 'numbers-countries',
    group: 'Numbers',
    method: 'GET',
    path: '/numbers/countries',
    title: 'List countries for a service',
    desc: 'Countries in stock for one service, cheapest first.',
    query: [{ name: 'service', type: 'string', required: true, desc: 'A service code from /numbers/services.' }],
    example: { service: 'wa' },
    response: [{ country: 187, name: 'United States', price: 1200, stock: 932 }],
  },
  {
    id: 'accounts',
    group: 'Accounts',
    method: 'GET',
    path: '/accounts',
    title: 'List accounts',
    desc: 'Ready-made social media accounts for sale.',
    response: [
      { product: 'IG-5K-NG', name: 'Instagram 5k followers', category: 'Instagram', platform: 'instagram', description: 'Aged 2019 · email included', price: 9500, inStock: true, stock: 12, min: 1, max: 5 },
    ],
  },
  {
    id: 'bills-catalog',
    group: 'Bills',
    method: 'GET',
    path: '/bills/{type}',
    title: 'Bill catalogue',
    desc: (
      <>
        Networks, plans and providers for one bill type. <code>type</code> is one of <code>airtime</code>, <code>data</code>, <code>cable</code>,{' '}
        <code>electricity</code>, <code>exam</code>, <code>betting</code>. Data plans, bouquets and PINs have a fixed <code>price</code>. For airtime, electricity
        and betting each provider has a <code>discount</code> (the % of the amount you pay, e.g. 98 = 2% off) and a flat <code>fee</code>: you pay amount × discount ÷ 100 + fee.
      </>
    ),
    response: {
      type: 'data',
      networks: [{ id: 1, name: 'MTN', logo: 'https://…/mtn.png' }],
      plans: [{ id: '3001', networkId: 1, network: 'MTN', type: 'SME', size: '1GB', name: 'MTN 1GB', validity: '30 days', price: 290 }],
    },
  },
  {
    id: 'bills-validate',
    group: 'Bills',
    method: 'GET',
    path: '/bills/validate',
    title: 'Check a customer',
    desc: 'Check a meter, smartcard or betting ID and get the customer name before you pay. For cable it also returns the bouquets for that card.',
    query: [
      { name: 'type', type: 'string', required: true, desc: 'electricity, cable or betting.' },
      { name: 'disco, meterNumber, meterType', type: 'string', desc: 'For electricity. meterType is prepaid or postpaid.' },
      { name: 'cable, iuc', type: 'string', desc: 'For cable. cable is DSTV, GOTV or STARTIMES.' },
      { name: 'bookmaker, customerId', type: 'string', desc: 'For betting.' },
    ],
    example: { type: 'electricity', disco: 'IKEDC', meterNumber: '45012345678', meterType: 'prepaid' },
    response: { name: 'ADA OKAFOR', address: '12 Allen Ave, Ikeja', minimumPayable: 1000, outstanding: 0 },
  },
  {
    id: 'bills-pay',
    group: 'Bills',
    method: 'POST',
    path: '/bills',
    title: 'Pay a bill',
    desc: (
      <>
        Pays from your wallet. The price is worked out on our side from the catalogue. Fields by type:
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><code>airtime</code>: network, phone, amount (₦50 – ₦50,000)</li>
          <li><code>data</code>: network, phone, planId</li>
          <li><code>cable</code>: cable, iuc, planId (a bouquet code from /bills/validate)</li>
          <li><code>electricity</code>: disco, meterNumber, meterType, amount (₦500 – ₦500,000), phone</li>
          <li><code>exam</code>: examId (WAEC), quantity (1 – 10)</li>
          <li><code>betting</code>: bookmaker, customerId, amount</li>
        </ul>
        <p className="mt-2">The same payment to the same number within 90 seconds is refused with <code>DUPLICATE</code>, so a retry can't charge twice.</p>
      </>
    ),
    body: [
      { name: 'type', type: 'string', required: true, desc: 'airtime, data, cable, electricity, exam or betting.' },
      { name: '…', type: '', desc: 'The fields for that type, listed above.' },
    ],
    example: { type: 'airtime', network: 1, phone: '08031234567', amount: 1000 },
    response: {
      id: 88,
      ref: 'BIL-000088',
      product: 'bill',
      billType: 'airtime',
      name: 'MTN airtime ₦1,000 · 08031234567',
      provider: 'MTN',
      target: '08031234567',
      quantity: 1,
      faceAmount: 1000,
      amount: 1030,
      status: 'completed',
      token: null,
      pins: [],
      createdAt: '2026-12-12T10:30:11.000Z',
    },
  },
  {
    id: 'orders-create',
    group: 'Orders',
    method: 'POST',
    path: '/orders',
    title: 'Place an order',
    desc: (
      <>
        Buys a boost, a number or an account, paid from your wallet.
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><code>boost</code>: service, link, quantity</li>
          <li><code>number</code>: service, country. Poll the order to get the SMS <code>code</code>. The number lasts 20 minutes.</li>
          <li><code>account</code>: productId, quantity. Login details arrive in <code>credentials</code>.</li>
          <li><code>bill</code>: the same fields as <a href="#bills-pay" className="font-bold underline underline-offset-2">Pay a bill</a>.</li>
        </ul>
      </>
    ),
    body: [
      { name: 'product', type: 'string', required: true, desc: 'boost, number, account or bill.' },
      { name: 'service', type: 'string', desc: 'boost: service id · number: service code.' },
      { name: 'link', type: 'string', desc: 'boost: the profile or post link.' },
      { name: 'quantity', type: 'integer', desc: 'boost and account.' },
      { name: 'country', type: 'integer', desc: 'number: country id from /numbers/countries.' },
      { name: 'productId', type: 'string', desc: 'account: product id from /accounts.' },
    ],
    example: { product: 'boost', service: '1043', link: 'https://www.tiktok.com/@yourname', quantity: 1000 },
    response: ORDER_BOOST,
  },
  {
    id: 'orders-get',
    group: 'Orders',
    method: 'GET',
    path: '/orders/{ref}',
    title: 'Get an order',
    desc: 'The latest status of one order, checked with the provider first. Use the ref you got back when ordering, e.g. BST-000412, NUM-000233, ACC-000051 or BIL-000088.',
    response: { ...ORDER_BOOST, status: 'in_progress', remains: 380, delivered: 620 },
  },
  {
    id: 'orders-list',
    group: 'Orders',
    method: 'GET',
    path: '/orders',
    title: 'List orders',
    desc: 'Your latest orders, newest first.',
    query: [
      { name: 'product', type: 'string', desc: 'boost, number, account or bill.' },
      { name: 'limit', type: 'integer', desc: '1 – 100. Default 50.' },
    ],
    example: { product: 'boost', limit: 20 },
    response: [ORDER_BOOST],
  },
  {
    id: 'orders-cancel',
    group: 'Orders',
    method: 'POST',
    path: '/orders/{ref}/cancel',
    title: 'Cancel a number',
    desc: 'Cancels a number that has not received an SMS and refunds it in full. Allowed 2 minutes after buying.',
    example: {},
    response: { id: 233, ref: 'NUM-000233', product: 'number', status: 'refunded', refunded: true, refundAmount: 1200 },
  },
];

const STATUSES: [string, string][] = [
  ['processing', 'Paid, being sent to the provider.'],
  ['pending', 'Accepted, not started yet.'],
  ['waiting', 'Number bought, waiting for the SMS code.'],
  ['in_progress', 'Being delivered.'],
  ['completed', 'Done. For numbers, the code is in code. For accounts, see credentials. For electricity, see token.'],
  ['partial', 'Only part was delivered. The rest has been refunded to your wallet.'],
  ['refunded', 'Cancelled and fully refunded.'],
  ['failed', 'The provider refused it. Fully refunded.'],
  ['review', 'We could not confirm it with the provider. Our team checks it and refunds it if it did not go through.'],
];

const ERRORS: [number, string, string][] = [
  [400, 'BAD_REQUEST', 'A field is missing or wrong. The message says which.'],
  [401, 'MISSING_KEY / INVALID_KEY', 'No API key, or the key is wrong or was deleted.'],
  [402, 'INSUFFICIENT_BALANCE', 'Not enough money in your wallet.'],
  [403, 'FORBIDDEN', 'Your account cannot make purchases. Contact support.'],
  [404, 'NOT_FOUND', 'Unknown endpoint, service, product or order.'],
  [409, 'UNAVAILABLE / DUPLICATE', 'Out of stock, or the same bill was just paid.'],
  [429, 'RATE_LIMITED / TOO_EARLY', 'More than 120 requests a minute, or a number cancelled too soon.'],
  [502, 'UNDER_REVIEW', 'The order was paid but the provider did not answer. Check List orders. It is refunded if it failed.'],
  [503, 'SERVICE_UNAVAILABLE', 'The service is busy or switched off. You have not been charged.'],
];

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

const CopyBtn: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1500);
        });
      }}
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold active:scale-95 ${dark ? 'text-zinc-400' : 'text-zinc-500'}`}
      aria-label="Copy"
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {done ? 'Copied' : 'Copy'}
    </button>
  );
};

const Code: React.FC<{ code: string; label?: string; tabs?: React.ReactNode }> = ({ code, label, tabs }) => (
  <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#0B0B0D] text-zinc-100">
    <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-1.5">
      {tabs || <span className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">{label}</span>}
      <CopyBtn text={code} dark />
    </div>
    <pre className="max-h-[26rem] overflow-auto p-4 text-[12.5px] leading-relaxed [scrollbar-width:thin]">
      <code>{code}</code>
    </pre>
  </div>
);

const Method: React.FC<{ m: 'GET' | 'POST' }> = ({ m }) => (
  <span
    className={`inline-flex w-12 shrink-0 justify-center rounded-md px-1.5 py-0.5 text-[10px] font-black tracking-wider ${
      m === 'GET' ? 'bg-zinc-200 text-zinc-800 dark:bg-white/10 dark:text-zinc-200' : 'bg-brand text-white dark:bg-brand dark:text-white'
    }`}
  >
    {m}
  </span>
);

const ParamTable: React.FC<{ title: string; rows: Param[] }> = ({ title, rows }) => (
  <div className="mt-4">
    <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">{title}</p>
    <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-white/[0.06] dark:border-white/[0.08]">
      {rows.map((p) => (
        <div key={p.name} className="grid gap-1 px-3.5 py-2.5 text-sm sm:grid-cols-[11rem_1fr]">
          <div>
            <code className="font-bold text-zinc-900 dark:text-white">{p.name}</code>
            <span className="ml-1.5 text-[11px] text-zinc-400">{p.type}</span>
            {p.required && <span className="ml-1.5 text-[10px] font-bold uppercase text-zinc-900 dark:text-white">required</span>}
          </div>
          <p className="text-zinc-600 dark:text-zinc-400">{p.desc}</p>
        </div>
      ))}
    </div>
  </div>
);

const H2: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <h2 id={id} className="scroll-mt-28 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
    {children}
  </h2>
);

const P: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className="mt-3 leading-relaxed text-zinc-600 dark:text-zinc-400">{children}</p>;

/* ------------------------------------------------------------------ */

export const ApiDocs: React.FC = () => {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return (localStorage.getItem('logtek_api_lang') as Lang) || 'curl';
    } catch {
      return 'curl';
    }
  });
  useEffect(() => {
    setPageTitle('API Documentation');
  }, []);
  const pick = (l: Lang) => {
    setLang(l);
    try {
      localStorage.setItem('logtek_api_lang', l);
    } catch {}
  };

  const langTabs = (
    <div className="flex gap-0.5">
      {LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          onClick={() => pick(l.id)}
          className={`rounded-md px-2 py-1 text-[11px] font-bold ${lang === l.id ? 'bg-white/10 text-white' : 'text-zinc-500'}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );

  const groups = useMemo(() => {
    const m = new Map<string, Endpoint[]>();
    for (const e of ENDPOINTS) m.set(e.group, [...(m.get(e.group) || []), e]);
    return [...m.entries()];
  }, []);

  const NAV: [string, string][] = [
    ['intro', 'Introduction'],
    ['auth', 'Authentication'],
    ['responses', 'Responses'],
    ['errors', 'Errors'],
    ['statuses', 'Order statuses'],
    ['limits', 'Limits & tips'],
  ];

  const urlFor = (e: Endpoint) => {
    const path = e.path.replace('{type}', 'data').replace('{ref}', e.id === 'orders-cancel' ? 'NUM-000233' : 'BST-000412');
    const qs = e.method === 'GET' && e.example ? '?' + new URLSearchParams(Object.entries(e.example).map(([k, v]) => [k, String(v)])).toString() : '';
    return BASE + path + qs;
  };

  return (
    <div className="mx-auto max-w-[1280px] px-5 pb-24 pt-28 sm:pt-32 lg:px-8">
      {/* Hero */}
      <header className="dx-reveal relative overflow-hidden rounded-3xl border border-zinc-200 bg-[#09090B] p-7 text-white dark:border-white/10 sm:p-10">
        <div className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(228,228,231,0.22)_0%,rgba(228,228,231,0)_65%)]" />
        <div className="relative max-w-2xl">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Xavierstore API</h1>
          <p className="mt-3 text-lg leading-relaxed text-zinc-300">
            Sell boosts, numbers, accounts and bill payments from your own website, bot or panel. Orders are paid from your Xavierstore wallet at your normal prices.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/dashboard/api" className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-[#09090B] active:scale-95">
              <KeyRound className="h-4 w-4" /> Get your API key
            </Link>
            <a href="#orders-create" className="inline-flex items-center gap-2 rounded-2xl border border-white/20 px-5 py-3 text-sm font-bold active:scale-95">
              Place your first order <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Sidebar */}
        <nav className="hidden lg:block">
          <div className="sticky top-28 max-h-[calc(100vh-8rem)] space-y-5 overflow-y-auto pr-2 text-sm [scrollbar-width:thin]">
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">Guide</p>
              {NAV.map(([id, label]) => (
                <a key={id} href={`#${id}`} className="block rounded-lg px-2 py-1.5 text-zinc-600 dark:text-zinc-400">
                  {label}
                </a>
              ))}
            </div>
            {groups.map(([g, list]) => (
              <div key={g}>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">{g}</p>
                {list.map((e) => (
                  <a key={e.id} href={`#${e.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-zinc-600 dark:text-zinc-400">
                    <span className={`w-8 text-[9px] font-black ${e.method === 'GET' ? 'text-zinc-400' : 'text-zinc-900 dark:text-white'}`}>{e.method}</span>
                    <span className="truncate">{e.title}</span>
                  </a>
                ))}
              </div>
            ))}
            <div>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">Panels</p>
              <a href="#v2" className="block rounded-lg px-2 py-1.5 text-zinc-600 dark:text-zinc-400">
                SMM panel API (v2)
              </a>
            </div>
          </div>
        </nav>

        {/* Content */}
        <main className="min-w-0 space-y-16">
          <section>
            <H2 id="intro">Introduction</H2>
            <P>
              The API is a JSON REST API. Every purchase is paid from your Xavierstore wallet, so fund it first from{' '}
              <Link to="/dashboard/deposit" className="font-bold text-zinc-900 underline underline-offset-2 dark:text-white">
                Add Funds
              </Link>
              . Prices are the same as on the website and are in Naira (NGN).
            </P>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                { icon: KeyRound, t: '1. Create a key', d: 'Dashboard → Developer API → Create API key, then enter the code we email you.' },
                { icon: BookOpen, t: '2. Pick a service', d: 'List services, numbers, accounts or bill plans.' },
                { icon: Zap, t: '3. Order & poll', d: 'Place the order, then check it until it is done.' },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t} className="rounded-2xl border border-zinc-200 p-4 dark:border-white/[0.08]">
                  <Icon className="h-5 w-5 text-zinc-900 dark:text-white" />
                  <p className="mt-2 text-sm font-bold text-zinc-900 dark:text-white">{t}</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{d}</p>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <Code label="Base URL" code={BASE} />
            </div>
          </section>

          <section>
            <H2 id="auth">Authentication</H2>
            <P>
              Send your API key in the <code className="font-bold">Authorization</code> header on every request. You can also use an{' '}
              <code className="font-bold">X-API-Key</code> header. Keys start with <code className="font-bold">ltk_live_</code>.
            </P>
            <div className="mt-4">
              <Code label="Header" code={`Authorization: Bearer ${KEY}`} />
            </div>
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-white/[0.08] dark:bg-white/[0.03]">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-zinc-900 dark:text-white" />
              <p className="leading-relaxed text-zinc-600 dark:text-zinc-300">
                Your key can spend your wallet. Keep it on your server and never put it in a website, app or public code. If it leaks, create a new key in the dashboard. The old one stops working straight away.
              </p>
            </div>
          </section>

          <section>
            <H2 id="responses">Responses</H2>
            <P>
              Every response has <code className="font-bold">success</code>. On success the result is in <code className="font-bold">data</code>. On failure,{' '}
              <code className="font-bold">error</code> has a <code className="font-bold">code</code> you can check and a <code className="font-bold">message</code> you can show.
            </P>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Code label="Success" code={JSON.stringify({ success: true, data: { balance: 25000, currency: 'NGN' } }, null, 2)} />
              <Code label="Error" code={JSON.stringify({ success: false, error: { code: 'INSUFFICIENT_BALANCE', message: 'Insufficient wallet balance. Please fund your wallet.' } }, null, 2)} />
            </div>
          </section>

          <section>
            <H2 id="errors">Errors</H2>
            <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/[0.08]">
              {ERRORS.map(([s, c, d], n) => (
                <div key={c} className={`grid gap-1 px-4 py-3 text-sm sm:grid-cols-[4rem_14rem_1fr] ${n ? 'border-t border-zinc-100 dark:border-white/[0.06]' : ''}`}>
                  <span className="font-mono font-bold text-zinc-900 dark:text-white">{s}</span>
                  <code className="text-xs font-bold text-zinc-700 dark:text-zinc-300">{c}</code>
                  <span className="text-zinc-600 dark:text-zinc-400">{d}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <H2 id="statuses">Order statuses</H2>
            <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/[0.08]">
              {STATUSES.map(([s, d], n) => (
                <div key={s} className={`grid gap-1 px-4 py-3 text-sm sm:grid-cols-[9rem_1fr] ${n ? 'border-t border-zinc-100 dark:border-white/[0.06]' : ''}`}>
                  <code className="font-bold text-zinc-900 dark:text-white">{s}</code>
                  <span className="text-zinc-600 dark:text-zinc-400">{d}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <H2 id="limits">Limits &amp; tips</H2>
            <ul className="mt-3 space-y-2.5 text-zinc-600 dark:text-zinc-400">
              {[
                [Clock, 'Up to 120 requests a minute per key. Over that you get 429 RATE_LIMITED.'],
                [Zap, 'There are no webhooks yet. Check open orders with Get an order every 1 – 5 minutes, or every 10 seconds for a number waiting for its code.'],
                [ShieldCheck, 'Use long timeouts (120 s) for orders and bills. If a request times out, check List orders before trying again, so you never pay twice.'],
                [BookOpen, 'Prices can change when our providers change theirs. Load the service list again before showing prices to your customers.'],
              ].map(([Icon, t], n) => {
                const I = Icon as React.ElementType;
                return (
                  <li key={n} className="flex gap-3 text-sm leading-relaxed">
                    <I className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900 dark:text-white" /> {t as string}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Endpoints */}
          {groups.map(([g, list]) => (
            <section key={g} className="space-y-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-400">{g}</p>
              {list.map((e) => (
                <article key={e.id} id={e.id} className="scroll-mt-28 grid gap-6 xl:grid-cols-2">
                  <div className="min-w-0">
                    <h3 className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">{e.title}</h3>
                    <div className="mt-2 flex items-center gap-2 overflow-x-auto">
                      <Method m={e.method} />
                      <code className="whitespace-nowrap text-sm font-semibold text-zinc-800 dark:text-zinc-200">/api/v1{e.path}</code>
                    </div>
                    <div className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 [&_code]:font-bold [&_code]:text-zinc-900 dark:[&_code]:text-white">{e.desc}</div>
                    {e.query && <ParamTable title="Query parameters" rows={e.query} />}
                    {e.body && <ParamTable title="Body (JSON)" rows={e.body} />}
                  </div>
                  <div className="min-w-0 space-y-3">
                    <Code
                      code={sample(lang, e.method, urlFor(e), e.method === 'POST' ? (e.example && Object.keys(e.example).length ? e.example : undefined) : undefined)}
                      tabs={langTabs}
                    />
                    <Code label="Response" code={JSON.stringify({ success: true, data: e.response }, null, 2)} />
                  </div>
                </article>
              ))}
            </section>
          ))}

          {/* v2 */}
          <section>
            <H2 id="v2">SMM panel API (v2)</H2>
            <P>
              Already run an SMM panel? Add Xavierstore as a provider. The v2 endpoint uses the common panel format (form fields, with <code className="font-bold">key</code> and{' '}
              <code className="font-bold">action</code>) and covers boost services only. Use the same API key.
            </P>
            <div className="mt-4">
              <Code label="Provider URL" code={V2} />
            </div>
            <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/[0.08]">
              {[
                ['services', '—', '[{ service, name, type, category, rate, min, max, refill, cancel }]'],
                ['add', 'service, link, quantity', '{ "order": 412 }'],
                ['status', 'order  or  orders=1,2,3', '{ charge, start_count, status, remains, currency }'],
                ['balance', '—', '{ "balance": "25000.00", "currency": "NGN" }'],
              ].map(([a, f, r], n) => (
                <div key={a} className={`grid gap-1 px-4 py-3 text-sm md:grid-cols-[7rem_12rem_1fr] ${n ? 'border-t border-zinc-100 dark:border-white/[0.06]' : ''}`}>
                  <code className="font-bold text-zinc-900 dark:text-white">{a}</code>
                  <span className="text-zinc-600 dark:text-zinc-400">{f}</span>
                  <code className="text-xs text-zinc-500 dark:text-zinc-400">{r}</code>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Code label="cURL" code={`curl -X POST "${V2}" \\\n  -d key=${KEY} \\\n  -d action=add \\\n  -d service=1043 \\\n  -d link=https://www.tiktok.com/@yourname \\\n  -d quantity=1000`} />
            </div>
            <P>
              Status values are <code className="font-bold">Pending</code>, <code className="font-bold">In progress</code>, <code className="font-bold">Completed</code>,{' '}
              <code className="font-bold">Partial</code> and <code className="font-bold">Canceled</code>. Rates are in NGN per 1,000. Errors come back as{' '}
              <code className="font-bold">{'{ "error": "…" }'}</code>.
            </P>
          </section>

          <section className="rounded-3xl border border-zinc-200 p-6 text-center dark:border-white/[0.08]">
            <p className="text-lg font-extrabold text-zinc-900 dark:text-white">Need help with the API?</p>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Chat with our team from your dashboard. Tell them the order ref and the error code.</p>
            <Link to="/dashboard/support" className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-3 text-sm font-bold text-white active:scale-95 dark:bg-brand dark:text-white">
              Contact support <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </main>
      </div>
    </div>
  );
};

export default ApiDocs;
