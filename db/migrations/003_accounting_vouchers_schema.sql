-- ==============================================================================
-- QUARRYBOOKS APPLICATION A — OFFICIAL ACCOUNTING & INVENTORY
-- Migration 003: Core Double-Entry Accounting Engine & Banking Vouchers
-- Vouchers, Voucher Lines, Bank Reconciliation Statement (BRS), Cheque Tracking
-- ==============================================================================

-- 1. Vouchers Table
CREATE TABLE IF NOT EXISTS vouchers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    financial_year_id UUID NOT NULL REFERENCES financial_years(id) ON DELETE CASCADE,
    voucher_type VARCHAR(20) NOT NULL, -- RECEIPT, PAYMENT, CONTRA, JOURNAL, SALES, PURCHASE
    voucher_number VARCHAR(50) NOT NULL, -- e.g. RCPT/26-27/0001
    voucher_date DATE NOT NULL,
    narration TEXT,
    reference_no VARCHAR(100), -- Cheque no, UTR, NEFT/RTGS ref, or Bill ref
    status VARCHAR(20) NOT NULL DEFAULT 'POSTED', -- DRAFT, POSTED, CANCELLED
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (company_id, voucher_number)
);

CREATE INDEX IF NOT EXISTS idx_vouchers_company_date ON vouchers(company_id, voucher_date);
CREATE INDEX IF NOT EXISTS idx_vouchers_type ON vouchers(voucher_type);
CREATE INDEX IF NOT EXISTS idx_vouchers_fy ON vouchers(financial_year_id);

-- 2. Voucher Lines Table (Debit & Credit Posting Lines)
CREATE TABLE IF NOT EXISTS voucher_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    voucher_id UUID NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
    ledger_id UUID NOT NULL REFERENCES ledgers(id),
    debit NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    credit NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    narration TEXT,
    line_order INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_voucher_lines_voucher ON voucher_lines(voucher_id);
CREATE INDEX IF NOT EXISTS idx_voucher_lines_ledger ON voucher_lines(ledger_id);

-- 3. Bank Reconciliation Table (BRS)
CREATE TABLE IF NOT EXISTS bank_reconciliations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    voucher_id UUID NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
    ledger_id UUID NOT NULL REFERENCES ledgers(id), -- Bank Ledger
    bank_statement_date DATE,
    clearance_date DATE,
    is_reconciled BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    reconciled_by UUID REFERENCES users(id),
    reconciled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_brs_voucher ON bank_reconciliations(voucher_id);
CREATE INDEX IF NOT EXISTS idx_brs_ledger ON bank_reconciliations(ledger_id);
CREATE INDEX IF NOT EXISTS idx_brs_clearance ON bank_reconciliations(clearance_date);

-- 4. Cheques & Electronic Reference Tracking Table
CREATE TABLE IF NOT EXISTS cheques (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    voucher_id UUID NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
    cheque_number VARCHAR(50) NOT NULL,
    cheque_date DATE NOT NULL,
    bank_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, CLEARED, BOUNCED
    cleared_at TIMESTAMPTZ,
    bounced_at TIMESTAMPTZ,
    bounce_reason TEXT,
    bounce_charges NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cheques_voucher ON cheques(voucher_id);
CREATE INDEX IF NOT EXISTS idx_cheques_status ON cheques(status);
