import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CatalogPublicationStatus, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp, { Metadata } from 'sharp';
import { appendAudit } from '../common/audit';
import { PrismaService } from '../prisma/prisma.service';
import { UploadMediaDto } from './dto/media.dto';

export interface UploadedImage {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

@Injectable()
export class MediaService {
  private readonly mediaRoot: string;

  constructor(private readonly prisma: PrismaService, config: ConfigService) {
    const configured = config.get<string>('MEDIA_ROOT');
    this.mediaRoot = path.resolve(configured ?? path.join(process.cwd(), '../../.local/media'));
  }

  async upload(productId: string, file: UploadedImage, dto: UploadMediaDto, actorId: string) {
    if (!file?.buffer?.length) throw new BadRequestException('Choose an image file to upload.');
    if (file.size > 5 * 1024 * 1024 || file.buffer.byteLength > 5 * 1024 * 1024) {
      throw new BadRequestException('Image uploads are limited to 5 MiB.');
    }
    const extensionFormat: Record<string, string> = {
      'image/jpeg': 'jpeg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const expectedFormat = extensionFormat[file.mimetype];
    if (!expectedFormat) throw new BadRequestException('Only JPEG, PNG, and WebP image files are accepted.');

    let metadata: Metadata;
    try {
      metadata = await sharp(file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 }).metadata();
    } catch {
      throw new BadRequestException('The uploaded file is not a decodable image.');
    }
    if (
      metadata.format !== expectedFormat ||
      !metadata.width || !metadata.height ||
      metadata.width > 12_000 || metadata.height > 12_000 ||
      metadata.width * metadata.height > 40_000_000 ||
      (metadata.pages ?? 1) > 1
    ) {
      throw new BadRequestException('Image format, dimensions, or animation is not allowed.');
    }

    const product = await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true, publicationStatus: true } });
    if (!product) throw new NotFoundException('The requested catalog record was not found.');
    if (dto.variantId) {
      const variant = await this.prisma.productVariant.findFirst({ where: { id: dto.variantId, productId }, select: { id: true } });
      if (!variant) throw new BadRequestException('The selected variant does not belong to this product.');
    }

    const webp = await sharp(file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: 2400, height: 1800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    const id = randomUUID();
    const localAssetPath = `${id}.webp`;
    await mkdir(this.mediaRoot, { recursive: true, mode: 0o700 });
    const absolutePath = this.resolveSafePath(localAssetPath);
    await writeFile(absolutePath, webp.data, { flag: 'wx', mode: 0o600 });

    try {
      const record = await this.prisma.$transaction(async (tx) => {
        if (dto.isPrimary) await tx.mediaAsset.updateMany({ where: { productId }, data: { isPrimary: false } });
        const media = await tx.mediaAsset.create({
          data: {
            id,
            productId,
            variantId: dto.variantId,
            localAssetPath,
            mimeType: 'image/webp',
            sizeBytes: webp.data.byteLength,
            width: webp.info.width,
            height: webp.info.height,
            altText: dto.altText.trim(),
            sortOrder: await tx.mediaAsset.count({ where: { productId } }),
            isPrimary: dto.isPrimary ?? false,
            uploadedById: actorId,
          },
        });
        await appendAudit(tx, {
          actorId,
          action: 'MEDIA_UPLOADED',
          targetType: 'MediaAsset',
          targetId: media.id,
          afterData: { productId, variantId: media.variantId, mimeType: media.mimeType, sizeBytes: media.sizeBytes, width: media.width, height: media.height },
        });
        return media;
      });
      return this.toAdminMedia(record);
    } catch (error) {
      await rm(absolutePath, { force: true });
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new BadRequestException('This image could not be registered in the catalog.');
      throw error;
    }
  }

  async delete(productId: string, mediaId: string, actorId: string) {
    const existing = await this.prisma.mediaAsset.findFirst({ where: { id: mediaId, productId } });
    if (!existing) throw new NotFoundException('The requested image was not found.');
    const absolutePath = existing.localAssetPath ? this.resolveSafePath(existing.localAssetPath) : null;
    await this.prisma.$transaction(async (tx) => {
      await tx.mediaAsset.delete({ where: { id: mediaId } });
      const remaining = await tx.mediaAsset.count({ where: { productId } });
      if (remaining === 0) {
        const product = await tx.product.findUnique({ where: { id: productId }, select: { publicationStatus: true } });
        if (product && (product.publicationStatus === CatalogPublicationStatus.PUBLISHED || product.publicationStatus === CatalogPublicationStatus.IN_REVIEW)) {
          await tx.product.update({ where: { id: productId }, data: { publicationStatus: CatalogPublicationStatus.DRAFT, publishedAt: null, publishedById: null } });
        }
      }
      await appendAudit(tx, {
        actorId,
        action: 'MEDIA_DELETED',
        targetType: 'MediaAsset',
        targetId: mediaId,
        beforeData: { productId, mimeType: existing.mimeType, altText: existing.altText },
        afterData: { remainingMediaCount: remaining },
      });
    });
    if (absolutePath) await rm(absolutePath, { force: true });
    return { id: mediaId, deleted: true };
  }

  async streamPublic(mediaId: string) {
    const record = await this.prisma.mediaAsset.findFirst({
      where: { id: mediaId, product: { publicationStatus: CatalogPublicationStatus.PUBLISHED, brand: { isActive: true }, category: { isActive: true } } },
      select: { localAssetPath: true, mimeType: true, sizeBytes: true, createdAt: true },
    });
    if (!record) throw new NotFoundException('The requested image was not found.');
    return this.readStored(record.localAssetPath, record.mimeType, record.sizeBytes, record.createdAt);
  }

  async streamAdmin(mediaId: string) {
    const record = await this.prisma.mediaAsset.findUnique({
      where: { id: mediaId },
      select: { localAssetPath: true, mimeType: true, sizeBytes: true, createdAt: true },
    });
    if (!record) throw new NotFoundException('The requested image was not found.');
    return this.readStored(record.localAssetPath, record.mimeType, record.sizeBytes, record.createdAt);
  }

  get storageDirectory(): string {
    return this.mediaRoot;
  }

  private async readStored(localAssetPath: string | null, mimeType: string, sizeBytes: number, createdAt: Date) {
    if (!localAssetPath) throw new NotFoundException('The requested image is not available.');
    try {
      const buffer = await readFile(this.resolveSafePath(localAssetPath));
      if (buffer.byteLength !== sizeBytes) throw new Error('Stored media size does not match metadata.');
      return {
        buffer,
        mimeType,
        sizeBytes,
        etag: `W/\"${createdAt.getTime().toString(16)}-${sizeBytes.toString(16)}\"`,
        cacheControl: 'public, max-age=86400, immutable',
      };
    } catch {
      throw new NotFoundException('The requested image is not available.');
    }
  }

  private resolveSafePath(relativePath: string): string {
    if (path.isAbsolute(relativePath) || relativePath.includes('..')) throw new BadRequestException('Unsafe local media path.');
    const resolved = path.resolve(this.mediaRoot, relativePath);
    if (!resolved.startsWith(`${this.mediaRoot}${path.sep}`)) throw new BadRequestException('Unsafe local media path.');
    return resolved;
  }

  private toAdminMedia(media: { id: string; productId: string; variantId: string | null; altText: string; mimeType: string; sizeBytes: number; width: number; height: number; isPrimary: boolean; sortOrder: number; createdAt: Date }) {
    return {
      id: media.id,
      productId: media.productId,
      variantId: media.variantId,
      url: `/api/v1/admin/catalog/media/${media.id}`,
      altText: media.altText,
      mimeType: media.mimeType,
      sizeBytes: media.sizeBytes,
      width: media.width,
      height: media.height,
      isPrimary: media.isPrimary,
      sortOrder: media.sortOrder,
      createdAt: media.createdAt.toISOString(),
    };
  }
}
