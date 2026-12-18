# ADR-0009: پیشنهاد تأمین‌کننده و تاریخچهٔ هزینهٔ خرید

- **Status:** Proposed؛ مدل/کد محلی در Mission 5 پیاده شده، اما تأیید مالک/حسابدار یا مجوز استفادهٔ تجاری نیست.
- **تاریخ:** 2026-12-18
- **مرتبط:** [مدل داده](../data-model.md)، [قرارداد API](../api-contracts.md)، D-04/D-08/D-23.

## زمینه

کاتالوگ Mission 4 قیمت فروش صحیح Rial را روی variant نگه می‌دارد. قیمت خرید تأمین‌کننده، ارز و شرایط تماس خصوصی‌اند و نباید با قیمت مشتری مخلوط یا در API عمومی افشا شوند. هر قیمت‌گذاری آینده باید قابل بازسازی و دقیق بماند.

## تصمیم پیشنهادی و پیاده‌شده

- `SupplierCategory` extensible است؛ `Supplier` وضعیت ACTIVE/INACTIVE/ARCHIVED دارد و archive نرم انجام می‌شود.
- `SupplierOffer` اتصال یکتا به یک supplier و `ProductVariant` دقیق دارد. `purchaseAmount DECIMAL(24,8)`، کد ارز مستقل و به‌روزرسانی جدا از `priceRial` است.
- هر تغییر مبلغ/ارز، `SupplierCostHistory` تازه با prior/new amount/currency، source، actor، reason و time می‌افزاید. تغییر روی ردیف offer با `SELECT … FOR UPDATE` سریال می‌شود تا نسخه‌های هم‌زمان prior cost اشتباه نگیرند؛ API هیچ update/delete برای نسخهٔ پیشین ندارد.
- هزینه فقط به رشتهٔ decimal وارد و serialize می‌شود؛ binary float/double ممنوع. قیمت خرید، تماس و شرایط تجاری صرفاً در endpointهای admin مجاز `SUPPLIER_MANAGER`/`STORE_ADMIN` هستند. Inventory Manager فقط مجوز snapshot دارد، نه cost read.
- خود offer یا هزینه به‌تنهایی stock، availability، سفارش یا فروش ایجاد نمی‌کند.

## گزینه‌های بررسی‌شده

1. استفاده از `ProductVariant.priceRial` یا `PriceVersion` برای خرید: رد؛ معنای قیمت مشتری را آلوده و تفکیک دسترسی را دشوار می‌کند.
2. نگهداری آخرین هزینه بدون سابقه: رد؛ prior/new/source/actor/reason قابل بازسازی نمی‌ماند.
3. عدد binary float یا تبدیل به `Number`: رد؛ precision با ارز و scale ناسازگار است.

## پیامد و موارد باز

هزینهٔ دقیق و محرمانه، index و lineage مستقل فراهم می‌شود؛ schema فعلی کارمزد/مالیات/FX یا تطبیق حسابداری تعریف نمی‌کند. ارزهای مجاز، قواعد مالی/مالیاتی، dual approval، PII retention، supplier contract و approval مالک/حسابدار همچنان بازند. هیچ دادهٔ تأمین واقعی وارد نشده است.

## آزمون و شواهد

Unit testها مقدارهای اعشاری بزرگ، ارز قبلی/جدید، قفل ردیف offer، reason/source/actor و رد duplicate cost را بررسی می‌کنند. تست PostgreSQL واقعی، concurrent cost-change integration، accounting reconciliation و immutability دیتابیسی `SupplierCostHistory` هنوز انجام نشده‌اند.
