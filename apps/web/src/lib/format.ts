import type { MoneyView, PublicAvailability } from './types';

export function formatInteger(value: string | number | bigint, locale = 'fa-IR'): string {
  try {
    const integer = typeof value === 'bigint' ? value : BigInt(String(value));
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(integer);
  } catch {
    return '—';
  }
}

export function formatToman(money: MoneyView | null | undefined): string {
  if (!money || money.display.unit !== 'TOMAN' || money.display.exact !== true) return 'قیمت اعلام نشده';
  return `${formatInteger(money.display.amount)} تومان`;
}

export function formatSpecification(key: string, value: string | null, unit: string | null): string {
  if (value === null) return 'ثبت نشده';
  const display = new Map<string, string>([
    ['integrated', 'گرافیک مجتمع · نمونه'],
    ['dedicated', 'گرافیک مستقل · نمونه'],
  ]).get(value) ?? value;
  const unitLabel: Record<string, string> = { GB: 'گیگابایت', IN: 'اینچ' };
  const localized = /^\d+$/.test(value) ? formatInteger(value) : value;
  return unit ? `${localized} ${unitLabel[unit] ?? unit}` : display;
}

export function formatAvailability(status: PublicAvailability): string {
  return ({
    READY_TO_SHIP: 'موجودی فیزیکی ثبت‌شده',
    ORDERABLE: 'قابل سفارش طبق سیاست فعال',
    OUT_OF_STOCK: 'ناموجود · گزارش‌های تازه و تأییدشده',
    STALE: 'گزارش موجودی کهنه',
    UNKNOWN: 'وضعیت موجودی نامعلوم',
  })[status];
}

export function priceRangeLabel(min: MoneyView, max: MoneyView): string {
  if (min.display.amount === max.display.amount) return formatToman(min);
  return `${formatInteger(min.display.amount)} تا ${formatInteger(max.display.amount)} تومان`;
}
