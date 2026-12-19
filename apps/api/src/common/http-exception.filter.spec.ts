import { ArgumentsHost, HttpException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SafeHttpExceptionFilter } from './http-exception.filter';

describe('SafeHttpExceptionFilter', () => {
  afterEach(() => vi.restoreAllMocks());
  it('does not write untrusted exception messages to server logs', () => {
    const errorMessage = 'sensitive-value-from-database';
    const error = new Error(errorMessage);
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const response = { status };
    const request = { path: '/api/v1/customer/login', method: 'POST' };
    const host = { switchToHttp: () => ({ getResponse: () => response, getRequest: () => request }) } as unknown as ArgumentsHost;
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    new SafeHttpExceptionFilter().catch(error, host);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).not.toContain(errorMessage);
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.objectContaining({ code: 'INTERNAL_ERROR' }) }));
  });
  it('returns handled validation errors without server error logging', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const host = { switchToHttp: () => ({ getResponse: () => ({ status }), getRequest: () => ({ path: '/api/v1/x', method: 'POST' }) }) } as unknown as ArgumentsHost;
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    new SafeHttpExceptionFilter().catch(new HttpException('invalid input', 400), host);
    expect(log).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(400);
  });
});
