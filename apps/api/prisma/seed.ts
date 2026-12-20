import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { AdminRole, CatalogPublicationStatus, Prisma, PrismaClient, SpecificationValueType, VerificationStatus } from '@prisma/client';
import { normalizeSearch } from '../src/common/normalization';
import { tomanToRial } from '../src/common/money';

const DEMO_ADMIN_ID = '00000000-0000-4000-8000-000000000001';
const DEMO_ADMIN_EMAIL = (process.env.DEMO_ADMIN_EMAIL ?? 'catalog@example.test').trim().toLowerCase();
const DEMO_ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD ?? 'local-demo-change-me';
const DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://store_local:local-only-not-a-credential@127.0.0.1:54329/store_local?schema=public';
const MEDIA_ROOT = path.resolve(process.env.MEDIA_ROOT ?? path.join(process.cwd(), '../../.local/media'));

if (process.env.NODE_ENV === 'production' || process.env.DEMO_MODE === 'false') {
  throw new Error('The synthetic demo seed is disabled in production and when DEMO_MODE=false.');
}
if (DEMO_ADMIN_PASSWORD.length < 12) throw new Error('DEMO_ADMIN_PASSWORD must contain at least 12 characters.');

const poolConfig: PrismaPg = new PrismaPg({ connectionString: DATABASE_URL, max: 1 });
const prisma = new PrismaClient({ adapter: poolConfig });

function svgLaptop(theme: { background: string; accent: string; screen: string; title: string }): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 620" role="img" aria-labelledby="title desc">
<title id="title">${theme.title}</title><desc id="desc">تصویرسازی برداری ساختگی یک لپ‌تاپ؛ تصویر محصول واقعی نیست.</desc>
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${theme.background}"/><stop offset="1" stop-color="#f7f8fb"/></linearGradient><linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${theme.screen}"/><stop offset="1" stop-color="#20243a"/></linearGradient><linearGradient id="base" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d8dbe3"/><stop offset="1" stop-color="#72798a"/></linearGradient><radialGradient id="orb"><stop stop-color="#fff3d8"/><stop offset=".3" stop-color="${theme.accent}"/><stop offset="1" stop-color="${theme.screen}"/></radialGradient><filter id="shadow"><feGaussianBlur stdDeviation="20"/></filter></defs>
<rect width="900" height="620" rx="38" fill="url(#bg)"/><circle cx="625" cy="168" r="150" fill="${theme.accent}" opacity=".13"/><ellipse cx="448" cy="488" rx="292" ry="24" fill="#293047" opacity=".2" filter="url(#shadow)"/>
<g transform="rotate(-7 450 330)"><rect x="224" y="106" width="452" height="306" rx="22" fill="#3d4353"/><rect x="239" y="121" width="422" height="278" rx="12" fill="url(#screen)"/><circle cx="462" cy="253" r="102" fill="url(#orb)"/><path d="M277 344c68-108 105-93 153-53 48 40 72 63 119 42 46-21 69-56 112-67v133H239v-28Z" fill="${theme.accent}" opacity=".4"/><path d="M254 147h132" stroke="#fff" stroke-opacity=".55" stroke-width="8" stroke-linecap="round"/><path d="M254 166h77" stroke="#fff" stroke-opacity=".27" stroke-width="6" stroke-linecap="round"/><rect x="198" y="411" width="504" height="18" rx="8" fill="#9097a5"/><path d="M170 430h560l-48 37H220Z" fill="url(#base)"/><path d="M371 432h158l-13 10H384Z" fill="#697080" opacity=".65"/></g>
<rect x="30" y="30" width="144" height="34" rx="17" fill="#fff" fill-opacity=".83"/><text x="102" y="52" text-anchor="middle" font-family="Tahoma,Arial,sans-serif" font-size="15" fill="#4b5362">تصویرسازی نمونه</text>
</svg>`;
}

const brands = [
  { name: 'برند آزمایشی آفتاب', slug: 'demo-aftab', color: '#796ff0' },
  { name: 'برند آزمایشی دریا', slug: 'demo-darya', color: '#5294d0' },
  { name: 'برند آزمایشی کوه', slug: 'demo-kooh', color: '#db9765' },
  { name: 'برند آزمایشی سپهر', slug: 'demo-sepehr', color: '#51a987' },
];

const categories = [
  { name: 'لپ‌تاپ‌های نمونه', slug: 'demo-laptops', description: 'شاخهٔ ریشه برای داده‌های ساختگی.' },
  { name: 'روزمره و دانشجویی', slug: 'demo-everyday', description: 'فقط دسته‌بندی نمایشی؛ taxonomy واقعی تأیید نشده.', parent: 'demo-laptops' },
  { name: 'بازی و کار گرافیکی', slug: 'demo-creative', description: 'فقط دسته‌بندی نمایشی؛ taxonomy واقعی تأیید نشده.', parent: 'demo-laptops' },
];

const definitionSeeds = [
  { key: 'cpuFamily', label: 'خانوادهٔ پردازنده', groupKey: 'performance', valueType: SpecificationValueType.TEXT, unitCode: null, isFilterable: true, options: null, required: true, sortOrder: 10 },
  { key: 'ramGb', label: 'حافظهٔ رم', groupKey: 'memory', valueType: SpecificationValueType.INTEGER, unitCode: 'GB', isFilterable: true, options: ['8', '16', '32', '64'], required: true, sortOrder: 20 },
  { key: 'storageGb', label: 'حافظهٔ ذخیره‌سازی', groupKey: 'memory', valueType: SpecificationValueType.INTEGER, unitCode: 'GB', isFilterable: true, options: ['256', '512', '1024', '2048'], required: true, sortOrder: 30 },
  { key: 'screenInches', label: 'اندازهٔ نمایشگر', groupKey: 'display', valueType: SpecificationValueType.DECIMAL, unitCode: 'IN', isFilterable: true, options: ['13.3', '14', '15.6', '16'], required: true, sortOrder: 40 },
  { key: 'graphicsType', label: 'نوع گرافیک', groupKey: 'graphics', valueType: SpecificationValueType.ENUM, unitCode: null, isFilterable: true, options: ['integrated', 'dedicated'], required: true, sortOrder: 50 },
];

const products = [
  { title: 'لپ‌تاپ نمونه ۱۴ اینچی سری A', modelName: 'مدل آزمایشی A14', slug: 'demo-laptop-a14', brand: 0, category: 'demo-everyday', short: 'مدل ساختگی برای نمایش جست‌وجو، مشخصات و فیلترها.', description: 'این رکورد کاملاً ساختگی است. نام، قیمت، مدل، مشخصات و تصویر برای آزمون رابط کاتالوگ ساخته شده‌اند و برای خرید یا تصمیم واقعی مناسب نیستند.', sku: 'DEMO-A14-001', partNumber: 'SAMPLE-A14', label: '۱۶ گیگابایت / ۵۱۲ گیگابایت', priceToman: '68900000', cpu: 'پردازندهٔ نمونه سری A', ram: '16', storage: '512', screen: '14', graphics: 'integrated', color: '#e8e4ff', accent: '#8b7ced', display: '#7369d9' },
  { title: 'لپ‌تاپ نمونه ۱۳ اینچی سری S', modelName: 'مدل آزمایشی S13', slug: 'demo-laptop-s13', brand: 1, category: 'demo-everyday', short: 'نمونهٔ دوم برای مقایسهٔ اندازه و قیمت ساختگی.', description: 'اطلاعات این محصول ساختگی است و هیچ عرضه، ضمانت یا موجودی واقعی را اعلام نمی‌کند.', sku: 'DEMO-S13-001', partNumber: 'SAMPLE-S13', label: '۱۶ گیگابایت / ۵۱۲ گیگابایت', priceToman: '58900000', cpu: 'پردازندهٔ نمونه سری S', ram: '16', storage: '512', screen: '13.3', graphics: 'integrated', color: '#dceef2', accent: '#63b7ad', display: '#497fa7' },
  { title: 'لپ‌تاپ نمونه ۱۵ اینچی سری C', modelName: 'مدل آزمایشی C15', slug: 'demo-laptop-c15', brand: 2, category: 'demo-everyday', short: 'رکورد ساختگی برای آزمون مرتب‌سازی قیمت.', description: 'این رکورد دادهٔ مصنوعی است؛ منبع فنی یا تصویر محصول واقعی پشت آن نیست.', sku: 'DEMO-C15-001', partNumber: 'SAMPLE-C15', label: '۳۲ گیگابایت / ۱ ترابایت', priceToman: '97900000', cpu: 'پردازندهٔ نمونه سری C', ram: '32', storage: '1024', screen: '15.6', graphics: 'integrated', color: '#dce9fb', accent: '#629bd2', display: '#4d67b7' },
  { title: 'لپ‌تاپ نمونه ۱۶ اینچی سری G', modelName: 'مدل آزمایشی G16', slug: 'demo-laptop-g16', brand: 2, category: 'demo-creative', short: 'مدل گرافیکی کاملاً خیالی برای نمایش فیلتر دسته.', description: 'برند، مشخصات، وضعیت انتشار، قیمت و تصویر این مدل ساختگی است. این فروشگاه هیچ موجودی یا امکان خریدی از آن اعلام نمی‌کند.', sku: 'DEMO-G16-001', partNumber: 'SAMPLE-G16', label: '۳۲ گیگابایت / ۱ ترابایت', priceToman: '112900000', cpu: 'پردازندهٔ نمونه سری G', ram: '32', storage: '1024', screen: '16', graphics: 'dedicated', color: '#f4e0d0', accent: '#df9360', display: '#a56b88' },
  { title: 'لپ‌تاپ نمونه ۱۵ اینچی سری P', modelName: 'مدل آزمایشی P15', slug: 'demo-laptop-p15', brand: 3, category: 'demo-creative', short: 'مدل ساختگی برای آزمون فیلتر گرافیک و حافظه.', description: 'این مدل و تمام مقادیر آن صرفاً محتوای تست هستند و پشتوانهٔ سازنده یا تأمین‌کننده ندارند.', sku: 'DEMO-P15-001', partNumber: 'SAMPLE-P15', label: '۳۲ گیگابایت / ۱ ترابایت', priceToman: '89900000', cpu: 'پردازندهٔ نمونه سری P', ram: '32', storage: '1024', screen: '15.6', graphics: 'dedicated', color: '#f5dfee', accent: '#ce82b3', display: '#6e6cae' },
  { title: 'لپ‌تاپ نمونه ۱۴ اینچی سری R', modelName: 'مدل آزمایشی R14', slug: 'demo-laptop-r14', brand: 0, category: 'demo-everyday', short: 'نمونهٔ خانواده و پیکربندی مستقل برای کاتالوگ.', description: 'مقادیر این مدل برای نمایش گردش کاتالوگ تولید شده‌اند و واقعی نیستند.', sku: 'DEMO-R14-001', partNumber: 'SAMPLE-R14', label: '۱۶ گیگابایت / ۵۱۲ گیگابایت', priceToman: '74900000', cpu: 'پردازندهٔ نمونه سری R', ram: '16', storage: '512', screen: '14', graphics: 'integrated', color: '#dbefe2', accent: '#5db18a', display: '#4c8e93' },
  { title: 'لپ‌تاپ نمونه ۱۷ اینچی سری X', modelName: 'مدل آزمایشی X17', slug: 'demo-laptop-x17', brand: 1, category: 'demo-creative', short: 'مدل خیالی بزرگ‌نمایش برای آزمون مشخصات گرافیکی.', description: 'تمام نام‌ها، قیمت، مشخصات و تصویر این محصول ساختگی‌اند؛ این رکورد اعلام موجودی یا پیشنهاد خرید نیست.', sku: 'DEMO-X17-001', partNumber: 'SAMPLE-X17', label: '۳۲ گیگابایت / ۲ ترابایت', priceToman: '129900000', cpu: 'پردازندهٔ نمونه سری X', ram: '32', storage: '2048', screen: '17.3', graphics: 'dedicated', color: '#e5e1f5', accent: '#8d70c8', display: '#b56e8e' },
  { title: 'لپ‌تاپ نمونه ۱۲ اینچی سری T', modelName: 'مدل آزمایشی T12', slug: 'demo-laptop-t12', brand: 3, category: 'demo-everyday', short: 'مدل خیالی سبک برای آزمون جست‌وجو و مقایسه.', description: 'محصول، سازنده، پیکربندی و قیمت این نمونه صرفاً دادهٔ آزمایشی هستند و به کالای واقعی اشاره ندارند.', sku: 'DEMO-T12-001', partNumber: 'SAMPLE-T12', label: '۸ گیگابایت / ۲۵۶ گیگابایت', priceToman: '45900000', cpu: 'پردازندهٔ نمونه سری T', ram: '8', storage: '256', screen: '12.5', graphics: 'integrated', color: '#e7e8d8', accent: '#97a66a', display: '#548b85' },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_ADMIN_PASSWORD, 12);
  const admin = await prisma.adminUser.upsert({
    where: { email: DEMO_ADMIN_EMAIL },
    update: { passwordHash, role: AdminRole.STORE_ADMIN, isActive: true, isDemo: true },
    create: { id: DEMO_ADMIN_ID, email: DEMO_ADMIN_EMAIL, passwordHash, role: AdminRole.STORE_ADMIN, isActive: true, isDemo: true },
  });

  const brandRecords = new Map<string, { id: string; name: string; slug: string }>();
  for (const brand of brands) {
    const saved = await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: { name: brand.name, normalizedName: normalizeSearch(brand.name), isActive: true },
      create: { name: brand.name, slug: brand.slug, normalizedName: normalizeSearch(brand.name), isActive: true, description: 'نام تجاری ساختگی برای دادهٔ آزمایشی؛ به برند واقعی اشاره ندارد.' },
    });
    brandRecords.set(saved.slug, saved);
  }

  const categoryRecords = new Map<string, { id: string; name: string; slug: string }>();
  for (const category of categories) {
    const parent = category.parent ? categoryRecords.get(category.parent) : undefined;
    const saved = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, description: category.description, parentId: parent?.id ?? null, isActive: true, normalizedName: normalizeSearch(category.name) },
      create: { name: category.name, slug: category.slug, description: category.description, parentId: parent?.id, sortOrder: category.parent ? 10 : 0, isActive: true, normalizedName: normalizeSearch(category.name) },
    });
    categoryRecords.set(saved.slug, saved);
  }

  const definitions = new Map<string, { id: string; valueType: SpecificationValueType }>();
  for (const definition of definitionSeeds) {
    const saved = await prisma.specificationDefinition.upsert({
      where: { key: definition.key },
      update: {
        label: definition.label,
        groupKey: definition.groupKey,
        valueType: definition.valueType,
        unitCode: definition.unitCode,
        isSearchable: true,
        isFilterable: definition.isFilterable,
        isActive: true,
        enumOptions: definition.options ?? Prisma.JsonNull,
        sortOrder: definition.sortOrder,
      },
      create: {
        key: definition.key,
        label: definition.label,
        groupKey: definition.groupKey,
        valueType: definition.valueType,
        unitCode: definition.unitCode,
        isSearchable: true,
        isFilterable: definition.isFilterable,
        isActive: true,
        enumOptions: definition.options ?? Prisma.JsonNull,
        sortOrder: definition.sortOrder,
      },
    });
    definitions.set(saved.key, { id: saved.id, valueType: saved.valueType });
  }

  for (const category of categories) {
    const savedCategory = categoryRecords.get(category.slug)!;
    for (const [index, definition] of definitionSeeds.entries()) {
      const savedDefinition = definitions.get(definition.key)!;
      await prisma.categorySpecification.upsert({
        where: { categoryId_definitionId: { categoryId: savedCategory.id, definitionId: savedDefinition.id } },
        update: { isRequired: definition.required, sortOrder: index * 10 },
        create: { categoryId: savedCategory.id, definitionId: savedDefinition.id, isRequired: definition.required, sortOrder: index * 10 },
      });
    }
  }

  await mkdir(path.join(MEDIA_ROOT, 'demo'), { recursive: true, mode: 0o700 });
  const minPrices: Array<{ productId: string; priceRial: bigint }> = [];
  for (const [index, demo] of products.entries()) {
    const brand = brandRecords.get(brands[demo.brand].slug)!;
    const category = categoryRecords.get(demo.category)!;
    const normalizedSearch = normalizeSearch(`${demo.title} ${demo.modelName} ${demo.short} ${brand.name} ${category.name} ${demo.cpu} ${demo.ram} GB ${demo.storage} GB`);
    const product = await prisma.product.upsert({
      where: { slug: demo.slug },
      update: {
        title: demo.title,
        modelName: demo.modelName,
        shortDescription: demo.short,
        description: demo.description,
        normalizedSearch,
        publicationStatus: CatalogPublicationStatus.PUBLISHED,
        publishedAt: new Date('2026-12-18T12:00:00.000Z'),
        publishedById: admin.id,
        brandId: brand.id,
        categoryId: category.id,
      },
      create: {
        title: demo.title,
        slug: demo.slug,
        modelName: demo.modelName,
        shortDescription: demo.short,
        description: demo.description,
        seoTitle: `${demo.title} · نمونه ساختگی`,
        seoDescription: 'مدل، قیمت، تصویر و مشخصات این صفحه برای نمایش کاتالوگ ساختگی هستند.',
        normalizedSearch,
        publicationStatus: CatalogPublicationStatus.PUBLISHED,
        publishedAt: new Date('2026-12-18T12:00:00.000Z'),
        createdById: admin.id,
        publishedById: admin.id,
        brandId: brand.id,
        categoryId: category.id,
      },
    });
    const priceRial = tomanToRial(demo.priceToman);
    const variant = await prisma.productVariant.upsert({
      where: { sku: demo.sku },
      update: {
        productId: product.id,
        partNumber: demo.partNumber,
        label: demo.label,
        isActive: true,
        isDefault: true,
        priceRial,
        priceCurrencyCode: 'IRR',
        priceValidUntil: null,
        priceUpdatedAt: new Date('2026-12-18T12:00:00.000Z'),
        normalizedSearch: normalizeSearch(`${demo.sku} ${demo.partNumber} ${demo.label} ${demo.cpu} ${demo.ram} ${demo.storage}`),
      },
      create: {
        productId: product.id,
        sku: demo.sku,
        partNumber: demo.partNumber,
        label: demo.label,
        isActive: true,
        isDefault: true,
        priceRial,
        priceCurrencyCode: 'IRR',
        priceUpdatedAt: new Date('2026-12-18T12:00:00.000Z'),
        normalizedSearch: normalizeSearch(`${demo.sku} ${demo.partNumber} ${demo.label} ${demo.cpu} ${demo.ram} ${demo.storage}`),
      },
    });
    await prisma.priceVersion.upsert({
      where: { variantId_version: { variantId: variant.id, version: 1 } },
      update: { amountRial: priceRial, currencyCode: 'IRR', reason: 'Synthetic seed value; not a real offer.', source: 'synthetic-demo-seed', actorId: admin.id },
      create: { variantId: variant.id, version: 1, amountRial: priceRial, currencyCode: 'IRR', reason: 'Synthetic seed value; not a real offer.', source: 'synthetic-demo-seed', actorId: admin.id },
    });
    const specValues: Record<string, string> = {
      cpuFamily: demo.cpu,
      ramGb: demo.ram,
      storageGb: demo.storage,
      screenInches: demo.screen,
      graphicsType: demo.graphics,
    };
    for (const [key, raw] of Object.entries(specValues)) {
      const definition = definitions.get(key)!;
      const common = { valueText: null, valueInteger: null, valueDecimal: null, valueBoolean: null };
      let typed: typeof common;
      if (definition.valueType === SpecificationValueType.TEXT || definition.valueType === SpecificationValueType.ENUM) typed = { ...common, valueText: raw };
      else if (definition.valueType === SpecificationValueType.INTEGER) typed = { ...common, valueInteger: BigInt(raw) };
      else if (definition.valueType === SpecificationValueType.DECIMAL) typed = { ...common, valueDecimal: new Prisma.Decimal(raw) };
      else typed = { ...common, valueBoolean: raw === 'true' };
      const definitionInfo = definitionSeeds.find((item) => item.key === key)!;
      await prisma.productSpecification.upsert({
        where: { variantId_definitionId: { variantId: variant.id, definitionId: definition.id } },
        update: { ...typed, unitCode: definitionInfo.unitCode, source: 'synthetic-demo-seed', verificationStatus: VerificationStatus.UNVERIFIED },
        create: { variantId: variant.id, definitionId: definition.id, ...typed, unitCode: definitionInfo.unitCode, source: 'synthetic-demo-seed', verificationStatus: VerificationStatus.UNVERIFIED },
      });
    }

    const assetId = `10000000-0000-4000-8000-${(index + 1).toString().padStart(12, '0')}`;
    const assetPath = `demo/${demo.slug}.svg`;
    const svg = svgLaptop({ background: demo.color, accent: demo.accent, screen: demo.display, title: `تصویرسازی ساختگی ${demo.modelName}` });
    await writeFile(path.join(MEDIA_ROOT, assetPath), svg, { mode: 0o600 });
    await prisma.mediaAsset.upsert({
      where: { id: assetId },
      update: { productId: product.id, variantId: variant.id, localAssetPath: assetPath, mimeType: 'image/svg+xml', sizeBytes: Buffer.byteLength(svg), width: 900, height: 620, altText: `تصویرسازی ساختگی ${demo.title}؛ تصویر محصول واقعی نیست`, isPrimary: true, sortOrder: 0, uploadedById: admin.id },
      create: { id: assetId, productId: product.id, variantId: variant.id, localAssetPath: assetPath, mimeType: 'image/svg+xml', sizeBytes: Buffer.byteLength(svg), width: 900, height: 620, altText: `تصویرسازی ساختگی ${demo.title}؛ تصویر محصول واقعی نیست`, isPrimary: true, sortOrder: 0, uploadedById: admin.id },
    });
    minPrices.push({ productId: product.id, priceRial });
  }

  for (const item of minPrices) await prisma.product.update({ where: { id: item.productId }, data: { lowestPriceRial: item.priceRial } });
  console.log(`Seeded ${products.length} synthetic products, ${brands.length} synthetic brands, and one local demo administrator (${DEMO_ADMIN_EMAIL}).`);
  console.log('No real supplier, inventory, customer, order, payment, or shipping data was created.');
}

main()
  .catch((error) => {
    console.error('Synthetic demo seed failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
