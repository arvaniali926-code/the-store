import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';

export enum InventoryMovementType {
  RECEIPT = 'RECEIPT',
  ADJUSTMENT = 'ADJUSTMENT',
  RESERVE = 'RESERVE',
  RELEASE = 'RELEASE',
  DISPATCH = 'DISPATCH',
  CONDITION_CHANGE = 'CONDITION_CHANGE',
  SAFETY_STOCK = 'SAFETY_STOCK',
}

export class InventoryMovementDto {
  @IsEnum(InventoryMovementType) eventType!: InventoryMovementType;
  @IsOptional() @IsInt() @Min(-1000000000) @Max(1000000000) onHandDelta?: number;
  @IsOptional() @IsInt() @Min(-1000000000) @Max(1000000000) reservedDelta?: number;
  @IsOptional() @IsInt() @Min(-1000000000) @Max(1000000000) quarantinedDelta?: number;
  @IsOptional() @IsInt() @Min(-1000000000) @Max(1000000000) damagedDelta?: number;
  @IsOptional() @IsInt() @Min(-1000000000) @Max(1000000000) safetyStockDelta?: number;
  @IsString() @MinLength(3) @MaxLength(240) reason!: string;
  @IsString() @MinLength(2) @MaxLength(160) reference!: string;
  @IsOptional() @IsUUID('4') supplierOfferId?: string;
}

export class UpdateInventoryPolicyDto {
  @IsOptional() @IsInt() @Min(1) @Max(10080) supplierSnapshotTtlMinutes?: number | null;
  @IsOptional() @IsBoolean() supplierStockOrderable?: boolean;
}

export class CreateDiscrepancyDto {
  @IsOptional() @IsInt() @Min(0) @Max(1000000000) expectedCount?: number | null;
  @IsInt() @Min(0) @Max(1000000000) observedCount!: number;
  @IsString() @MinLength(2) @MaxLength(120) source!: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

export class ResolveDiscrepancyDto {
  @IsString() @MinLength(3) @MaxLength(500) notes!: string;
}

export class UpdateAlertRuleDto {
  @IsInt() @Min(0) @Max(1000000000) threshold!: number;
  @IsBoolean() isActive!: boolean;
}
