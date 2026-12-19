import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { CustomerOrderStatus, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { moneyView } from '../common/money';
import { PrismaService } from '../prisma/prisma.service';
import { AddressDto, CartItemDto, CheckoutDto, RegisterCustomerDto, UpdateProfileDto } from './customer.dto';

const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const sessionMs = 7 * 24 * 60 * 60 * 1000;
const RESERVATION_MINUTES = 20;
const EXPIRY_POLL_MS = 15_000;

@Injectable()
export class CustomerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CustomerService.name);
  private expiryTimer?: NodeJS.Timeout;

  constructor(public prisma: PrismaService) {}

  onModuleInit() {
    this.expiryTimer = setInterval(() => {
      void this.releaseExpiredReservations().catch((error: unknown) => {
        this.logger.error(`Reservation expiry pass failed (${this.errorCode(error)}); it will retry on the next pass.`);
      });
    }, EXPIRY_POLL_MS);
    this.expiryTimer.unref();
    void this.releaseExpiredReservations().catch((error: unknown) => {
      this.logger.error(`Initial reservation expiry pass failed (${this.errorCode(error)}); it will retry on the next pass.`);
    });
  }

  onModuleDestroy() {
    if (this.expiryTimer) clearInterval(this.expiryTimer);
  }

  private errorCode(error: unknown): string {
    return typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : 'unknown';
  }

  private async serializable<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.prisma.$transaction(work, { isolationLevel: 'Serializable' });
      } catch (error) {
        if (this.errorCode(error) !== 'P2034' || attempt >= 4) throw error;
        await new Promise((resolve) => setTimeout(resolve, attempt * 20));
      }
    }
  }
 async createSession(customerId:string){const token=randomBytes(32).toString('hex'),csrf=randomBytes(32).toString('hex'),expiresAt=new Date(Date.now()+sessionMs);const session=await this.prisma.customerSession.create({data:{customerId,tokenHash:hash(token),csrfTokenHash:hash(csrf),expiresAt}});return{token,csrf,expiresAt,sessionId:session.id};}
 async register(dto:RegisterCustomerDto){const email=dto.email.trim().toLowerCase();if(await this.prisma.customer.findUnique({where:{email},select:{id:true}}))throw new ConflictException('این ایمیل قبلاً ثبت شده است.');try{return await this.prisma.customer.create({data:{email,passwordHash:await bcrypt.hash(dto.password,12),fullName:dto.fullName.trim(),phone:dto.phone}})}catch(e){if((e as {code?:string}).code==='P2002')throw new ConflictException('این ایمیل قبلاً ثبت شده است.');throw e}}
 async authenticate(email:string,password:string){const customer=await this.prisma.customer.findUnique({where:{email:email.trim().toLowerCase()}});const fake='$2b$12$hZxr93Wa/Q59b1vPN7d9l.n6h4WOMG5FV4HhJelgl8hOcW9FezpZW';if(!await bcrypt.compare(password,customer?.passwordHash??fake).catch(()=>false)||!customer)throw new UnauthorizedException('ایمیل یا گذرواژه درست نیست.');return customer;}
 async profile(id:string){const c=await this.prisma.customer.findUnique({where:{id},select:{id:true,email:true,fullName:true,phone:true,createdAt:true}});if(!c)throw new UnauthorizedException();return c}
 async updateProfile(id:string,dto:UpdateProfileDto){return this.prisma.customer.update({where:{id},data:{...dto,fullName:dto.fullName?.trim()},select:{id:true,email:true,fullName:true,phone:true,createdAt:true}})}
 async addresses(id:string){return this.prisma.customerAddress.findMany({where:{customerId:id},orderBy:[{isDefault:'desc'},{createdAt:'desc'}]})}
 async saveAddress(id:string,dto:AddressDto,addressId?:string){if(addressId&&!await this.prisma.customerAddress.findFirst({where:{id:addressId,customerId:id}}))throw new NotFoundException('نشانی پیدا نشد.');return this.prisma.$transaction(async tx=>{if(dto.isDefault)await tx.customerAddress.updateMany({where:{customerId:id},data:{isDefault:false}});if(addressId)return tx.customerAddress.update({where:{id:addressId},data:dto});return tx.customerAddress.create({data:{...dto,customerId:id,isDefault:dto.isDefault??(await tx.customerAddress.count({where:{customerId:id}})===0)}})})}
 async deleteAddress(id:string,addressId:string){const a=await this.prisma.customerAddress.findFirst({where:{id:addressId,customerId:id}});if(!a)throw new NotFoundException('نشانی پیدا نشد.');if(await this.prisma.customerOrder.count({where:{addressId}}))throw new BadRequestException('نشانی دارای سفارش ثبت‌شده است و قابل حذف نیست.');await this.prisma.customerAddress.delete({where:{id:addressId}});return{deleted:true}}
 async cart(customerId:string|null,guestHash?:string){if(!customerId&&!guestHash)return{items:[],totalRial:'0',totalPrice:moneyView(0n),currency:'IRR'};const cart=await this.prisma.customerCart.findUnique({where:customerId?{customerId}:{guestTokenHash:guestHash!},include:{items:{include:{variant:{include:{product:{include:{brand:true}},specifications:{include:{definition:true}}}}}}}});if(!cart)return{items:[],totalRial:'0',totalPrice:moneyView(0n),currency:'IRR'};const balances=await this.prisma.inventoryBalance.findMany({where:{variantId:{in:cart.items.map(i=>i.variantId)}},select:{variantId:true,onHand:true,reserved:true,quarantined:true,damaged:true,safetyStock:true}});const physicallyReady=new Set(balances.filter(b=>b.onHand-b.reserved-b.quarantined-b.damaged-b.safetyStock>0).map(b=>b.variantId));const items=cart.items.map(i=>({variantId:i.variantId,quantity:i.quantity,productId:i.variant.productId,title:i.variant.product.title,brand:i.variant.product.brand.name,label:i.variant.label,priceRial:i.variant.priceRial?.toString()??null,price:i.variant.priceRial===null?null:moneyView(i.variant.priceRial),currency:i.variant.priceCurrencyCode,productSlug:i.variant.product.slug,available:i.variant.isActive&&i.variant.product.publicationStatus==='PUBLISHED'&&!!i.variant.product.publishedAt&&i.variant.product.publishedAt<=new Date()&&!!i.variant.priceRial&&(!i.variant.priceValidUntil||i.variant.priceValidUntil>new Date())&&physicallyReady.has(i.variantId),specifications:i.variant.specifications.map(s=>({key:s.definition.key,label:s.definition.label,value:s.valueText??s.valueInteger?.toString()??s.valueDecimal?.toString()??(s.valueBoolean===null?null:String(s.valueBoolean)),unitCode:s.unitCode}))}));const total=items.reduce((n,i)=>n+(i.available?BigInt(i.priceRial!)*BigInt(i.quantity):0n),0n);return{items,totalRial:total.toString(),totalPrice:moneyView(total),currency:'IRR'}}
 async addCartItem(customerId:string|null,guestHash:string|undefined,dto:CartItemDto){const variant=await this.prisma.productVariant.findFirst({where:{id:dto.variantId,isActive:true,priceRial:{not:null},OR:[{priceValidUntil:null},{priceValidUntil:{gt:new Date()}}],product:{publicationStatus:'PUBLISHED',publishedAt:{lte:new Date()}}},select:{id:true}});if(!variant)throw new BadRequestException('این پیکربندی در حال حاضر برای افزودن به سبد معتبر نیست.');const cart=customerId?await this.prisma.customerCart.upsert({where:{customerId},create:{customerId},update:{}}):await this.prisma.customerCart.upsert({where:{guestTokenHash:guestHash!},create:{guestTokenHash:guestHash!},update:{}});const existing=await this.prisma.customerCartItem.findUnique({where:{cartId_variantId:{cartId:cart.id,variantId:dto.variantId}}});const quantity=(existing?.quantity??0)+dto.quantity;if(quantity>10)throw new BadRequestException('حداکثر تعداد هر پیکربندی ۱۰ عدد است.');await this.prisma.customerCartItem.upsert({where:{cartId_variantId:{cartId:cart.id,variantId:dto.variantId}},create:{cartId:cart.id,variantId:dto.variantId,quantity:dto.quantity},update:{quantity}});return this.cart(customerId,guestHash)}
 async setCartQuantity(customerId:string|null,guestHash:string|undefined,variantId:string,quantity:number){const cart=customerId?await this.prisma.customerCart.findUnique({where:{customerId}}):guestHash?await this.prisma.customerCart.findUnique({where:{guestTokenHash:guestHash}}):null;if(!cart)throw new NotFoundException('سبد خرید پیدا نشد.');const valid=await this.prisma.productVariant.findFirst({where:{id:variantId,isActive:true,product:{publicationStatus:'PUBLISHED',publishedAt:{lte:new Date()}}},select:{id:true}});if(!valid)throw new BadRequestException('این محصول دیگر قابل سفارش نیست.');await this.prisma.customerCartItem.update({where:{cartId_variantId:{cartId:cart.id,variantId}},data:{quantity}});return this.cart(customerId,guestHash)}
 async removeCartItem(customerId:string|null,guestHash:string|undefined,variantId:string){const cart=customerId?await this.prisma.customerCart.findUnique({where:{customerId}}):await this.prisma.customerCart.findUnique({where:{guestTokenHash:guestHash!}});if(cart)await this.prisma.customerCartItem.deleteMany({where:{cartId:cart.id,variantId}});return this.cart(customerId,guestHash)}
  async checkout(customerId: string, dto: CheckoutDto) {
    const existing = await this.prisma.customerOrder.findUnique({
      where: { customerId_idempotencyKey: { customerId, idempotencyKey: dto.idempotencyKey } },
      include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
    });
    if (existing) return this.orderView(existing);

    const address = await this.prisma.customerAddress.findFirst({ where: { id: dto.addressId, customerId } });
    if (!address) throw new ForbiddenException('نشانی انتخاب‌شده متعلق به این حساب نیست.');

    try {
      const order = await this.serializable(async (tx) => {
        const duplicate = await tx.customerOrder.findUnique({
          where: { customerId_idempotencyKey: { customerId, idempotencyKey: dto.idempotencyKey } },
          include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
        });
        if (duplicate) return duplicate;

        const carts = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT "id" FROM "CustomerCart" WHERE "customerId" = ${customerId}::uuid FOR UPDATE
        `;
        if (!carts.length) throw new BadRequestException('سبد خرید خالی است.');
        const cart = await tx.customerCart.findUnique({
          where: { id: carts[0].id },
          include: { items: { include: { variant: { include: { product: true, specifications: { include: { definition: true } } } } } } },
        });
        if (!cart?.items.length) throw new BadRequestException('سبد خرید خالی است.');

        let total = 0n;
        const orderItems: Array<{
          variantId: string; productId: string; productName: string; variantLabel: string;
          specifications: object; unitPriceRial: bigint; quantity: number; lineTotalRial: bigint; currencyCode: string;
        }> = [];
        for (const item of cart.items) {
          const variant = await tx.productVariant.findFirst({
            where: {
              id: item.variantId, isActive: true, priceRial: { not: null }, priceCurrencyCode: 'IRR',
              OR: [{ priceValidUntil: null }, { priceValidUntil: { gt: new Date() } }],
              product: { publicationStatus: 'PUBLISHED', publishedAt: { lte: new Date() } },
            },
            include: { product: true, specifications: { include: { definition: true } } },
          });
          if (!variant?.priceRial) throw new BadRequestException('یکی از محصولات دیگر قابل سفارش نیست. سبد را بازبینی کنید.');
          const line = variant.priceRial * BigInt(item.quantity);
          total += line;
          orderItems.push({
            variantId: variant.id, productId: variant.productId, productName: variant.product.title,
            variantLabel: variant.label,
            specifications: variant.specifications.map((spec) => ({
              key: spec.definition.key, label: spec.definition.label,
              value: spec.valueText ?? spec.valueInteger?.toString() ?? spec.valueDecimal?.toString() ?? (spec.valueBoolean === null ? null : String(spec.valueBoolean)),
              unit: spec.unitCode,
            })),
            unitPriceRial: variant.priceRial, quantity: item.quantity, lineTotalRial: line, currencyCode: 'IRR',
          });
        }
        if (total.toString() !== dto.expectedTotalRial) {
          throw new ConflictException(`قیمت سبد تغییر کرده است. مبلغ به‌روز: ${moneyView(total).display.amount} تومان؛ سفارش ثبت نشد. سبد را بازبینی کنید.`);
        }

        const now = new Date();
        const expiresAt = new Date(now.getTime() + RESERVATION_MINUTES * 60_000);
        const orderNumber = `M7-${randomUUID().replaceAll('-', '').slice(0, 20).toUpperCase()}`;
        for (const item of cart.items) {
          const rows = await tx.$queryRaw<Array<{ variantId: string; onHand: number; reserved: number; quarantined: number; damaged: number; safetyStock: number }>>`
            UPDATE "InventoryBalance"
            SET "reserved" = "reserved" + ${item.quantity}, "updatedAt" = CURRENT_TIMESTAMP
            WHERE "variantId" = ${item.variantId}::uuid
              AND "onHand" - "reserved" - "quarantined" - "damaged" - "safetyStock" >= ${item.quantity}
            RETURNING "variantId", "onHand", "reserved", "quarantined", "damaged", "safetyStock"
          `;
          if (!rows.length) throw new BadRequestException('موجودی فیزیکی برای یکی از محصولات کافی یا تأییدشده نیست؛ سفارش ثبت نشد.');
          const balance = rows[0];
          await tx.inventoryLedger.create({ data: {
            variantId: balance.variantId, eventType: 'ORDER_RESERVE',
            onHandBefore: balance.onHand, onHandAfter: balance.onHand,
            reservedBefore: balance.reserved - item.quantity, reservedAfter: balance.reserved,
            quarantinedBefore: balance.quarantined, quarantinedAfter: balance.quarantined,
            damagedBefore: balance.damaged, damagedAfter: balance.damaged,
            safetyStockBefore: balance.safetyStock, safetyStockAfter: balance.safetyStock,
            reason: 'Trial customer order stock reservation', reference: `order:${orderNumber}`,
          } });
        }

        const created = await tx.customerOrder.create({
          data: {
            orderNumber, customerId, addressId: address.id, status: CustomerOrderStatus.PENDING,
            currencyCode: 'IRR', totalRial: total, idempotencyKey: dto.idempotencyKey,
            reservationCreatedAt: now, reservationExpiresAt: expiresAt,
            addressSnapshot: {
              title: address.title, recipientName: address.recipientName, phone: address.phone,
              province: address.province, city: address.city, address: address.address, postalCode: address.postalCode,
            },
            items: { create: orderItems },
            events: { create: { eventType: 'RESERVATION_CREATED', fromStatus: null, toStatus: 'PENDING', reason: `Physical stock reserved until ${expiresAt.toISOString()}` } },
          },
          include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
        });
        await tx.customerCartItem.deleteMany({ where: { cartId: cart.id } });
        return created;
      });
      return this.orderView(order);
    } catch (error) {
      if (this.errorCode(error) === 'P2002' || this.errorCode(error) === 'P2034') {
        const retry = await this.prisma.customerOrder.findUnique({
          where: { customerId_idempotencyKey: { customerId, idempotencyKey: dto.idempotencyKey } },
          include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
        });
        if (retry) return this.orderView(retry);
      }
      throw error;
    }
  }

  async adminCancelOrder(adminId: string, orderId: string, reason: string) {
    if (!reason?.trim() || reason.trim().length > 240) throw new BadRequestException('دلیل لغو باید بین ۱ تا ۲۴۰ نویسه باشد.');
    const result = await this.serializable(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string; status: CustomerOrderStatus; reservationExpiresAt: Date; reservationReleasedAt: Date | null }>>`
        SELECT "id", "status", "reservationExpiresAt", "reservationReleasedAt" FROM "CustomerOrder" WHERE "id" = ${orderId}::uuid FOR UPDATE
      `;
      if (!rows.length) return null;
      const order = rows[0];
      if (order.status !== CustomerOrderStatus.PENDING || order.reservationReleasedAt) throw new ConflictException('فقط سفارش در انتظار پرداخت با رزرو فعال قابل لغو مدیریتی است.');
      const cancelled = await this.releaseLockedOrder(tx, orderId, 'ADMIN_CANCELLED', reason.trim(), null, new Date());
      await tx.auditEvent.create({ data: { actorId: adminId, action: 'ORDER_ADMIN_CANCELLED', targetType: 'CustomerOrder', targetId: orderId, reason: reason.trim(), beforeData: { status: 'PENDING', reservationReleasedAt: null }, afterData: { status: 'CANCELLED', reservationReleasedAt: new Date().toISOString() } } });
      return cancelled;
    });
    if (!result) throw new NotFoundException('سفارش پیدا نشد.');
    return this.orderView(result);
  }

  async cancelOrder(customerId: string, orderId: string) {
    const result = await this.serializable(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string; status: CustomerOrderStatus; reservationExpiresAt: Date; reservationReleasedAt: Date | null }>>`
        SELECT "id", "status", "reservationExpiresAt", "reservationReleasedAt"
        FROM "CustomerOrder" WHERE "id" = ${orderId}::uuid AND "customerId" = ${customerId}::uuid FOR UPDATE
      `;
      if (!rows.length) return null;
      const order = rows[0];
      if (order.status === CustomerOrderStatus.CANCELLED && order.reservationReleasedAt) {
        return tx.customerOrder.findUnique({ where: { id: orderId }, include: { items: true, events: { orderBy: { createdAt: 'asc' } } } });
      }
      if (order.status !== CustomerOrderStatus.PENDING || order.reservationReleasedAt) {
        throw new ConflictException('این سفارش در وضعیت قابل لغو نیست.');
      }
      return this.releaseLockedOrder(tx, orderId, 'CUSTOMER_CANCELLED', 'لغو به درخواست مشتری', customerId, new Date());
    });
    if (!result) throw new NotFoundException('سفارش پیدا نشد.');
    return this.orderView(result);
  }

  async releaseExpiredReservations(now = new Date(), limit = 100) {
    const candidates = await this.prisma.customerOrder.findMany({
      where: { status: CustomerOrderStatus.PENDING, reservationReleasedAt: null, reservationExpiresAt: { lte: now } },
      select: { id: true }, orderBy: { reservationExpiresAt: 'asc' }, take: limit,
    });
    let released = 0;
    for (const candidate of candidates) {
      try {
        const didRelease = await this.serializable(async (tx) => {
          const rows = await tx.$queryRaw<Array<{ id: string; status: CustomerOrderStatus; reservationExpiresAt: Date; reservationReleasedAt: Date | null }>>`
            SELECT "id", "status", "reservationExpiresAt", "reservationReleasedAt"
            FROM "CustomerOrder" WHERE "id" = ${candidate.id}::uuid FOR UPDATE
          `;
          if (!rows.length) return false;
          const order = rows[0];
          if (order.status !== CustomerOrderStatus.PENDING || order.reservationReleasedAt || order.reservationExpiresAt > now) return false;
          await this.releaseLockedOrder(tx, candidate.id, 'RESERVATION_EXPIRED', 'انقضای مهلت رزرو سفارش آزمایشی', null, now);
          return true;
        });
        if (didRelease) released += 1;
      } catch (error) {
        this.logger.error(`Could not release expired order reservation (${this.errorCode(error)}); it will be retried.`);
      }
    }
    return { scanned: candidates.length, released };
  }

  private async releaseLockedOrder(
    tx: Prisma.TransactionClient, orderId: string, eventType: string, reason: string, actorCustomerId: string | null, releasedAt: Date,
  ) {
    const order = await tx.customerOrder.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new NotFoundException('سفارش پیدا نشد.');
    if (order.status !== CustomerOrderStatus.PENDING || order.reservationReleasedAt) {
      throw new ConflictException('رزرو سفارش قبلاً آزاد شده یا سفارش قابل آزادسازی نیست.');
    }
    for (const item of order.items) {
      if (!item.variantId) throw new ConflictException('پیکربندی سفارش برای آزادسازی رزرو قابل تطبیق نیست.');
      const rows = await tx.$queryRaw<Array<{ variantId: string; onHand: number; reserved: number; quarantined: number; damaged: number; safetyStock: number }>>`
        UPDATE "InventoryBalance"
        SET "reserved" = "reserved" - ${item.quantity}, "updatedAt" = CURRENT_TIMESTAMP
        WHERE "variantId" = ${item.variantId}::uuid AND "reserved" >= ${item.quantity}
        RETURNING "variantId", "onHand", "reserved", "quarantined", "damaged", "safetyStock"
      `;
      if (!rows.length) throw new ConflictException('ماندهٔ رزروشده با سفارش سازگار نیست؛ آزادسازی متوقف شد تا موجودی منفی نشود.');
      const balance = rows[0];
      await tx.inventoryLedger.create({ data: {
        variantId: balance.variantId, eventType: 'ORDER_RELEASE',
        onHandBefore: balance.onHand, onHandAfter: balance.onHand,
        reservedBefore: balance.reserved + item.quantity, reservedAfter: balance.reserved,
        quarantinedBefore: balance.quarantined, quarantinedAfter: balance.quarantined,
        damagedBefore: balance.damaged, damagedAfter: balance.damaged,
        safetyStockBefore: balance.safetyStock, safetyStockAfter: balance.safetyStock,
        reason, reference: `order:${order.orderNumber}`,
      } });
    }
    const updated = await tx.customerOrder.updateMany({
      where: { id: orderId, status: CustomerOrderStatus.PENDING, reservationReleasedAt: null },
      data: { status: CustomerOrderStatus.CANCELLED, reservationReleasedAt: releasedAt },
    });
    if (updated.count !== 1) throw new ConflictException('وضعیت سفارش هم‌زمان تغییر کرده است؛ تراکنش آزادسازی لغو شد.');
    await tx.customerOrderEvent.create({ data: {
      orderId, actorCustomerId, eventType, fromStatus: 'PENDING', toStatus: 'CANCELLED', reason,
    } });
    return tx.customerOrder.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, events: { orderBy: { createdAt: 'asc' } } } });
  }

 async orders(id:string){const orders=await this.prisma.customerOrder.findMany({where:{customerId:id},orderBy:{createdAt:'desc'},include:{items:true,events:{orderBy:{createdAt:'asc'}}}});return orders.map(o=>this.orderView(o))}
 async order(id:string,orderId:string){const o=await this.prisma.customerOrder.findFirst({where:{id:orderId,customerId:id},include:{items:true,events:{orderBy:{createdAt:'asc'}}}});if(!o)throw new NotFoundException('سفارش پیدا نشد.');return this.orderView(o)}
 private orderView(order:any){return{...order,totalRial:order.totalRial.toString(),totalPrice:moneyView(order.totalRial),items:order.items.map((item:any)=>({...item,unitPriceRial:item.unitPriceRial.toString(),lineTotalRial:item.lineTotalRial.toString(),unitPrice:moneyView(item.unitPriceRial),lineTotal:moneyView(item.lineTotalRial)}))}}
 async toggleWishlist(id:string,slug:string,add:boolean){const p=await this.prisma.product.findFirst({where:{slug,publicationStatus:'PUBLISHED',publishedAt:{lte:new Date()}},select:{id:true}});if(!p)throw new NotFoundException('محصول پیدا نشد.');if(add)await this.prisma.customerWishlist.upsert({where:{customerId_productId:{customerId:id,productId:p.id}},create:{customerId:id,productId:p.id},update:{}});else await this.prisma.customerWishlist.deleteMany({where:{customerId:id,productId:p.id}});return this.wishlist(id)}
 async importWishlist(id:string,slugs:string[]){const products=await this.prisma.product.findMany({where:{slug:{in:[...new Set(slugs)]},publicationStatus:'PUBLISHED',publishedAt:{lte:new Date()}},select:{id:true}});for(const p of products)await this.prisma.customerWishlist.upsert({where:{customerId_productId:{customerId:id,productId:p.id}},create:{customerId:id,productId:p.id},update:{}});return this.wishlist(id)}
 async wishlist(id:string){return this.prisma.customerWishlist.findMany({where:{customerId:id,product:{publicationStatus:'PUBLISHED',publishedAt:{lte:new Date()}}},select:{product:{select:{slug:true,title:true}}}})}
 async sessions(id:string){return this.prisma.customerSession.findMany({where:{customerId:id,revokedAt:null,expiresAt:{gt:new Date()}},select:{id:true,createdAt:true,expiresAt:true},orderBy:{createdAt:'desc'}})}
 async revokeSession(id:string,sessionId:string){const result=await this.prisma.customerSession.updateMany({where:{id:sessionId,customerId:id,revokedAt:null},data:{revokedAt:new Date()}});if(!result.count)throw new NotFoundException('نشست پیدا نشد.');return{revoked:true}}
 async changePassword(id:string,old:string,next:string){const c=await this.prisma.customer.findUniqueOrThrow({where:{id}});if(!await bcrypt.compare(old,c.passwordHash))throw new UnauthorizedException('گذرواژه فعلی نادرست است.');await this.prisma.$transaction(async tx=>{await tx.customer.update({where:{id},data:{passwordHash:await bcrypt.hash(next,12)}});await tx.customerSession.updateMany({where:{customerId:id,revokedAt:null},data:{revokedAt:new Date()}})})}
}