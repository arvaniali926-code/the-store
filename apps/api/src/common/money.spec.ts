import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { moneyView, parseWholeToman, tomanToRial } from './money';

describe('exact Rial and Toman money helpers', () => {
  it('converts whole Persian and Arabic-Indic Toman digits to integer Rial', () => {
    expect(tomanToRial('۱۲۳۴۵')).toBe(123_450n);
    expect(tomanToRial('١٢٣٤٥')).toBe(123_450n);
    expect(parseWholeToman('0')).toBe(0n);
  });

  it('rejects decimal, signed, grouped, empty, and malformed Toman input', () => {
    for (const input of ['', '-1', '+1', '1.5', '1,000', '١٢x']) {
      expect(() => parseWholeToman(input)).toThrow(BadRequestException);
    }
  });

  it('enforces the configured maximum input length before storing a price', () => {
    expect(tomanToRial('999999999999999')).toBe(9_999_999_999_999_990n);
    expect(() => tomanToRial('1000000000000000')).toThrow(BadRequestException);
  });

  it('returns an exact Rial/Toman view without floating-point conversion', () => {
    expect(moneyView(689_000_000n)).toEqual({
      amount: '689000000',
      currency: 'IRR',
      unit: 'RIAL',
      scale: 0,
      display: {
        amount: '68900000',
        unit: 'TOMAN',
        exact: true,
        factor: { numerator: 1, denominator: 10 },
      },
    });
    expect(() => moneyView(689_000_001n)).toThrow('Exact Toman display invariant violated');
  });

});
