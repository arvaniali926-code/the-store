# ADR-0007: انتخاب میزبان و region به‌تعویق افتاده

- **Status:** Open — هیچ vendor, domain, region, CDN/WAF یا خریدی انتخاب نشده است.
- **تاریخ:** 2026-12-18
- **وابستگی:** D-02 (بودجه)، D-17…D-20 (قانون/حریم)، D-25 (میزبان/محل داده)، D-29 (SLO).

## زمینه

بازار ایران و محل داده/دسترسی شبکه می‌تواند بر latency، قانون، پشتیبانی، هزینه و provider reachability اثر بگذارد. میزبان/بودجه/ترافیک/support owner معلوم نیست. صرفاً «معمول» یا «در دسترس» فرض کردن vendor مناسب نیست.

## تصمیم

در Mission 3 میزبان production، data region، DNS/domain، CDN, WAF, email/SMS/payment/supplier/carrier vendor **انتخاب نمی‌شود**؛ هیچ حساب/سرویس/تعهد مالی ایجاد نمی‌شود. برای معماری deployment از interfaceهای قابل تعویض استفاده شود و local DB scaffold را از production جدا نگه دارید.

## معیار انتخاب برای بازگشایی

مالک/مشاور بررسی کند: قانون جاری و data residency؛ market reachability/network; latency; region/backup restore; managed PostgreSQL; secret/IAM; TLS/CDN/WAF; incident support; availability SLA; export/lock-in; total monthly/usage cost; terms, eligibility and support. معیارها/وزن‌ها را مالک تعیین کند. No credentials in chat or docs.

## پیامدها

Architecture deployment remains conceptual, no CI deploy target, no IaC or production security control proof. This open status is intentional, not an architecture defect to resolve by guess. Re-open only with owner direction and evidence; record selected option in new ADR and get approval before purchase/deployment.
