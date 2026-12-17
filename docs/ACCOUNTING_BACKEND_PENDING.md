# QuarryBooks Application A — Backend & External Dependencies

**Project:** Nova5 QuarryBooks (Application A)  
**SOW:** `NV5/SOW/2026-27/JS-009`  

---

## 1. PostgreSQL 16 Persistence Layer (`BACKEND PENDING` for Production)
- **Current State:**  
  SQL schema migrations exist in `db/migrations/001_initial_schema.sql` through `006_purchases_and_statutory_schema.sql`. However, all NestJS services (`AccountingService`, `AccountsService`, `PartyService`, `CompanyService`, `SalesService`, `PurchasesService`, `InventoryService`, `AuditService`) currently store records in in-memory `Map` collections and re-seed sample data on process startup.
- **Impact:**  
  Data does not persist across API server restarts. Concurrent multi-user locking and PostgreSQL `NUMERIC(15,2)` atomic transactions (`BEGIN`/`COMMIT`/`ROLLBACK`) are simulated in-memory rather than executed against PostgreSQL 16.
- **Required Production Action:**  
  Wire a PostgreSQL connection pool (`pg` is already in `apps/api/package.json`) or repository layer into the NestJS services using `db/migrations/001..006.sql` (plus migrations for TDS, expense vouchers, and advances) without breaking existing REST API contracts or Jest unit/integration tests.

## 2. Application B — Cash Accounts (Out of Repo)
- **SOW Section 3.3:** Separate standalone desktop application with its own login, PostgreSQL database, and roles (`Super Admin`, `Entry Cashier`).
- **Status:** Source code for Application B is not present in `jq-a1-main`. Maintained strictly separate from Application A per SOW Section 2.

## 3. Mobile Web Access — Super Admin (Out of Repo)
- **SOW Section 3.4:** Mobile-friendly PWA/web page for Super Admin connecting over HTTPS/VPN to local server, with separate PIN for Application B data.
- **Status:** Source code for Mobile Web Access is not present in `jq-a1-main`.

## 4. Missing Reference Documents
- `API_CONTRACT_APP_A.md`, `APP_A_FRONTEND_AUDIT.md`, and `CHANGE_REQUESTS.md` were not found in the repository.
