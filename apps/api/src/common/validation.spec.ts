import { BadRequestException } from '@nestjs/common';
import { SpecificationValueType } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { typedSpecificationValue } from './validation';

describe('typed specification values', () => {
  it('stores integers as BigInt and normalizes Persian digits', () => {
    expect(typedSpecificationValue(SpecificationValueType.INTEGER, '۱۶', ['16'], 'ramGb')).toEqual({ valueInteger: 16n });
  });

  it('stores decimal text as Prisma Decimal without floating-point rounding', () => {
    const result = typedSpecificationValue(SpecificationValueType.DECIMAL, '15.60000001', null, 'screen');
    expect(result.valueDecimal?.toString()).toBe('15.60000001');
  });

  it('validates enum and boolean values against their declared types', () => {
    expect(typedSpecificationValue(SpecificationValueType.ENUM, 'dedicated', ['integrated', 'dedicated'], 'graphics')).toEqual({ valueText: 'dedicated' });
    expect(typedSpecificationValue(SpecificationValueType.BOOLEAN, true, null, 'touchscreen')).toEqual({ valueBoolean: true });
    expect(() => typedSpecificationValue(SpecificationValueType.ENUM, 'other', ['integrated'], 'graphics')).toThrow(BadRequestException);
    expect(() => typedSpecificationValue(SpecificationValueType.BOOLEAN, 'true', null, 'touchscreen')).toThrow(BadRequestException);
  });

  it('rejects fractional integers and excessive decimal precision', () => {
    expect(() => typedSpecificationValue(SpecificationValueType.INTEGER, '1.5', null, 'ramGb')).toThrow(BadRequestException);
    expect(() => typedSpecificationValue(SpecificationValueType.DECIMAL, '1.123456789', null, 'screen')).toThrow(BadRequestException);
  });
});
