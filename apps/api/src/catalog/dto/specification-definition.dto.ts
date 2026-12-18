import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SpecificationValueType } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsOptional, IsString, Length, Matches, Max, MaxLength, Min } from 'class-validator';

export class CreateSpecificationDefinitionDto {
  @ApiProperty({ example: 'ramGb' })
  @IsString()
  @Matches(/^[a-z][a-zA-Z0-9]{0,79}$/)
  key!: string;

  @ApiProperty({ example: 'حافظهٔ رم' })
  @IsString()
  @Length(2, 120)
  label!: string;

  @ApiProperty({ example: 'memory' })
  @IsString()
  @Matches(/^[a-z][a-zA-Z0-9_-]{0,79}$/)
  groupKey!: string;

  @ApiProperty({ enum: SpecificationValueType })
  @IsEnum(SpecificationValueType)
  valueType!: SpecificationValueType;

  @ApiPropertyOptional({ example: 'GB' })
  @IsOptional()
  @IsString()
  @Length(1, 32)
  unitCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isSearchable?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;

  @ApiPropertyOptional({ type: [String], example: ['8', '16', '32'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  enumOptions?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(100_000)
  sortOrder?: number;
}

export class UpdateSpecificationDefinitionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(2, 120)
  label?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^[a-z][a-zA-Z0-9_-]{0,79}$/)
  groupKey?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 32)
  unitCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isSearchable?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  enumOptions?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(100_000)
  sortOrder?: number;
}
