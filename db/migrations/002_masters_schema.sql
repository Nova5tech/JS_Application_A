-- ==============================================================================
-- QUARRYBOOKS APPLICATION A — OFFICIAL ACCOUNTING & INVENTORY
-- Migration 002: Master Data Schema
-- Company, Financial Years, Chart of Accounts, Parties, Materials, UOMs, Taxes
-- ==============================================================================

-- 1. Companies Table
CREATE TABLE IF NOT EXISTS companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    trade_name VARCHAR(150),
    gstin VARCHAR(15) NOT NULL,
    pan VARCHAR(10) NOT NULL,
    state_code VARCHAR(2) NOT NULL, -- e.g. '37' for Andhra Pradesh
    phone VARCHAR(20),
    email VARCHAR(100),
    address TEXT,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Financial Years Table
CREATE TABLE IF NOT EXISTS financial_years (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    code VARCHAR(20) NOT NULL, -- e.g. '2026-27'
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    is_locked BOOLEAN NOT NULL DEFAULT FALSE,
    locked_at TIMESTAMPTZ,
    locked_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fy_company ON financial_years(company_id);
CREATE INDEX IF NOT EXISTS idx_fy_dates ON financial_years(start_date, end_date);

-- 3. Ledger Groups Table (Chart of Accounts Hierarchy)
CREATE TABLE IF NOT EXISTS ledger_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(20) NOT NULL, -- ASSETS, LIABILITIES, EQUITY, INCOME, EXPENSES
    parent_id UUID REFERENCES ledger_groups(id),
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Ledgers Table
CREATE TABLE IF NOT EXISTS ledgers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES ledger_groups(id),
    code VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    opening_balance NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    balance_type VARCHAR(2) NOT NULL DEFAULT 'DR', -- 'DR' or 'CR'
    current_balance NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (company_id, code)
);

CREATE INDEX IF NOT EXISTS idx_ledgers_company_group ON ledgers(company_id, group_id);

-- 5. Parties Table (Customers, Suppliers, Transporters)
CREATE TABLE IF NOT EXISTS parties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    ledger_id UUID REFERENCES ledgers(id),
    party_type VARCHAR(20) NOT NULL, -- CUSTOMER, SUPPLIER, TRANSPORTER
    party_code VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    trade_name VARCHAR(150),
    gstin VARCHAR(15),
    pan VARCHAR(10),
    state_code VARCHAR(2),
    contact_person VARCHAR(100),
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100),
    billing_address TEXT,
    delivery_site TEXT,
    credit_limit NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    credit_days INTEGER NOT NULL DEFAULT 0,
    opening_balance NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    balance_type VARCHAR(2) NOT NULL DEFAULT 'DR',
    current_balance NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (company_id, party_code)
);

CREATE INDEX IF NOT EXISTS idx_parties_type ON parties(party_type);
CREATE INDEX IF NOT EXISTS idx_parties_gstin ON parties(gstin);

-- 6. Bank Accounts Table
CREATE TABLE IF NOT EXISTS bank_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    ledger_id UUID NOT NULL REFERENCES ledgers(id),
    account_name VARCHAR(100) NOT NULL,
    bank_name VARCHAR(100) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    ifsc_code VARCHAR(20) NOT NULL,
    branch VARCHAR(100),
    opening_balance NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. Transporters and Vehicles Table
CREATE TABLE IF NOT EXISTS transporters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    gstin VARCHAR(15),
    phone VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    vehicle_number VARCHAR(20) NOT NULL UNIQUE,
    vehicle_type VARCHAR(50) DEFAULT 'Tipper / Truck',
    transporter_id UUID REFERENCES transporters(id),
    default_tare_weight NUMERIC(12, 3) NOT NULL DEFAULT 0.000, -- in Tonnes
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. Units of Measure (UOMs) Table
CREATE TABLE IF NOT EXISTS uoms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(50) NOT NULL,
    symbol VARCHAR(10) NOT NULL
);

-- 9. Materials Master Table
CREATE TABLE IF NOT EXISTS materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL, -- RAW_STONE, AGGREGATE, MANUFACTURED_SAND, BASE_MATERIAL, DUST, CONSUMABLE, FUEL
    grade_size VARCHAR(50), -- '6mm', '10mm', '12mm', '20mm', '40mm', 'GSB', 'WMM', 'M-Sand', 'P-Sand', 'Dust', 'Boulders'
    hsn_code VARCHAR(20) NOT NULL,
    base_uom VARCHAR(20) NOT NULL, -- 'Tonne', 'CFT', 'Brass', 'm3', 'Load', 'Litre'
    min_stock_level NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    standard_rate NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (company_id, code)
);

-- 10. Material Unit Conversions Table
CREATE TABLE IF NOT EXISTS material_conversions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
    from_uom VARCHAR(20) NOT NULL,
    to_uom VARCHAR(20) NOT NULL,
    conversion_factor NUMERIC(12, 6) NOT NULL, -- Multiplier: to_qty = from_qty * factor
    UNIQUE (material_id, from_uom, to_uom)
);

-- 11. Tax Rates Table
CREATE TABLE IF NOT EXISTS tax_rates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(50) NOT NULL,
    rate_percent NUMERIC(5, 2) NOT NULL,
    cgst_percent NUMERIC(5, 2) NOT NULL,
    sgst_percent NUMERIC(5, 2) NOT NULL,
    igst_percent NUMERIC(5, 2) NOT NULL
);

-- Seed Default UOMs
INSERT INTO uoms (id, code, name, symbol) VALUES
    ('20000000-0000-0000-0000-000000000001', 'TONNE', 'Metric Tonne', 'MT'),
    ('20000000-0000-0000-0000-000000000002', 'CFT', 'Cubic Feet', 'CFT'),
    ('20000000-0000-0000-0000-000000000003', 'BRASS', 'Brass (100 CFT)', 'Brass'),
    ('20000000-0000-0000-0000-000000000004', 'CUBIC_METER', 'Cubic Meter', 'm3'),
    ('20000000-0000-0000-0000-000000000005', 'LOAD', 'Truck Load', 'Load'),
    ('20000000-0000-0000-0000-000000000006', 'LITRE', 'Litre (Diesel)', 'Ltr'),
    ('20000000-0000-0000-0000-000000000007', 'PIECE', 'Pieces / Units', 'Pcs')
ON CONFLICT (code) DO NOTHING;

-- Seed Standard Tax Rates (GST)
INSERT INTO tax_rates (id, code, name, rate_percent, cgst_percent, sgst_percent, igst_percent) VALUES
    ('30000000-0000-0000-0000-000000000001', 'GST_0', 'Exempt / Nil 0%', 0.00, 0.00, 0.00, 0.00),
    ('30000000-0000-0000-0000-000000000002', 'GST_5', 'GST 5% (Crushed Stone / Boulder standard)', 5.00, 2.50, 2.50, 5.00),
    ('30000000-0000-0000-0000-000000000003', 'GST_12', 'GST 12%', 12.00, 6.00, 6.00, 12.00),
    ('30000000-0000-0000-0000-000000000004', 'GST_18', 'GST 18% (Transport / Consumables / Services)', 18.00, 9.00, 9.00, 18.00),
    ('30000000-0000-0000-0000-000000000005', 'GST_28', 'GST 28%', 28.00, 14.00, 14.00, 28.00)
ON CONFLICT (code) DO NOTHING;

-- Seed Standard Chart of Accounts Groups
INSERT INTO ledger_groups (id, code, name, category, is_system) VALUES
    ('40000000-0000-0000-0000-000000000001', 'CURRENT_ASSETS', 'Current Assets', 'ASSETS', TRUE),
    ('40000000-0000-0000-0000-000000000002', 'BANK_ACCOUNTS', 'Bank Accounts', 'ASSETS', TRUE),
    ('40000000-0000-0000-0000-000000000003', 'CASH_IN_HAND', 'Cash-in-Hand', 'ASSETS', TRUE),
    ('40000000-0000-0000-0000-000000000004', 'SUNDRY_DEBTORS', 'Sundry Debtors (Customers)', 'ASSETS', TRUE),
    ('40000000-0000-0000-0000-000000000005', 'STOCK_IN_HAND', 'Stock-in-Hand', 'ASSETS', TRUE),
    ('40000000-0000-0000-0000-000000000006', 'FIXED_ASSETS', 'Fixed Assets (Machinery & Plant)', 'ASSETS', TRUE),
    ('40000000-0000-0000-0000-000000000007', 'CURRENT_LIABILITIES', 'Current Liabilities', 'LIABILITIES', TRUE),
    ('40000000-0000-0000-0000-000000000008', 'SUNDRY_CREDITORS', 'Sundry Creditors (Suppliers)', 'LIABILITIES', TRUE),
    ('40000000-0000-0000-0000-000000000009', 'DUTIES_AND_TAXES', 'Duties & Taxes (GST/TDS)', 'LIABILITIES', TRUE),
    ('40000000-0000-0000-0000-000000000010', 'CAPITAL_ACCOUNT', 'Capital & Equity Account', 'EQUITY', TRUE),
    ('40000000-0000-0000-0000-000000000011', 'SALES_ACCOUNTS', 'Sales Accounts', 'INCOME', TRUE),
    ('40000000-0000-0000-0000-000000000012', 'DIRECT_INCOME', 'Direct Income', 'INCOME', TRUE),
    ('40000000-0000-0000-0000-000000000013', 'PURCHASE_ACCOUNTS', 'Purchase Accounts', 'EXPENSES', TRUE),
    ('40000000-0000-0000-0000-000000000014', 'DIRECT_EXPENSES', 'Direct Expenses (Diesel/Quarry/Crusher)', 'EXPENSES', TRUE),
    ('40000000-0000-0000-0000-000000000015', 'INDIRECT_EXPENSES', 'Indirect Expenses / Administrative', 'EXPENSES', TRUE)
ON CONFLICT (code) DO NOTHING;
