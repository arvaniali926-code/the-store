import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { RawCatalogQuery } from '../common/catalog-helpers';
import { CatalogService } from './catalog.service';
import { MediaService } from './media.service';

@ApiTags('public catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService, private readonly media: MediaService) {}

  @Get('products')
  @ApiOperation({ summary: 'Search and filter published catalog products only' })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'brand', required: false, description: 'Brand slug' })
  @ApiQuery({ name: 'category', required: false, description: 'Category slug' })
  @ApiQuery({ name: 'minPriceToman', required: false })
  @ApiQuery({ name: 'maxPriceToman', required: false })
  @ApiQuery({ name: 'sort', required: false, enum: ['newest', 'price-asc', 'price-desc', 'title'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  async listProducts(@Req() request: Request) {
    return this.catalog.listPublicProducts(request.query as RawCatalogQuery);
  }

  @Get('products/:slug')
  @ApiOperation({ summary: 'Read a published product by its stable slug' })
  async getProduct(@Param('slug') slug: string) {
    return this.catalog.getPublicProduct(slug);
  }

  @Get('brands')
  @ApiOperation({ summary: 'List brands with currently published catalog products' })
  async brands() {
    return this.catalog.listPublicBrands();
  }

  @Get('categories')
  @ApiOperation({ summary: 'List categories with currently published catalog products' })
  async categories() {
    return this.catalog.listPublicCategories();
  }

  @Get('filters')
  @ApiOperation({ summary: 'List active, filterable specification definitions for the catalog' })
  @ApiQuery({ name: 'category', required: false, description: 'Category slug' })
  async filters(@Query('category') category?: string) {
    return this.catalog.listPublicFilters(category);
  }

  @Get('media/:id')
  @ApiOperation({ summary: 'Serve a media asset only while its product is publicly published' })
  async publicMedia(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Res() response: Response) {
    const file = await this.media.streamPublic(id);
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', file.sizeBytes);
    response.setHeader('Cache-Control', file.cacheControl);
    response.setHeader('ETag', file.etag);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.status(200).send(file.buffer);
  }
}
