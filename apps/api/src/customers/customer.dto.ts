import { ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
export class RegisterCustomerDto { @IsEmail() @MaxLength(254) email!: string; @IsString() @MinLength(10) @MaxLength(72) password!: string; @IsString() @MinLength(2) @MaxLength(120) fullName!: string; @IsOptional() @Matches(/^09\d{9}$/) phone?: string; }
export class LoginCustomerDto { @IsEmail() @MaxLength(254) email!: string; @IsString() @MinLength(1) @MaxLength(72) password!: string; }
export class UpdateProfileDto { @IsOptional() @IsString() @MinLength(2) @MaxLength(120) fullName?: string; @IsOptional() @Matches(/^09\d{9}$/) phone?: string; }
export class ChangePasswordDto { @IsString() @MinLength(10) @MaxLength(72) currentPassword!: string; @IsString() @MinLength(10) @MaxLength(72) newPassword!: string; }
export class AddressDto { @IsString() @MinLength(1) @MaxLength(60) title!: string; @IsString() @MinLength(2) @MaxLength(120) recipientName!: string; @Matches(/^09\d{9}$/) phone!: string; @IsString() @MinLength(2) @MaxLength(80) province!: string; @IsString() @MinLength(2) @MaxLength(80) city!: string; @IsString() @MinLength(8) @MaxLength(1000) address!: string; @Matches(/^\d{10}$/) postalCode!: string; @IsOptional() @IsBoolean() isDefault?: boolean; }
export class CartItemDto { @IsUUID('4') variantId!: string; @IsInt() @Min(1) @Max(10) quantity!: number; }
export class ImportWishlistDto { @IsArray() @ArrayMaxSize(100) @IsString({each:true}) slugs!: string[]; }
export class UpdateCartQuantityDto { @IsInt() @Min(1) @Max(10) quantity!: number; }
export class CheckoutDto { @IsUUID('4') addressId!: string; @IsString() @Matches(/^\d{1,24}$/) expectedTotalRial!: string; @IsString() @MinLength(8) @MaxLength(100) idempotencyKey!: string; }
