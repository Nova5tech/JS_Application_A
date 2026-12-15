-- ====================================================================
-- QUARRYBOOKS APPLICATION A — MIGRATION 005: SALES & RECEIVABLES SCHEMA
-- ====================================================================

-- 1. Sales Invoices (GST Compliant Tax Invoices)
CREATE TABLE IF NOT EXISTS sales_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    invoice_number VARCHAR(50) NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    customer_party_id UUID NOT NULL REFERENCES parties(id) ON DELETE RESTRICT,
    customer_name VARCHAR(150) NOT NULL,
    customer_gstin VARCHAR(15),
    place_of_supply VARCHAR(50) NOT NULL DEFAULT '37-Andhra Pradesh',
    is_interstate BOOLEAN NOT NULL DEFAULT FALSE,
    vehicle_number VARCHAR(20) NOT NULL,
    driver_name VARCHAR(100),
    destination_site TEXT,
    eway_bill_number VARCHAR(50),
    weighbridge_slip_id UUID REFERENCES weighbridge_inwards(id) ON DELETE SET NULL,
    challan_id UUID,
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
    CONSTRAINT uq_sales_invoices_number UNIQUE (company_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS idx_sales_invoices_company_date ON sales_invoices(company_id, invoice_date);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_customer ON sales_invoices(customer_party_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_status ON sales_invoices(payment_status);

-- 2. Sales Invoice Line Items
CREATE TABLE IF NOT EXISTS sales_invoice_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES sales_invoices(id) ON DELETE CASCADE,
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    material_name VARCHAR(100) NOT NULL,
    hsn_code VARCHAR(10) NOT NULL DEFAULT '25171010',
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

CREATE INDEX IF NOT EXISTS idx_sales_lines_invoice ON sales_invoice_lines(invoice_id);

-- 3. Outward Delivery Challans (Dispatch)
CREATE TABLE IF NOT EXISTS delivery_challans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    challan_number VARCHAR(50) NOT NULL,
    dispatch_date DATE NOT NULL,
    customer_party_id UUID NOT NULL REFERENCES parties(id) ON DELETE RESTRICT,
    customer_name VARCHAR(150) NOT NULL,
    vehicle_number VARCHAR(20) NOT NULL,
    driver_name VARCHAR(100),
    destination_site TEXT NOT NULL,
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    material_name VARCHAR(100) NOT NULL,
    quantity_dispatched_mt NUMERIC(12, 3) NOT NULL CHECK (quantity_dispatched_mt > 0),
    gross_weight_mt NUMERIC(12, 3) NOT NULL CHECK (gross_weight_mt >= 0),
    tare_weight_mt NUMERIC(12, 3) NOT NULL CHECK (tare_weight_mt >= 0),
    net_weight_mt NUMERIC(12, 3) NOT NULL CHECK (net_weight_mt > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'DISPATCHED', -- DISPATCHED, INVOICED, CANCELLED
    idempotency_key VARCHAR(100) NOT NULL,
    sales_invoice_id UUID REFERENCES sales_invoices(id) ON DELETE SET NULL,
    stock_ledger_entry_id UUID REFERENCES stock_ledger_entries(id) ON DELETE SET NULL,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT uq_delivery_challan_number UNIQUE (company_id, challan_number),
    CONSTRAINT uq_delivery_challan_idempotency UNIQUE (company_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_challans_company_date ON delivery_challans(company_id, dispatch_date);

-- 4. Customer Receipt Allocations (Bill-by-Bill clearing)
CREATE TABLE IF NOT EXISTS customer_bill_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    receipt_voucher_id UUID NOT NULL REFERENCES vouchers(id) ON DELETE RESTRICT,
    sales_invoice_id UUID NOT NULL REFERENCES sales_invoices(id) ON DELETE RESTRICT,
    allocated_amount NUMERIC(15, 2) NOT NULL CHECK (allocated_amount > 0),
    allocation_date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_bill_allocation UNIQUE (receipt_voucher_id, sales_invoice_id)
);

CREATE INDEX IF NOT EXISTS idx_bill_allocations_invoice ON customer_bill_allocations(sales_invoice_id);
