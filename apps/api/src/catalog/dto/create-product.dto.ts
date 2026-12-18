import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsOptional, IsString, IsUUID, Length, Matches, MaxLength, ValidateNested } from 'class-validator';
import { SpecificationValueDto } from './specification-value.dto';

export class CreateVariantDto {
  @ApiProperty({ example: 'DEMO-A14-001' })
  @IsString()
  @Matches(/^[A-Za-z0-9][A-Za-z0-9._-]{2,99}$/)
  sku!: string;

  @ApiPropertyOptional({ example: 'MODEL-SAMPLE-A14' })
  @IsOptional()
  @IsString()
  @Length(1, 120)
  partNumber?: string;

  @ApiProperty({ example: '۱۶ گیگابایت / ۵۱۲ گیگابایت' })
  @IsString()
  @Length(1, 140)
  label!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @ApiPropertyOptional({ example: '68900000', description: 'Whole Toman amount. Converted to integer Rial using 1 Toman = 10 Rial.' })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9۰-۹٠-٩]{1,15}$/)
  priceToman?: string;

  @ApiPropertyOptional({ type: [SpecificationValueDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecificationValueDto)
  specifications?: SpecificationValueDto[];
}

export class CreateProductDto {
  @ApiProperty()
  @IsUUID()
  brandId!: string;

  @ApiProperty()
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ example: 'لپ‌تاپ نمونه ۱۴ اینچی' })
  @IsString()
  @Length(4, 180)
  title!: string;

  @ApiProperty({ example: 'مدل آزمایشی A14' })
  @IsString()
  @Length(2, 180)
  modelName!: string;

  @ApiProperty({ example: 'یک مدل ساختگی برای نمایش کاتالوگ.' })
  @IsString()
  @Length(8, 360)
  shortDescription!: string;

  @ApiProperty({ example: 'تمام مشخصات این محصول ساختگی است و برای خرید واقعی نیست.' })
  @IsString()
  @Length(10, 12_000)
  description!: string;

  @ApiPropertyOptional({ example: 'sample-laptop-14' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  @MaxLength(220)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 180)
  seoTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 320)
  seoDescription?: string;

  @ApiProperty({ type: [CreateVariantDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateVariantDto)
  variants!: CreateVariantDto[];
}
