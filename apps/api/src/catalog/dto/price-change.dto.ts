import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, Length, Matches } from 'class-validator';

export class PriceChangeDto {
  @ApiProperty({ example: '68900000', description: 'A whole Toman amount, stored as an exact integer Rial value.' })
  @IsString()
  @Matches(/^[0-9۰-۹٠-٩]{1,15}$/)
  priceToman!: string;

  @ApiProperty({ example: 'بازبینی ساختگی قیمت در دادهٔ آزمایشی' })
  @IsString()
  @Length(5, 240)
  reason!: string;

  @ApiPropertyOptional({ example: '2027-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsISO8601()
  validUntil?: string;
}
