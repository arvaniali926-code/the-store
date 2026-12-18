import { BadRequestException } from '@nestjs/common';
import { SpecificationValueType } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { normalizeDigits, normalizeSearch } from './normalization';

export type SpecificationInputValue = string | boolean;

export function typedSpecificationValue(
  valueType: SpecificationValueType,
  value: SpecificationInputValue,
  enumOptions: unknown,
  fieldKey: string,
): { valueText?: string; valueInteger?: bigint; valueDecimal?: Prisma.Decimal; valueBoolean?: boolean } {
  if (valueType === 'BOOLEAN') {
    if (typeof value !== 'boolean') throw new BadRequestException(`${fieldKey} must be true or false.`);
    return { valueBoolean: value };
  }
  if (typeof value !== 'string' || !value.trim()) throw new BadRequestException(`${fieldKey} requires a non-empty value.`);
  const trimmed = value.trim();
  if (trimmed.length > 500) throw new BadRequestException(`${fieldKey} is too long.`);
  if (valueType === 'TEXT') return { valueText: trimmed };
  if (valueType === 'ENUM') {
    const options = Array.isArray(enumOptions) ? enumOptions.filter((item): item is string => typeof item === 'string') : [];
    if (!options.includes(trimmed)) throw new BadRequestException(`${fieldKey} is not an allowed option.`);
    return { valueText: trimmed };
  }
  const normalized = normalizeDigits(trimmed);
  const options = Array.isArray(enumOptions) ? enumOptions.filter((item): item is string => typeof item === 'string') : [];
  if (valueType === 'INTEGER') {
    if (!/^-?\d{1,18}$/.test(normalized)) throw new BadRequestException(`${fieldKey} must be an exact integer.`);
    if (options.length && !options.includes(normalized)) throw new BadRequestException(`${fieldKey} is not an allowed value.`);
    return { valueInteger: BigInt(normalized) };
  }
  if (valueType === 'DECIMAL') {
    if (!/^-?\d{1,16}(?:\.\d{1,8})?$/.test(normalized)) throw new BadRequestException(`${fieldKey} must be an exact decimal with at most 8 fractional digits.`);
    if (options.length && !options.includes(normalized)) throw new BadRequestException(`${fieldKey} is not an allowed value.`);
    return { valueDecimal: new Prisma.Decimal(normalized) };
  }
  throw new BadRequestException(`Unsupported specification type for ${fieldKey}.`);
}

export function normalizedProductSearch(parts: Array<string | null | undefined>): string {
  return normalizeSearch(parts.filter((part): part is string => Boolean(part)).join(' '));
}
