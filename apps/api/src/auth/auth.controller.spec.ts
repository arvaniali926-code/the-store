import { describe, expect, it } from 'vitest';
import { AuthController } from './auth.controller';

describe('administrator login abuse protection', () => {
  it('limits authentication attempts to five per minute', () => {
    expect(Reflect.getMetadata('THROTTLER:LIMITdefault', AuthController.prototype.login)).toBe(5);
    expect(Reflect.getMetadata('THROTTLER:TTLdefault', AuthController.prototype.login)).toBe(60_000);
  });
});
