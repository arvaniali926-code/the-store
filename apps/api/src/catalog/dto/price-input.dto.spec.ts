import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateVariantDto } from './create-product.dto';
import { PriceChangeDto } from './price-change.dto';

describe('Toman input DTOs', () => {
  it('accepts Persian and Arabic-Indic digits that the exact-money parser can normalize', async () => {
    for (const [index, priceToman] of ['۶۸۹۰۰۰۰۰', '٦٨٩٠٠٠٠٠'].entries()) {
      const createVariant = Object.assign(new CreateVariantDto(), {
        sku: `DEMO-NEW-00${index + 1}`,
        label: 'پیکربندی نمونه',
        priceToman,
      });
      const priceChange = Object.assign(new PriceChangeDto(), {
        priceToman,
        reason: 'قیمت ساختگی برای آزمون محلی',
      });

      await expect(validate(createVariant)).resolves.toEqual([]);
      await expect(validate(priceChange)).resolves.toEqual([]);
    }
  });
});
