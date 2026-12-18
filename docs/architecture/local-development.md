# توسعهٔ محلی و foundation

- **وضعیت:** راهنمای scaffold محلی، نه محیط محصول کامل.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **قید محیط مأموریت:** Docker و Docker Compose در sandbox نصب نیست؛ Compose اجرا یا `docker compose config` اعتبارسنجی نشده است.

## آنچه فعلاً وجود دارد

- `compose.yaml`: یک سرویس PostgreSQL با named volume، healthcheck و host binding روی `127.0.0.1`.
- `.env.example`: مقادیر واضحاً ساختگی برای ماشین شخصی؛ هیچ secret واقعی نیست.
- `.gitignore`: `.env` و artifactهای عادی آینده را نادیده می‌گیرد.
- **وجود ندارد:** package/runtime وب یا API، DB schema/migration، seed، ORM، worker، Redis، object store، test suite یا credential provider.

این محدودهٔ کوچک عمداً safe/قابل حذف است و ممکن است پس از انتخاب stack تغییر کند. PostgreSQL محلی دادهٔ تجاری یا مشتری ندارد.

## پیش‌نیاز

Docker Engine و Docker Compose plugin سازگار؛ سپس در repository root:

```sh
cp .env.example .env
# فقط برای ماشین شخصی، مقدار POSTGRES_PASSWORD را به مقدار محلی دلخواه عوض کنید.
docker compose config
docker compose up -d db
docker compose ps
```

اتصال host در port پیش‌فرض `54329` و فقط loopback است؛ مقدار را با `POSTGRES_PORT` تغییر می‌توان داد. ابزار client داخل container در شبکهٔ Compose می‌تواند به `db:5432` متصل شود. هیچ مرورگری یا سرویس عمومی از این port استفاده نمی‌کند. تا پیش از ایجاد برنامه، این DB قابل استفادهٔ محصولی نیست.

توقف:

```sh
docker compose down
```

دادهٔ named volume حفظ می‌شود. حذف کامل دادهٔ محلی و غیرقابل‌بازگشت فقط با اطلاع:

```sh
docker compose down -v
```

هیچ دستور `down -v` در خودکارسازی/راهنمای عادی اجرا نشود. قبل از استفادهٔ آیندهٔ schema یا fixture، مطمئن شوید محیط به DB محلی اشاره می‌کند و backup مهم ندارید.

## نگهداری امن

- `.env` را commit، paste یا به shared/staging/prod منتقل نکنید. `.env.example` را secret تصور نکنید؛ مقدارش deliberately قابل حدس و فقط محلی است.
- از داده واقعی، شماره تماس/نشانی مشتری، PSP/SMS/supplier credential یا اتصال بیرونی در local/test استفاده نکنید.
- Port فقط `127.0.0.1` است؛ آن را به `0.0.0.0` یا اینترنت expose نکنید.
- Named volume توسعه‌ای backup/recovery تضمین‌شده ندارد؛ برای دادهٔ غیرقابل‌جایگزین استفاده نشود.
- در صورت تغییر PostgreSQL major، migration/volume compatibility و dump/restore بررسی شود؛ image tag فعلی صرفاً major baseline محلی است، نه نسخهٔ تولیدی تأییدشده.

## وضعیت اعتبارسنجی

YAML/Compose schema باید پس از نصب Docker با `docker compose config` و اجرای سلامت واقعی DB بررسی شود. در این محیط، Docker در دسترس نیست؛ بنابراین این دستورها اجرا نشده‌اند و این scaffold به‌عنوان «تست‌شده» گزارش نمی‌شود. هیچ app build/lint/test هم وجود ندارد، چون app در دامنهٔ Mission 3 نیست.
