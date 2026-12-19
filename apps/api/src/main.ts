import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import express, { NextFunction, Request as ExpressRequest, Response as ExpressResponse } from 'express';
import { AppModule } from './app.module';
import { SafeHttpExceptionFilter } from './common/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bodyParser: false, bufferLogs: true });
  const config = app.get(ConfigService);
  const appInstance = app.getHttpAdapter().getInstance();
  appInstance.disable('x-powered-by');
  app.use(express.json({ limit: '1mb', strict: true }));
  app.use(express.urlencoded({ extended: false, limit: '32kb', parameterLimit: 100 }));
  app.use(cookieParser());
  app.use((request: ExpressRequest, response: ExpressResponse, next: NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'same-origin');
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    const isSwaggerUi = request.path === '/api/docs' || request.path.startsWith('/api/docs/');
    response.setHeader(
      'Content-Security-Policy',
      isSwaggerUi
        ? "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"
        : "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    response.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
    transform: true,
    stopAtFirstError: false,
  }));
  app.useGlobalFilters(new SafeHttpExceptionFilter());
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('The Store Catalog, Supplier & Inventory API')
    .setDescription('Versioned catalog, customer trial orders, local payment simulation, shipment records, after-sales requests, and secured administrator commerce/supplier/inventory APIs. No bank, carrier, supplier, or outbound notification provider is connected; demo data are synthetic.')
    .setVersion('1.0.0')
    .addCookieAuth('store_admin_session', { type: 'apiKey', in: 'cookie' }, 'administrator-session')
    .build();
  const openApiDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, openApiDocument, { jsonDocumentUrl: 'api/docs-json', swaggerOptions: { persistAuthorization: false } });

  const port = Number(config.get<string>('API_PORT') ?? '3001');
  const host = config.get<string>('API_HOST') ?? '0.0.0.0';
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('API_PORT must be a valid TCP port.');
  await app.listen(port, host);
  console.log(`Catalog API listening on ${host}:${port}; interactive docs at /api/docs`);
}

void bootstrap();
