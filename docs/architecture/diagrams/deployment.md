# استقرار منطقی پیشنهادی

**Status:** target deployment conceptual only. Vendor/region/domain/CDN/production account انتخاب نشده؛ M4/5 local demo دارای Web/API و PGlite است اما deployment Production نیست.

```mermaid
flowchart LR
    Browser["مرورگر کاربر"] -->|"HTTPS؛ same-origin"| Edge["Edge / reverse proxy\nprovider نامشخص"]

    subgraph AppEnv["Application environment؛ آینده"]
      Web["Web SSR storefront/admin"]
      API["API modular monolith"]
      Worker["Worker؛ همان codebase"]
      Web -->|"relative /api/v1"| API
      API -->|"transaction/domain contracts"| DB
      DB[("PostgreSQL primary")]
      DB -->|"transactional outbox"| Worker
      API -->|"private, scoped access"| Media[("Object storage")]
      Worker -->|"private, scoped access"| Media
      Cache[("Optional cache/queue; deferred")]
      API -.-> Cache
      Worker -.-> Cache
    end

    Edge --> Web
    Edge --> API
    Worker -.->|"adapter پس از approval؛ نه الان"| Provider["PSP / SMS / supplier / carrier\nنامشخص"]
    Secrets["Secret manager per environment\nprovider نامشخص"] -.-> API
    Secrets -.-> Worker
```

Private network/DB و مسیر staging/prod باید بر اساس میزبان انتخابی review شود. دمو local M4/5، Next.js و NestJS را همراه PGlite اجرا می‌کند؛ PGlite فقط روی loopback گوش می‌دهد و web/API برای preview محیط توسعه bind می‌شوند. این bind استقرار Production نیست. این نمودار راهنمای طراحی است، نه IaC یا public deployment.
