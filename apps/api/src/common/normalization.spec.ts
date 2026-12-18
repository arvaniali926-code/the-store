import { describe, expect, it } from 'vitest';
import { normalizeDigits, normalizeSearch, slugify } from './normalization';

describe('Persian catalog normalization', () => {
  it('normalizes Persian and Arabic-Indic digits without changing non-digits', () => {
    expect(normalizeDigits('مدل ۱۴ و ١٦')).toBe('مدل 14 و 16');
  });

  it('normalizes Arabic letter variants and joiners for matching', () => {
    expect(normalizeSearch('كتاب يكى ۱۴‌اینچ')).toBe('کتاب یکی 14 اینچ');
  });

  it('creates stable ASCII slugs from Latin and Persian text', () => {
    expect(slugify('Laptop A 16 GB')).toBe('laptop-a-16-gb');
    expect(slugify('لپ‌تاپ نمونه ۱۴')).toBe('lp-tap-nmvnh-14');
    expect(slugify('!!!')).toBe('item');
  });
});
