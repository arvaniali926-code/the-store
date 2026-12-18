# ADR-0008: جداسازی محیط و secret boundary

- **Status:** safeguard confirmed؛ ابزار secret management و production IAM پیشنهادی/باز است.
- **تاریخ:** 2026-12-18
- **مرتبط:** [محیط‌ها و انتشار](../environments-and-deployment.md)، [تهدید و امنیت](../security-threat-model.md).

## زمینه

Development/test/staging/prod نباید credential، DB، storage یا دادهٔ شخصی مشترک داشته باشند. Repository نباید secret واقعی داشته باشد. این‌ها قیدهای امنیتی‌اند؛ provider/hosting هنوز انتخاب نشده.

## پیشنهاد

- `.env` محلی ignore؛ `.env.example` با placeholder محلی آشکار؛ secrets فقط از secret manager/provider امن یا runtime environment محدود و per-environment inject شوند.
- Dev/test fixtures synthetic؛ staging sandbox only پس از approval؛ production credentials never copied.
- Production secret access least privilege, rotation, audit/revoke؛ secret never in URL, browser bundle, container image, docs, logs or support chat.
- DB local port loopback-only. Compose DB volume توسعه است و backup/HA/secret manager نیست.

## پیامدها

- Positive: blast radius smaller, less accidental leakage and safer testing.
- Negative: secret manager, IAM/bootstrap, rotation and local onboarding need design after provider selection.
- `.env.example` committed values are non-secret placeholders only; no real credentials were created.

## گیت

After hosting approval, define per-environment identity, secret manager, audit/rotation, emergency revocation, encryption keys, network/private DB and CI role. Test secret scan and verify no value enters client/build logs. No production environment/config created in Mission 3.
