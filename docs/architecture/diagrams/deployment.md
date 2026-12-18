# استقرار منطقی پیشنهادی

**Status:** conceptual only. Vendor/region/domain/CDN/production account انتخاب نشده؛ local Compose فقط DB است.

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

Private network/DB و مسیر staging/prod باید بر اساس میزبان انتخابی review شود. Local implementation فعلی DB را روی `127.0.0.1` expose می‌کند و app/env دیگری ندارد. این نمودار راهنمای طراحی است، نه IaC یا public deployment.
