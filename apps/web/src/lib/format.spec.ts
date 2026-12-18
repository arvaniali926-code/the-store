import { describe, expect, it } from 'vitest';
import { formatAvailability, formatInteger, formatSpecification, formatToman, priceRangeLabel } from './format';
import type { MoneyView } from './types';

const money = (amount: string): MoneyView => ({
  amount: `${amount}0`,
  currency: 'IRR',
  unit: 'RIAL',
  scale: 0,
  display: { amount, unit: 'TOMAN', exact: true, factor: { numerator: 1, denominator: 10 } },
});

describe('storefront formatting', () => {
  it('formats large integers through BigInt, not Number', () => {
    expect(formatInteger('9007199254740993', 'en-US')).toBe('9,007,199,254,740,993');
    expect(formatInteger('not-a-number')).toBe('—');
  });

  it('shows exact Toman from the explicit Rial conversion contract', () => {
    expect(formatToman(money('68900000'))).toBe('۶۸٬۹۰۰٬۰۰۰ تومان');
    expect(formatToman(null)).toBe('قیمت اعلام نشده');
  });

  it('formats known specification values and localizes integer quantities', () => {
    expect(formatSpecification('ramGb', '16', 'GB')).toBe('۱۶ گیگابایت');
    expect(formatSpecification('screenInches', '15.6', 'IN')).toBe('15.6 اینچ');
    expect(formatSpecification('graphicsType', 'integrated', null)).toBe('گرافیک مجتمع · نمونه');
    expect(formatSpecification('unknown', null, null)).toBe('ثبت نشده');
  });

  it('labels physical-ready, orderable, stale, unknown and confirmed-out states without inventing quantities', () => {
    expect(formatAvailability('READY_TO_SHIP')).toContain('فیزیکی');
    expect(formatAvailability('ORDERABLE')).toContain('سیاست');
    expect(formatAvailability('STALE')).toContain('کهنه');
    expect(formatAvailability('UNKNOWN')).toContain('نامعلوم');
    expect(formatAvailability('OUT_OF_STOCK')).toContain('تأییدشده');
  });

  it('shows price ranges without doing monetary arithmetic in floating point', () => {
    expect(priceRangeLabel(money('500'), money('500'))).toBe('۵۰۰ تومان');
    expect(priceRangeLabel(money('500'), money('750'))).toBe('۵۰۰ تا ۷۵۰ تومان');
  });
});
