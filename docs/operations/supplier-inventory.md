# راهنمای عملیاتی مدیریت تأمین‌کننده و موجودی — Mission 5

- **وضعیت:** راهنمای محلی برای پنل مدیریتی Mission 5؛ runbook production یا مجوز فعالیت تجاری نیست.
- **تاریخ:** 2026-12-18
- **دامنه:** مدیریت دستی supplier، هزینهٔ خرید، snapshot، موجودی فیزیکی، مغایرت، سیاست freshness و هشدارهای admin.

## پیش از استفاده

1. راهنمای [توسعهٔ محلی](../architecture/local-development.md) را بخوانید و فقط با PGlite/دادهٔ ساختگی کار کنید.
2. ورود مدیر از همان نشست Mission 4 استفاده می‌کند؛ auth جداگانه‌ای ساخته نشده است. API علاوه‌بر UI، session guard، CSRF، role guard و اعتبارسنجی دارد.
3. نقش‌ها جدا هستند: `SUPPLIER_MANAGER` برای پرونده و هزینهٔ خرید؛ `INVENTORY_VIEWER` فقط مشاهده؛ `INVENTORY_MANAGER` برای رویداد موجودی و بازبینی snapshot؛ `STORE_ADMIN` دسترسی کامل محلی. نقش‌های کاتالوگ صرفاً به‌علت داشتن ورود، مجوز supplier/inventory دریافت نمی‌کنند. تخصیص نقش کاربران production در این مأموریت وجود ندارد.
4. seed هیچ supplier، هزینه، snapshot، balance، مغایرت یا هشدار نمی‌سازد. هر رکورد دستی محلی است؛ به‌عنوان stock واقعی یا شاهد اتصال supplier معرفی نشود.

## ساخت و نگهداری پروندهٔ تأمین‌کننده

- در `/admin/suppliers` دستهٔ extensible بسازید، سپس supplier را ایجاد کنید؛ رکورد تازه غیرفعال است تا مدیر آن را جداگانه فعال کند.
- فیلدهای تماس، نشانی، شرایط تجاری و یادداشت خصوصی هستند. دسترسی را محدود و دادهٔ غیرضروری وارد نکنید؛ API عمومی آن‌ها را ندارد.
- Offer فقط با انتخاب variant دقیق و فعالِ کاتالوگ ساخته می‌شود. Supplier و offer غیرفعال/بایگانی‌شده مبنای orderability نمی‌شوند.
- مبلغ خرید را به‌صورت رشتهٔ ده‌دهی، همراه کد ارز سه‌حرفی و reason ثبت کنید. از مقدار اعشاری floating point استفاده نکنید. تغییر مبلغ/ارز، نسخهٔ تازهٔ تاریخچه ایجاد می‌کند؛ نسخهٔ پیشین در API قابل ویرایش/حذف نیست.
- آرشیو نرم است؛ offer، history و snapshot برای audit باقی می‌مانند. پیش از archive بررسی کنید آیا پرونده/تاریخچهٔ لازم باید حفظ شود.

## ثبت و بازبینی snapshot تأمین‌کننده

- فقط گزارش دستی/مجاز با source مشخص وارد کنید؛ هیچ API یا job به supplier واقعی وصل نیست.
- quantity خالی برابر «نامعلوم» است، نه صفر. اگر زمان گزارش منبع معلوم است آن را ثبت کنید؛ freshness از `reportedAt` استفاده می‌کند و در نبود آن زمان ثبت دستی (`receivedAt`) مبناست.
- snapshot تازه ابتدا `UNVERIFIED` است. بازبین مجاز باید آن را `VERIFIED` یا `REJECTED` کند؛ actor و زمان بازبینی audit می‌شود. «تأیید گزارش» تضمین فیزیکی یا قراردادی ایجاد نمی‌کند.
- TTL سراسری در شروع **تنظیم نشده (`null`)** است. در این وضعیت snapshot برای تصمیم قطعی `UNKNOWN` است. مدیرِ مجاز می‌تواند TTL را تنظیم کند؛ مقدار TTL تصویب مالک/فروش نیست و باید قبل از استفادهٔ تجاری مالک آن را تعیین کند.
- snapshot منبع هیچ‌وقت به `InventoryBalance.onHand` اضافه نمی‌شود. `RECEIPT` برای کالای فیزیکیِ پذیرفته‌شده است؛ `ADJUSTMENT` فقط برای اصلاح شمارش مستند. هر دو باید مستقل، با reason/reference و شاهد دستی ثبت شوند.

## ثبت موجودی فیزیکی و رسیدگی به مغایرت

- هر رویداد باید reason و reference داشته باشد؛ API actor، before/after، زمان و audit را ثبت می‌کند. Ledger append-only است: migration هر UPDATE/DELETE/TRUNCATE عادی را رد می‌کند و حذف actor یا offer مرتبط را محدود می‌سازد. مالک/DBA می‌تواند با اختیار DDL از کنترل عبور کند؛ این trigger مرز امنیتی در برابر مدیر پایگاه‌داده نیست.
- رویدادهای مجاز: رسید پذیرفته‌شده (`RECEIPT`)، تعدیل شمارش (`ADJUSTMENT`)، رزرو/آزادسازی داخلی، خروج فیزیکی (`DISPATCH`)، تغییر قرنطینه/آسیب و تغییر safety stock.
- ورودی‌ها عدد صحیح نامنفی‌اند؛ منفی‌کردن balance، رزرو بیش از sellable، یا عبور رزرو/قرنطینه/آسیب از on-hand رد می‌شود. command با transaction و قفل balance انجام می‌شود.
- `sellable = max(0, onHand - reserved - quarantined - damaged - safetyStock)`. شمارندهٔ رزرو این Mission سفارش یا رزرو مشتری نیست.
- مغایرت را جدا ثبت کنید. ثبت شمارش مشاهده‌شده یا بستن discrepancy به‌تنهایی موجودی را اصلاح نمی‌کند؛ برای اصلاح، یک event جدید با reason/reference بسازید و در reference شناسهٔ پروندهٔ مغایرت را درج کنید. History را با update/delete بازنویسی نکنید.
- پیش از اجرای command مقدار/مرجع/variant را بازبینی کنید. اگر نتیجهٔ تراکنش نامعلوم است دوباره کورکورانه submit نکنید؛ وضعیت ledger و balance را بخوانید.

## Availability و هشدارها

- `READY_TO_SHIP` فقط از موجودی فیزیکی قابل‌فروش است.
- `ORDERABLE` تنها با سیاست سراسری صریحاً فعال، offer و supplier فعال، opt-in offer، TTL تنظیم‌شده و آخرین snapshot تازه/تأییدشده/مثبت ممکن است. این برچسب سفارش، checkout یا تعهد زمان تحویل ایجاد نمی‌کند. سیاست فروش supplier تا تصویب owner خاموش بماند.
- `OUT_OF_STOCK` تنها با snapshotهای تازه/تأییدشدهٔ صفر برای تمام offerهای مجاز؛ نبود record یا دادهٔ نامعلوم، صفر محسوب نمی‌شود. `STALE` و `UNKNOWN` را به مشتری availability قطعی معرفی نکنید.
- قاعده‌های `LOW_SELLABLE_STOCK`, `STALE_SUPPLIER_SNAPSHOT`, `OPEN_DISCREPANCY`, `NO_ACTIVE_SUPPLIER` پیش‌فرض خاموش‌اند. آستانه را مدیر تنظیم می‌کند؛ هشدارها فقط در پنل دیده می‌شوند.
- **هیچ** SMS، ایمیل، Telegram، webhook، scheduler یا ارسال outbound فعال نیست. رابط `SupplierSourceAdapter` صرفاً قرارداد آینده است.

## توقف امن و پیگیری

- در snapshot نامعتبر/ناقص/کهنه، منبع ناشناخته یا اختلاف variant: از آن برای availability استفاده نکنید؛ وضعیت را UNKNOWN/STALE نگه دارید و بازبینی دستی انجام دهید.
- در discrepancy یا خطای هم‌زمانی: داده را با ledger/audit بررسی کنید، رویداد جدید و مستند ثبت کنید؛ history را حذف نکنید.
- در افشای PII/هزینه: دسترسی را محدود، session را طبق رویهٔ محلی revoke و رخداد را ثبت کنید. نگهداری و اطلاع‌رسانی حقوقی به مشاور و policy مصوب نیاز دارد.
- پیش از کار با دیتابیس محیط مشترک، backup، restore، retention و مجوز مالک لازم است؛ این پروژه هنوز آن‌ها را پیکربندی نکرده است.

## محدودیت آزمون

در 2026-12-18 migration/seed با runner PGlite تازه اجرا شد؛ probe مستقیم روی synthetic ledger تأیید کرد UPDATE/DELETE/TRUNCATE عادی با SQLSTATE `55000` رد می‌شوند. این smoke سازگاری با PostgreSQL واقعی، `prisma migrate deploy` واقعی، backup/restore، load، security audit یا concurrent race در PostgreSQL را ثابت نمی‌کند. پیش از production، این gateها، TTL/safety-stock/role approval و هر تصمیم D-04…D-08/D-23 باید جداگانه بررسی شوند.
