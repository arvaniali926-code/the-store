import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

@Catch()
export class SafeHttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();
    const correlationId = randomUUID();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = exception instanceof HttpException ? exception.getResponse() : undefined;
    let code = 'INTERNAL_ERROR';
    let message = 'درخواست انجام نشد. شناسه پیگیری را برای مدیر نگه دارید.';
    if (typeof body === 'string') message = body;
    else if (body && typeof body === 'object') {
      const record = body as Record<string, unknown>;
      const rawMessage = record.message;
      if (typeof rawMessage === 'string') message = rawMessage;
      else if (Array.isArray(rawMessage)) message = rawMessage.filter((entry) => typeof entry === 'string').join(' ');
      if (typeof record.code === 'string') code = record.code;
      else code = status === 400 ? 'VALIDATION_ERROR' : status === 401 ? 'UNAUTHENTICATED' : status === 403 ? 'FORBIDDEN' : status === 404 ? 'NOT_FOUND' : status === 409 ? 'CONFLICT' : 'REQUEST_FAILED';
    }
    if (status >= 500) console.error(JSON.stringify({ correlationId, path: request.path, method: request.method, status, errorType: exception instanceof Error ? exception.name : 'UnknownError' }));
    response.status(status).json({ error: { code, message, correlationId } });
  }
}
