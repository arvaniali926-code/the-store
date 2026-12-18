import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UploadMediaDto } from './media.dto';

describe('multipart media DTO', () => {
  it('preserves an explicit false string instead of coercing it to true', async () => {
    const dto = plainToInstance(UploadMediaDto, {
      altText: 'تصویر ساختگی نمونه',
      isPrimary: 'false',
    });

    expect(dto.isPrimary).toBe(false);
    await expect(validate(dto)).resolves.toEqual([]);

    const invalid = plainToInstance(UploadMediaDto, {
      altText: 'تصویر ساختگی نمونه',
      isPrimary: 'yes',
    });
    await expect(validate(invalid)).resolves.toHaveLength(1);
  });
});
