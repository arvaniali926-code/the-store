# مرزهای اعتماد و جریان داده

**Status:** threat-model target with local M4/5 API controls. Session/RBAC/CSRF, DTO validation and restricted audit exist in the app; edge/network controls, provider callbacks, imports, worker and secret manager are future-only.

```mermaid
flowchart LR
    subgraph Untrusted["ناحیهٔ untrusted"]
      Browser["Browser / user input"]
      Callback["Provider callback payload"]
      Import["CSV / media upload"]
    end

    subgraph EdgeZone["Public edge؛ انتخاب نشده"]
      Proxy["TLS edge / rate limit / request ID"]
      Web["Web renderer"]
    end

    subgraph PrivateZone["Private application zone؛ مفهومی"]
      API["API + server-side authz"]
      Domain["Domain modules / validation"]
      Worker["Worker / bounded retries"]
      Vault["Secret manager; future"]
    end

    subgraph DataZone["Private data zone؛ مفهومی"]
      DB[("PostgreSQL; PII/financial snapshots")]
      Store[("Object store; public/private policy")]
      Audit[("Restricted audit/outbox")]
    end

    Browser -->|"TLS; cookie/header validation"| Proxy
    Proxy --> Web
    Web -->|"same-origin request"| API
    Callback -->|"signature + timestamp + replay check"| API
    Import -->|"size/MIME/schema/scan"| API
    API --> Domain
    Domain --> DB
    Domain --> Audit
    DB --> Worker
    Worker --> Domain
    API --> Store
    Worker --> Store
    Vault -.-> API
    Vault -.-> Worker
```

اعتبارسنجی server-side در M4/5 از نشست مدیر، CSRF/RBAC و validation استفاده می‌کند؛ این‌ها test نفوذ یا control شبکه نیستند. Provider callback، upload/import یا worker در این Mission به این app وصل نشده‌اند. «TLS edge», «secret manager», private zone و controls در این تصویر هدف آینده‌اند. کنترل داده و threatها در [مدل تهدید](../security-threat-model.md) تشریح شده‌اند.
