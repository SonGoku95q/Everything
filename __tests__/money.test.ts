/// <reference types="jest" />
import { formatMoney, parseMoney, toInputText } from '../src/lib/money';

describe('formatMoney', () => {
  const pk = { symbol: 'Rs', grouping: 'intl' as const };
  const lakh = { symbol: 'Rs', grouping: 'lakh' as const };

  it('formats whole rupees with thousands separators', () => {
    expect(formatMoney(12_500_000, pk)).toBe('Rs 125,000');
    expect(formatMoney(0, pk)).toBe('Rs 0');
    expect(formatMoney(99_900, pk)).toBe('Rs 999');
  });

  it('keeps paisa only when present', () => {
    expect(formatMoney(12_550, pk)).toBe('Rs 125.50');
    expect(formatMoney(5, pk)).toBe('Rs 0.05');
  });

  it('supports South Asian lakh grouping', () => {
    expect(formatMoney(125_000_000, lakh)).toBe('Rs 12,50,000');
    expect(formatMoney(1_000_000_000, lakh)).toBe('Rs 1,00,00,000');
  });

  it('shows signs', () => {
    expect(formatMoney(-50_000, pk)).toBe('−Rs 500');
    expect(formatMoney(50_000, pk, { sign: true })).toBe('+Rs 500');
  });

  it('compacts large values', () => {
    expect(formatMoney(150_000_000, pk, { compact: true })).toBe('Rs 1.5M');
    expect(formatMoney(25_000_000, pk, { compact: true })).toBe('Rs 250K');
    expect(formatMoney(250_000_000, lakh, { compact: true })).toBe('Rs 25 Lac');
    expect(formatMoney(50_000, pk, { compact: true })).toBe('Rs 500');
  });
});

describe('parseMoney', () => {
  it('reads what people type', () => {
    expect(parseMoney('1500')).toBe(150_000);
    expect(parseMoney('1,500.5')).toBe(150_050);
    expect(parseMoney('Rs 20 000')).toBe(2_000_000);
    expect(parseMoney('0.1')).toBe(10);
  });

  it('avoids floating point drift', () => {
    expect(parseMoney('19.99')).toBe(1999);
    expect(parseMoney('1.005')).toBe(101);
  });

  it('rejects empty input', () => {
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('.')).toBeNull();
  });

  it('ignores extra dots', () => {
    expect(parseMoney('1.2.3')).toBe(123);
  });
});

describe('toInputText', () => {
  it('round-trips', () => {
    expect(toInputText(150_000)).toBe('1500');
    expect(toInputText(150_050)).toBe('1500.5');
    expect(toInputText(150_055)).toBe('1500.55');
    expect(toInputText(0)).toBe('');
    expect(parseMoney(toInputText(123_456))).toBe(123_456);
  });
});
