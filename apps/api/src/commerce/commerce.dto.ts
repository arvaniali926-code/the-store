import { IsArray, IsBoolean, IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { AfterSalesStatus, AfterSalesType, ShippingStatus } from '@prisma/client';
import type { SimulatorOutcome } from './payment-gateway';

export class SimulatePaymentDto {
  @IsString() @MinLength(8) @MaxLength(100) idempotencyKey!: string;
  @IsEnum(['SUCCESS', 'FAILURE', 'CANCEL']) outcome!: SimulatorOutcome;
}
export class RefundDto {
  @IsString() @MinLength(1) @MaxLength(30) amountMinor!: string;
  @IsString() @MinLength(8) @MaxLength(100) idempotencyKey!: string;
}
export class CreateShipmentDto {
  @IsUUID('4') orderId!: string;
  @IsUUID('4') methodId!: string;
  @IsString() @MinLength(8) @MaxLength(100) idempotencyKey!: string;
}
export class ChangeShipmentDto {
  @IsEnum(ShippingStatus) status!: ShippingStatus;
  @IsOptional() @IsString() @MaxLength(120) trackingCode?: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
export class ShippingMethodDto {
  @IsString() @MinLength(2) @MaxLength(40) code!: string;
  @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @IsString() @MinLength(2) @MaxLength(100) carrierLabel!: string;
  @IsString() @MinLength(1) @MaxLength(30) feeMinor!: string;
}
export class UpdateShippingMethodDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) carrierLabel?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(30) feeMinor?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
export class CreateAfterSalesDto {
  @IsUUID('4') orderId!: string;
  @IsEnum(AfterSalesType) type!: AfterSalesType;
  @IsString() @MinLength(2) @MaxLength(120) reason!: string;
  @IsString() @MinLength(2) @MaxLength(4000) description!: string;
  @IsString() @MinLength(8) @MaxLength(100) idempotencyKey!: string;
  @IsOptional() @IsArray() @IsString({ each: true }) evidenceUrls?: string[];
}
export class UpdateAfterSalesDto {
  @IsOptional() @IsEnum(AfterSalesStatus) status?: AfterSalesStatus;
  @IsOptional() @IsString() @MaxLength(4000) message?: string;
  @IsOptional() @IsBoolean() internal?: boolean;
}
