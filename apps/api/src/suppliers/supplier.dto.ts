import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsEmail, IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, Min, MaxLength, MinLength } from 'class-validator';
import { SupplierStatus, SnapshotVerificationStatus } from '@prisma/client';

export class CreateSupplierCategoryDto {
  @IsString() @Matches(/^[a-z0-9][a-z0-9-]{1,79}$/) key!: string;
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
}

export class UpdateSupplierCategoryDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class CreateSupplierDto {
  @IsOptional() @IsUUID('4') categoryId?: string;
  @IsString() @MinLength(2) @MaxLength(160) name!: string;
  @IsOptional() @IsString() @MaxLength(200) legalName?: string;
  @IsOptional() @IsString() @MaxLength(120) contactName?: string;
  @IsOptional() @IsEmail() @MaxLength(254) email?: string;
  @IsOptional() @IsString() @Matches(/^\+?[0-9][0-9 ()-]{4,38}$/) phone?: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
  @IsOptional() @IsString() @MaxLength(240) paymentTerms?: string;
  @IsOptional() @IsString() @MaxLength(4000) privateNotes?: string;
}

export class UpdateSupplierDto extends PartialType(CreateSupplierDto) {}

export class SetSupplierStatusDto {
  @IsEnum(SupplierStatus) status!: SupplierStatus;
  @IsString() @MinLength(3) @MaxLength(240) reason!: string;
}

export class ArchiveSupplierDto {
  @IsString() @MinLength(3) @MaxLength(240) reason!: string;
}

export class CreateSupplierOfferDto {
  @IsUUID('4') variantId!: string;
  @IsOptional() @IsString() @MaxLength(120) supplierSku?: string;
  @IsOptional() @IsBoolean() customerOrderable?: boolean;
  @IsOptional() @IsInt() @Min(0) @Max(365) leadTimeDays?: number;
  @IsOptional() @IsString() @Matches(/^\d{1,16}(?:\.\d{1,8})?$/) purchaseAmount?: string;
  @IsOptional() @IsString() @Matches(/^[A-Z]{3}$/) purchaseCurrencyCode?: string;
  @IsOptional() @IsString() @MaxLength(80) source?: string;
  @IsOptional() @IsString() @MinLength(3) @MaxLength(240) reason?: string;
}

export class UpdateSupplierOfferDto {
  @IsOptional() @IsString() @MaxLength(120) supplierSku?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsBoolean() customerOrderable?: boolean;
  @IsOptional() @IsInt() @Min(0) @Max(365) leadTimeDays?: number | null;
}

export class ChangeSupplierCostDto {
  @IsString() @Matches(/^\d{1,16}(?:\.\d{1,8})?$/) amount!: string;
  @IsString() @Matches(/^[A-Z]{3}$/) currencyCode!: string;
  @IsString() @MinLength(3) @MaxLength(80) source!: string;
  @IsString() @MinLength(3) @MaxLength(240) reason!: string;
}

export class CreateSupplierSnapshotDto {
  @IsOptional() @IsInt() @Min(0) @Max(1000000000) quantity?: number | null;
  @IsString() @MinLength(2) @MaxLength(120) source!: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
  @IsOptional() @IsDateString() reportedAt?: string;
}

export class ReviewSupplierSnapshotDto {
  @IsEnum(SnapshotVerificationStatus) status!: SnapshotVerificationStatus;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}
