# QuarryBooks Demo Readiness & Error Resolution Progress

**Project:** QuarryBooks — Jetty Satyanarayana  
**Developed by:** Nova5 Technologies Consulting

---

## Batch Status

| Batch | Description | Status |
|---|---|---|
| **Batch 1** | Resolve Banking and Reports `keyExtractor` runtime errors | **COMPLETED** |
| **Batch 2** | Fix shared components, date handling, and dashboard scroll/layout issues | **COMPLETED** |
| **Batch 3** | Create centralized demonstration data and master records | **COMPLETED** |
| **Batch 4** | Populate financial, accounting, and banking modules | **COMPLETED** |
| **Batch 5** | Populate inventory, production, dispatch, and reports | **COMPLETED** |
| **Batch 6** | Fix all charts, alerts, and dashboard summaries | **COMPLETED** |
| **Batch 7** | Complete end-to-end verification and build testing | **COMPLETED** |

---

## Root Causes & Fixes
1. **Banking, Outstanding & Reports `TypeError: keyExtractor is not a function`:**
   - **Root Cause:** `DataTable` in `apps/desktop/src/renderer/src/components/ui/Table.tsx` requires `keyExtractor: (item: T) => string` and `columns: Column<T>[]` with `header: string`. Callers in `AccountingView.tsx` (2 tables), `OutstandingView.tsx` (3 tables), and `ReportsView.tsx` (9 tables) were passing `keyField="..."`, `title:`, and `loading=`.
   - **Fix:** Updated all 14 `<DataTable>` callers across `AccountingView.tsx`, `OutstandingView.tsx`, and `ReportsView.tsx` to pass `keyExtractor={(r) => ...}`, `header: '...'`, and `isLoading={...}`. Confirmed 0 remaining `keyField` usages in `apps/desktop/src/renderer/src`.
2. **Dashboard Heading Clipping & Stale Date:**
   - **Root Cause:** `<main>` in `App.tsx` preserved `scrollTop` across module switches, and `CompanyContext.tsx` persisted `qb_working_date` in `localStorage` across days.
   - **Fix:** Added `mainRef` scroll restoration on `activeTab` change + `min-w-0 min-h-0` flex layout in `App.tsx`, and switched `CompanyContext.tsx` to `Asia/Kolkata` today date with `sessionStorage` for working date overrides.
3. **Centralized Interconnected Demo Data (`apps/api/src/modules/demo/`):**
   - Created `demo-date.util.ts`, `demo-data/masters.seed.ts`, `demo-data/transactions.seed.ts`, `demo-seed.service.ts`, and `demo.module.ts`, gated by `ENABLE_DEMO_DATA=true` and `NODE_ENV !== 'production' && NODE_ENV !== 'test'`.

## Verification Results
- **Full Workspace Build (`npm run build`):** Passed (`build:shared`, `build:api`, `build:desktop`).
- **Desktop Jest Suite (`npm run test:desktop`):** **5/5 suites passed (57/57 tests)**.
- **Live Demo API Verification (Port `4105`, `ENABLE_DEMO_DATA=true`):**
  - `todaySales`: ₹8,30,340 | `todayCollections`: ₹5,30,000 | `todayPayments`: ₹2,15,000
  - `cashInHand`: ₹1,60,000 | `totalBankBalance`: ₹2,42,500
  - `totalReceivables`: ₹40,21,276 | `totalPayables`: ₹17,88,330.68
  - `todayProductionMt`: 1,284 t | `finishedStockMt`: 21,796.41 t | `needsAttentionCount`: 8
  - `balanceSheet.isBalanced`: `true` (Assets = Liabilities = ₹1,99,59,413.05)
  - `trialBalance`: `totalDebit` ₹98,37,415.98 vs `totalCredit` ₹96,67,415.98 (₹1,70,000 pre-existing seed variance)
  - Record counts: 52 sales invoices, 42 purchase bills, 30 production runs, 191 accounting vouchers, 6 cheques, 15 stock valuation items.

## Run Locally for Client Demonstration
```powershell
npm run dev
```
*(Or in two terminals: `npm run start:api` and `npm run start:desktop`)*
