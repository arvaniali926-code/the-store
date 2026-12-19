import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdminRole } from '@prisma/client';
import { CatalogService } from '../catalog/catalog.service';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RequireRoles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
@Controller('admin/intelligence')
@UseGuards(AdminSessionGuard, AdminCsrfGuard, RolesGuard)
@RequireRoles(AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.CATALOG_EDITOR, AdminRole.CATALOG_VIEWER)
export class AdminIntelligenceController {
 constructor(private readonly catalog: CatalogService) {}
 @Get('catalog-quality') async quality(){
  const products=(await this.catalog.listPublicProducts({page:'1',pageSize:'100',sort:'newest'})).items;
  return {mode:'observed-catalog-audit',productsScanned:products.length,items:products.map(p=>{const v=p.variants.find(x=>x.isDefault)??p.variants[0];const fields=['cpu','processor','gpu','graphics','ram','memory','storage','ssd','display','screen','weight','battery'];const missing=fields.filter(k=>!v?.specifications.some(s=>`${s.key} ${s.label}`.toLocaleLowerCase().includes(k)));return {slug:p.slug,title:p.title,missingFields:missing,observedAvailability:p.availability};}).filter(x=>x.missingFields.length>0),notice:'فقط فقدان فیلدها در مشخصات محصول منتشرشده گزارش شده است؛ پیشنهاد تکمیل، واقعیت مشاهده‌شده نیست. هیچ رکوردی تغییر نمی‌کند.'};
 }
}
