/**
 * Country name → flag emoji, using the browser's own region names (Intl.DisplayNames),
 * so CodedFone's plain country names ("United Kingdom", "Brazil"...) get a flag without a big table.
 */

let byName: Map<string, string> | null = null;

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z]+/g, ' ')
    .trim();

// Names CodedFone uses that differ from the browser's
const ALIASES: Record<string, string> = {
  'russian federation': 'RU',
  'russia': 'RU',
  'england': 'GB',
  'uk': 'GB',
  'great britain': 'GB',
  'south korea': 'KR',
  'korea': 'KR',
  'north korea': 'KP',
  'czech republic': 'CZ',
  'czech': 'CZ',
  'ivory coast': 'CI',
  'cote d ivoire': 'CI',
  'dr congo': 'CD',
  'congo dem republic': 'CD',
  'democratic republic of the congo': 'CD',
  'republic of the congo': 'CG',
  'congo': 'CG',
  'laos': 'LA',
  'vietnam': 'VN',
  'viet nam': 'VN',
  'burma': 'MM',
  'myanmar': 'MM',
  'macedonia': 'MK',
  'swaziland': 'SZ',
  'eswatini': 'SZ',
  'cape verde': 'CV',
  'turkey': 'TR',
  'turkiye': 'TR',
  'taiwan': 'TW',
  'hong kong': 'HK',
  'macau': 'MO',
  'macao': 'MO',
  'palestine': 'PS',
  'bosnia': 'BA',
  'bosnia and herzegovina': 'BA',
  'trinidad': 'TT',
  'uae': 'AE',
  'united arab emirates': 'AE',
  'gambia': 'GM',
  'bahamas': 'BS',
  'moldova': 'MD',
  'syria': 'SY',
  'iran': 'IR',
  'tanzania': 'TZ',
  'venezuela': 'VE',
  'bolivia': 'BO',
};

function build(): Map<string, string> {
  const m = new Map<string, string>();
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'region' });
    for (let a = 65; a <= 90; a++) {
      for (let b = 65; b <= 90; b++) {
        const code = String.fromCharCode(a, b);
        const name = dn.of(code);
        if (name && name !== code) m.set(norm(name), code);
      }
    }
  } catch {
    /* very old browser: aliases only */
  }
  for (const [k, v] of Object.entries(ALIASES)) m.set(k, v);
  return m;
}

export function countryCode(name: string): string | null {
  if (!byName) byName = build();
  const n = norm(name);
  return byName.get(n) || byName.get(n.replace(/^the /, '')) || null;
}

export function countryFlag(name: string): string {
  const code = countryCode(name);
  if (!code) return '🌍';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
