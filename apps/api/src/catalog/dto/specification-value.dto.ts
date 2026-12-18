import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsOptional, IsString, Length } from 'class-validator';
import { SpecificationInputValue } from '../../common/validation';

export class SpecificationValueDto {
  @ApiProperty({ example: 'ramGb' })
  @IsString()
  @Length(1, 80)
  key!: string;

  @ApiProperty({ oneOf: [{ type: 'string' }, { type: 'boolean' }], example: '16' })
  @IsDefined()
  value!: SpecificationInputValue;

  @ApiProperty({ required: false, maxLength: 240, description: 'Synthetic or staff-verified source note; never exposed publicly.' })
  @IsOptional()
  @IsString()
  @Length(1, 240)
  source?: string;
}
