# نمودارهای معماری

منبع canonical نمودارها در این پوشه است؛ Mermaidهای داخل اسناد دیگر duplicative نکنید، بلکه به نمودار مربوط link دهید. Render را در Markdown viewer سازگار با Mermaid بررسی کنید و هر نمودار را با parser Mermaid اعتبارسنجی کنید. همهٔ نمودارها **target design** هستند، نه وضعیت production یا اجرای واقعی.

| فایل | هدف | سند مرجع |
|---|---|---|
| [context.md](context.md) | System context و بازیگران/adapterها | [نمای معماری](../architecture-overview.md) |
| [module-dependencies.md](module-dependencies.md) | ماژول‌ها و وابستگی مجاز | [مرز دامنه](../domain-boundaries.md) |
| [erd.md](erd.md) | رابطهٔ مفهومی موجودیت‌ها | [مدل داده](../data-model.md) |
| [order-lifecycle.md](order-lifecycle.md) | توالی پیشنهادی checkout/payment future | [قرارداد API](../api-contracts.md) |
| [inventory-states.md](inventory-states.md) | جدایی source snapshot و physical stock | [تأمین و موجودی](../inventory-and-supply.md) |
| [deployment.md](deployment.md) | deployableها و trust/infra مفهوم | [محیط‌ها](../environments-and-deployment.md) |
| [security-boundaries.md](security-boundaries.md) | مرز اعتماد و دادهٔ حساس | [مدل تهدید](../security-threat-model.md) |

تغییر این نمودارها باید با قواعد مالکیت/decision register سازگار باشد. مخصوصاً نمودار stock نباید supplier report را به balance فیزیکی وصل کند؛ نمودار deployment هیچ vendor/region انتخاب‌شده‌ای را نشان نمی‌دهد.
