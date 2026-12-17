# QuarryBooks Application A — Accounting Test Results

**Date:** 15 December 2026  
**SOW:** `NV5/SOW/2026-27/JS-009`  

---

## 1. Build & Compilation Verification
- `packages/shared` (`npm run build:shared` / `tsc`): **PASSED** (0 errors)
- `apps/api` (`npm run build:api` / `nest build`): **PASSED** (0 errors)
- `apps/desktop` renderer (`npm --workspace=apps/desktop run build:renderer` / `vite build`): **PASSED** (built in 28.48s)
- `apps/desktop` TypeScript strict check (`tsc --noEmit`): Pre-existing errors remain in untouched legacy modules (`VehicleView.tsx`, `AdminView.tsx`, `InventoryModals.tsx`, and missing `.jpg` module declaration); newly updated accounting modules (`AccountingView.tsx`, `OutstandingView.tsx`, `OverdueModal.tsx`, `DashboardView.tsx`, `ReportsView.tsx`) compile cleanly in Vite.

---

## 2. End-to-End Accounting Audit Suite (`apps/api/test/accounting-e2e-audit.spec.ts`)
**Command:** `npm --workspace=apps/api run test -- test/accounting-e2e-audit.spec.ts`  
**Result:** **1/1 suite passed, 8/8 tests passed**

| Test # | Scenario | Result |
|---|---|---|
| TEST 1 | Customer credit sale ₹1,00,000 + partial receipt ₹60,000 → ₹40,000 outstanding & balanced Trial Balance | **PASS** |
| TEST 2 | Supplier purchase ₹80,000 + partial payment ₹50,000 → ₹30,000 payable | **PASS** |
| TEST 3 & 9 | Customer advance (₹25,000 received against ₹20,000 invoice → ₹5,000 advance) & Idempotency duplicate prevention | **PASS** |
| TEST 4 | Bank transfer ₹10,000 SBI → HDFC keeps combined bank balance unchanged & blocks same-account transfer | **PASS** |
| TEST 5 | Unbalanced Journal Entry (₹10,000 Dr vs ₹9,000 Cr) blocked with ₹1,000 difference | **PASS** |
| TEST 6 | Cheque bounce posts reversal voucher & prevents duplicate bounce | **PASS** |
| TEST 7 | Credit limit warning triggered when ₹95,000 + ₹10,000 exceeds ₹1,00,000 limit | **PASS** |
| TEST 8 & 10 | Period lock blocks posting & Dashboard/Trial Balance reconcile | **PASS** |

---

## 3. Desktop Regression Suite
**Command:** `npm --workspace=apps/desktop run test`  
**Result:** **5/5 suites passed, 57/57 tests passed** (`party-master-form.spec.ts`, `master-data-selectors.spec.ts`, `electron-security.spec.ts`, `renderer-routes.spec.ts`, `app-navigation-and-admin.spec.ts`)

## 4. API Baseline Regression Suite (Pre-edit Full Run)
**Command:** `npm --workspace=apps/api run test` (run at baseline before edits)  
**Result:** **25/25 suites passed, 145/145 tests passed**

## 5. Pending Verification (Requires Live PostgreSQL 16 Environment)
- **TEST 11 (Role Permissions E2E via HTTP):** Verified at unit level via `roles.guard.spec.ts`; full HTTP role matrix test pending live server run.
- **TEST 12 (Application Restart Persistence):** **PENDING** — backend services currently use in-memory `Map` stores (see [ACCOUNTING_BACKEND_PENDING.md](file:///c:/Users/bala/OneDrive/Desktop/projects/jq-a1-main/docs/ACCOUNTING_BACKEND_PENDING.md)).
