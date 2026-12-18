import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { SpecificationValueDto } from './specification-value.dto';

export class UpdateVariantSpecificationsDto {
  @ApiProperty({ type: [SpecificationValueDto] })
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => SpecificationValueDto)
  specifications!: SpecificationValueDto[];
}
