-- ====================================================================
-- QUARRYBOOKS APPLICATION A — MIGRATION 006: PURCHASES & STATUTORY SCHEMA
-- ====================================================================

-- 1. Purchase Bills (Inward Tax Invoices & Vendor Dues)
CREATE TABLE IF NOT EXISTS purchase_bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    bill_number VARCHAR(50) NOT NULL,
    supplier_invoice_number VARCHAR(50) NOT NULL,
    supplier_invoice_date DATE NOT NULL,
    bill_date DATE NOT NULL,
    due_date DATE NOT NULL,
    supplier_party_id UUID NOT NULL REFERENCES parties(id) ON DELETE RESTRICT,
    supplier_name VARCHAR(150) NOT NULL,
    supplier_gstin VARCHAR(15),
    is_interstate BOOLEAN NOT NULL DEFAULT FALSE,
    inward_slip_id UUID REFERENCES weighbridge_inwards(id) ON DELETE SET NULL,
    subtotal_taxable NUMERIC(15, 2) NOT NULL CHECK (subtotal_taxable >= 0),
    cgst_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (cgst_amount >= 0),
    sgst_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (sgst_amount >= 0),
    igst_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (igst_amount >= 0),
    total_tax_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (total_tax_amount >= 0),
    round_off NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(15, 2) NOT NULL CHECK (grand_total > 0),
    paid_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (paid_amount >= 0),
    balance_amount NUMERIC(15, 2) NOT NULL CHECK (balance_amount >= 0),
    payment_status VARCHAR(20) NOT NULL DEFAULT 'UNPAID', -- UNPAID, PARTIAL, PAID
    credit_days INT NOT NULL DEFAULT 30,
    status VARCHAR(20) NOT NULL DEFAULT 'POSTED', -- POSTED, CANCELLED
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT uq_purchase_bills_number UNIQUE (company_id, bill_number)
);

CREATE INDEX IF NOT EXISTS idx_purchase_bills_company_date ON purchase_bills(company_id, bill_date);
CREATE INDEX IF NOT EXISTS idx_purchase_bills_supplier ON purchase_bills(supplier_party_id);
CREATE INDEX IF NOT EXISTS idx_purchase_bills_due_date ON purchase_bills(due_date);

-- 2. Purchase Bill Line Items
CREATE TABLE IF NOT EXISTS purchase_bill_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID NOT NULL REFERENCES purchase_bills(id) ON DELETE CASCADE,
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    material_name VARCHAR(100) NOT NULL,
    hsn_code VARCHAR(10) NOT NULL,
    quantity NUMERIC(12, 3) NOT NULL CHECK (quantity > 0),
    uom VARCHAR(20) NOT NULL DEFAULT 'Tonne',
    unit_rate NUMERIC(15, 2) NOT NULL CHECK (unit_rate >= 0),
    taxable_amount NUMERIC(15, 2) NOT NULL CHECK (taxable_amount >= 0),
    cgst_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    cgst_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    sgst_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    sgst_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    igst_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(15, 2) NOT NULL CHECK (total_amount >= 0)
);

CREATE INDEX IF NOT EXISTS idx_purchase_lines_bill ON purchase_bill_lines(bill_id);

-- 3. Supplier Bill Payment Allocations
CREATE TABLE IF NOT EXISTS supplier_bill_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    payment_voucher_id UUID NOT NULL REFERENCES vouchers(id) ON DELETE RESTRICT,
    purchase_bill_id UUID NOT NULL REFERENCES purchase_bills(id) ON DELETE RESTRICT,
    allocated_amount NUMERIC(15, 2) NOT NULL CHECK (allocated_amount > 0),
    allocation_date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_supplier_allocation UNIQUE (payment_voucher_id, purchase_bill_id)
);

CREATE INDEX IF NOT EXISTS idx_supplier_allocations_bill ON supplier_bill_allocations(purchase_bill_id);
