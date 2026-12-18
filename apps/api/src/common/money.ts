import { BadRequestException } from '@nestjs/common';
import { normalizeDigits } from './normalization';

const MAX_BIGINT = 9_223_372_036_854_775_807n;
const RIALS_PER_TOMAN = 10n;

export interface MoneyView {
  amount: string;
  currency: 'IRR';
  unit: 'RIAL';
  scale: 0;
  display: {
    amount: string;
    unit: 'TOMAN';
    exact: true;
    factor: { numerator: 1; denominator: 10 };
  };
}

export function parseWholeToman(value: string, field = 'priceToman'): bigint {
  const digits = normalizeDigits(value).trim();
  if (!/^\d{1,15}$/.test(digits)) {
    throw new BadRequestException(`${field} must be a whole non-negative Toman amount.`);
  }
  const toman = BigInt(digits);
  if (toman > MAX_BIGINT / RIALS_PER_TOMAN) {
    throw new BadRequestException(`${field} is outside the supported money range.`);
  }
  return toman;
}

export function tomanToRial(value: string, field = 'priceToman'): bigint {
  return parseWholeToman(value, field) * RIALS_PER_TOMAN;
}

export function moneyView(amountRial: bigint): MoneyView {
  const tomanRemainder = amountRial % RIALS_PER_TOMAN;
  if (tomanRemainder !== 0n) {
    throw new Error('Exact Toman display invariant violated: Rial amount is not divisible by 10.');
  }
  return {
    amount: amountRial.toString(),
    currency: 'IRR',
    unit: 'RIAL',
    scale: 0,
    display: {
      amount: (amountRial / RIALS_PER_TOMAN).toString(),
      unit: 'TOMAN',
      exact: true,
      factor: { numerator: 1, denominator: 10 },
    },
  };
}

export function nonNegativeRialFromTomanQuery(value: string, field: string): bigint {
  return tomanToRial(value, field);
}
