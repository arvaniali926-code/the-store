import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class UploadMediaDto {
  @ApiProperty({ example: 'تصویرسازی ساختگی لپ‌تاپ نمونه ۱۴ اینچی' })
  @IsString()
  @Length(4, 240)
  altText!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  variantId?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value)
  @IsBoolean()
  isPrimary?: boolean;
}
