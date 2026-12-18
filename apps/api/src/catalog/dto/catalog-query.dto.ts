import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CatalogQueryDto {
  @IsOptional() @IsString() @MaxLength(120) q?: string;
  @IsOptional() @IsString() @MaxLength(180) brand?: string;
  @IsOptional() @IsString() @MaxLength(180) category?: string;
  @IsOptional() @IsString() @MaxLength(20) minPriceToman?: string;
  @IsOptional() @IsString() @MaxLength(20) maxPriceToman?: string;
  @IsOptional() @IsIn(['newest', 'price-asc', 'price-desc', 'title']) sort?: string;
  @IsOptional() @IsString() page?: string;
  @IsOptional() @IsString() pageSize?: string;
}
