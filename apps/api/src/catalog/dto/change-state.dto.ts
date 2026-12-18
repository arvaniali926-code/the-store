import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class ChangeStateDto {
  @ApiPropertyOptional({ maxLength: 240, example: 'بازبینی محتوای نمونه تکمیل شد.' })
  @IsOptional()
  @IsString()
  @Length(5, 240)
  reason?: string;
}
