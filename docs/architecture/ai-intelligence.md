# Mission 10: store intelligence (local advisory mode)

## Current implementation

The `/api/v1/intelligence` endpoints are deterministic local code, not an LLM, agent, or external provider. Discovery uses only published catalog listing results (maximum 100 records), server-owned price/specification values, and availability. Results omit OUT_OF_STOCK, STALE, and UNKNOWN products and expose reasons/limitations from matching terms and missing specification fields. Comparison returns published catalog specification values and missing slugs only. Public support intentionally abstains and escalates: no approved policy knowledge base for returns, warranties, shipping, or payments exists in this repository, so it does not assert those policies. The admin catalog-quality endpoint is protected by admin session, CSRF, and role guards; it reports missing fields and observed availability without mutation.

## Provider boundary and future integration

There is currently no AI provider interface wired, model configuration, prompt registry, model output parsing, provider retry policy, or usage/cost ledger, because no model provider is approved or configured. Future adapter work must be isolated behind an application-owned interface, define versioned prompt IDs and schema-validated outputs, limit retries/rate/cost, and preserve deterministic catalog/authorization checks as final authority. Do not add credentials to source control. Enable external inference only after explicit owner approval and a privacy review. No customer/profile/order data may enter provider requests.

## Security and execution policy

All endpoints validate input length/type; API-wide throttling is enabled (120 requests/minute default). Inputs are treated as plain search/question text; no tool execution, privileged prompt interpretation, data lookup by customer, writes, or autonomous action is supported. Provider content is absent. AI-intelligence customer endpoints are advisory only. The admin quality endpoint is read-only. No price, stock, supplier, order, payment, refund, or external communication operation is available here.

## Limitations and open decisions

Term matching is intentionally rudimentary and does not semantically understand arbitrary natural language. Budget extraction accepts a narrow textual format and converts large rial-like values heuristically; the UI describes all results as local suggestions and requires re-checking product price/stock. Matching must not be treated as a guarantee. Only the first 100 published records are scanned. No reliable views/compare analytics exist; no behavioral personalization is claimed. No approved store support policy sources exist. Product data in this repository may be synthetic. A real Persian-capable model, taxonomy/units, approved knowledge base, human-support destination, consent/privacy rules, provider budget, and benchmark are owner decisions.
