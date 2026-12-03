/**
 * All money is stored as integer minor units (paisa for PKR) so that sums never
 * pick up floating point crumbs. These helpers convert to and from what people type and read.
 */

export type Grouping = 'intl' | 'lakh';

export type MoneyFormat = {
  symbol: string;
  grouping: Grouping;
};

export const DEFAULT_FORMAT: MoneyFormat = { symbol: 'Rs', grouping: 'intl' };

function groupDigits(digits: string, grouping: Grouping): string {
  if (digits.length <= 3) return digits;
  if (grouping === 'intl') {
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  // South Asian grouping: last three digits, then pairs (12,50,000).
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

/** 12500000 paisa -> "Rs 125,000"; 12550 -> "Rs 125.50". */
export function formatMoney(
  minor: number,
  fmt: MoneyFormat = DEFAULT_FORMAT,
  opts: { sign?: boolean; compact?: boolean } = {}
): string {
  const negative = minor < 0;
  const abs = Math.abs(Math.round(minor));
  let body: string;
  if (opts.compact && abs >= 100_000_00) {
    body = compact(abs / 100, fmt.grouping);
  } else {
    const whole = Math.floor(abs / 100);
    const frac = abs % 100;
    body = groupDigits(String(whole), fmt.grouping);
    if (frac !== 0) body += '.' + String(frac).padStart(2, '0');
  }
  const prefix = negative ? '−' : opts.sign ? '+' : '';
  const sym = fmt.symbol ? `${fmt.symbol} ` : '';
  return `${prefix}${sym}${body}`;
}

function compact(value: number, grouping: Grouping): string {
  const trim = (n: number) => (Math.round(n * 10) / 10).toString();
  if (grouping === 'lakh') {
    if (value >= 1_00_00_000) return `${trim(value / 1_00_00_000)} Cr`;
    return `${trim(value / 1_00_000)} Lac`;
  }
  if (value >= 1_000_000_000) return `${trim(value / 1_000_000_000)}B`;
  if (value >= 1_000_000) return `${trim(value / 1_000_000)}M`;
  return `${trim(value / 1_000)}K`;
}

/**
 * Parse what a person typed ("1,500", "1500.5", "Rs 20 000") into minor units.
 * Returns null when there is no usable number.
 */
export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/[^0-9.]/g, '');
  if (!cleaned || cleaned === '.') return null;
  const firstDot = cleaned.indexOf('.');
  const whole = firstDot === -1 ? cleaned : cleaned.slice(0, firstDot);
  const frac = firstDot === -1 ? '' : cleaned.slice(firstDot + 1).replace(/\./g, '');
  // Work on the digits directly so 1.005 becomes 101 paisa, not 100 (float error).
  let minor = Number(whole || '0') * 100 + Number(frac.slice(0, 2).padEnd(2, '0'));
  if (frac.length > 2 && frac[2] >= '5') minor += 1;
  return Number.isFinite(minor) ? minor : null;
}

/** Minor units -> plain editable text, e.g. 150050 -> "1500.5". */
export function toInputText(minor: number): string {
  if (!minor) return '';
  const v = minor / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, '');
}

export const CURRENCIES: { code: string; symbol: string; name: string }[] = [
  { code: 'PKR', symbol: 'Rs', name: 'Pakistani Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham' },
  { code: 'SAR', symbol: 'SAR', name: 'Saudi Riyal' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
];
