import { BadRequestException, Injectable } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service';

export type Product = Awaited<ReturnType<CatalogService['listPublicProducts']>>['items'][number];
const unavailable = new Set(['OUT_OF_STOCK', 'STALE', 'UNKNOWN']);

/** Deterministic local advisory logic. No model/provider call is made. */
@Injectable()
export class IntelligenceService {
  constructor(private readonly catalog: CatalogService) {}

  async discover(input: unknown) {
    const request = this.validate(input);
    const products = (await this.catalog.listPublicProducts({ page: '1', pageSize: '100', sort: 'newest' })).items;
    const criteria = this.extract(request);
    const suggestions = products
      .filter((p) => !unavailable.has(p.availability))
      .map((p) => {
        const variant = p.variants.find((v) => v.isDefault) ?? p.variants[0];
        const priceToman = variant?.price?.display.amount ? Number(variant.price.display.amount) : null;
        const specs = variant?.specifications ?? [];
        const tokens = this.tokens(`${p.title} ${p.brand.name} ${p.category.name} ${p.shortDescription} ${specs.map(s => `${s.key} ${s.label} ${s.value ?? ''}`).join(' ')}`);
        const matched = criteria.terms.filter(t => tokens.includes(t));
        const withinBudget = criteria.maxBudgetToman === null || (priceToman !== null && priceToman <= criteria.maxBudgetToman);
        const score = matched.length + (withinBudget && criteria.maxBudgetToman !== null ? 2 : 0) + (p.availability === 'READY_TO_SHIP' ? 1 : 0);
        return { product: p, score, matched, priceToman, withinBudget, missing: criteria.specKeys.filter(key => !specs.some(s => this.tokens(`${s.key} ${s.label}`).includes(key))) };
      })
      .filter(x => x.withinBudget && x.score > 0)
      .sort((a,b) => b.score-a.score).slice(0, 8)
      .map(x => ({ slug: x.product.slug, title: x.product.title, brand: x.product.brand.name, availability: x.product.availability, price: x.product.priceRange, reasons: x.matched.length ? x.matched : ['در محدودهٔ بودجهٔ اعلام‌شده'], compromises: [...(x.missing.length ? [`مشخصات ثبت‌نشده: ${x.missing.join('، ')}`] : []), ...(x.product.availability !== 'READY_TO_SHIP' ? ['موجودی آمادهٔ ارسال تأیید نشده است'] : [])] }));
    return { mode: 'deterministic-local-advisory', criteria, results: suggestions, notice: 'پیشنهادها با قواعد محلی و اطلاعات ثبت‌شدهٔ کاتالوگ ساخته شده‌اند؛ مدل هوش مصنوعی استفاده نشده است. قیمت و موجودی را در صفحهٔ محصول دوباره بررسی کنید.' };
  }

  async compare(input: unknown) {
    if (!Array.isArray(input) || input.length < 2 || input.length > 4 || input.some(x => typeof x !== 'string' || x.length > 140)) throw new BadRequestException('برای مقایسه ۲ تا ۴ شناسهٔ محصول معتبر لازم است.');
    const wanted = [...new Set(input as string[])];
    const items = (await this.catalog.listPublicProducts({ page: '1', pageSize: '100', sort: 'newest' })).items.filter(p => wanted.includes(p.slug));
    return { mode: 'catalog-backed', items: items.map(p => ({ slug: p.slug, title: p.title, availability: p.availability, price: p.priceRange, specifications: (p.variants.find(v=>v.isDefault) ?? p.variants[0])?.specifications ?? [] })), missingSlugs: wanted.filter(s => !items.some(p=>p.slug===s)), notice: 'مقادیر فقط از مشخصات محصول منتشرشده آمده‌اند؛ «ثبت نشده» به‌معنای نامعلوم است، نه صفر.' };
  }

  support(input: unknown) {
    const question = this.validate(input);
    const lower = question.toLocaleLowerCase();
    if (/گارانتی|وارانتی|مرجوع|بازگشت|refund|warranty|return|ارسال|shipping|پرداخت|payment/.test(lower)) return { mode: 'grounded-local-support', answer: null, grounded: false, escalation: true, notice: 'در این محیط اطلاعات مصوب و قابل استناد دربارهٔ سیاست گارانتی، مرجوعی، ارسال یا پرداخت در دسترس نیست. لطفاً با پشتیبانی انسانی تماس بگیرید؛ پاسخی حدسی ارائه نمی‌شود.' };
    return { mode: 'grounded-local-support', answer: null, grounded: false, escalation: true, notice: 'پاسخ تأییدشده‌ای در منابع محلی این دستیار یافت نشد. برای پاسخ دقیق به پشتیبانی انسانی ارجاع دهید.' };
  }

  private validate(value: unknown): string {
    if (typeof value !== 'string' || !value.trim() || value.length > 1200) throw new BadRequestException('متن درخواست باید بین ۱ تا ۱۲۰۰ نویسه باشد.');
    return value.trim();
  }
  private extract(text: string) {
    const digits = text.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٬،]/g, '').match(/(?:بودجه|حداکثر|تا)\s*(\d{5,})/);
    const num = digits ? Number(digits[1]) : null;
    const maxBudgetToman = num === null ? null : (num > 1_000_000_000 ? Math.floor(num / 10) : num);
    const terms = this.tokens(text).filter(t => t.length > 2);
    return { terms: [...new Set(terms)].slice(0, 12), maxBudgetToman, specKeys: ['ram','memory','حافظه','storage','ssd','gpu','گرافیک','cpu','پردازنده','weight','وزن','battery','باتری'].filter(k => this.tokens(text).includes(k)) };
  }
  private tokens(text: string) { return text.toLocaleLowerCase().replace(/[يى]/g,'ی').replace(/[ك]/g,'ک').split(/[^\p{L}\p{N}]+/u).filter(Boolean); }
}
