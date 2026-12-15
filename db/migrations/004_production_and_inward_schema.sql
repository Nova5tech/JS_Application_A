-- ====================================================================
-- QUARRYBOOKS APPLICATION A — MIGRATION 004: PRODUCTION & INVENTORY SCHEMA
-- ====================================================================

-- 1. Stock Ledger Entries (Immutable movement ledger)
CREATE TABLE IF NOT EXISTS stock_ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    movement_type VARCHAR(30) NOT NULL, -- INWARD_RAW, PRODUCTION_INPUT, PRODUCTION_OUTPUT, DISPATCH_SALES, STORE_ISSUE, ADJUSTMENT_ADD, ADJUSTMENT_SUB
    movement_date DATE NOT NULL,
    quantity NUMERIC(12, 3) NOT NULL, -- Positive for stock additions, negative for stock reductions
    balance_after NUMERIC(12, 3) NOT NULL,
    uom VARCHAR(20) NOT NULL DEFAULT 'Tonne',
    reference_type VARCHAR(50) NOT NULL, -- WEIGHBRIDGE_INWARD, PRODUCTION_RUN, SALES_DISPATCH, STORE_ISSUE, STOCK_ADJUSTMENT
    reference_id UUID,
    reference_number VARCHAR(50),
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_stock_ledger_material ON stock_ledger_entries(company_id, material_id, movement_date);
CREATE INDEX IF NOT EXISTS idx_stock_ledger_ref ON stock_ledger_entries(reference_type, reference_id);

-- 2. Current Stock Balances per Material
CREATE TABLE IF NOT EXISTS stock_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    current_stock NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    uom VARCHAR(20) NOT NULL DEFAULT 'Tonne',
    reorder_level NUMERIC(12, 3) DEFAULT 0.000,
    last_updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_stock_balances_company_material UNIQUE (company_id, material_id)
);

-- 3. Raw Material Inward Weighbridge Slips
CREATE TABLE IF NOT EXISTS weighbridge_inwards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    slip_number VARCHAR(50) NOT NULL,
    inward_date DATE NOT NULL,
    time_in TIME,
    time_out TIME,
    vehicle_number VARCHAR(20) NOT NULL,
    driver_name VARCHAR(100),
    supplier_party_id UUID REFERENCES parties(id) ON DELETE RESTRICT,
    supplier_name VARCHAR(150),
    quarry_pit_source VARCHAR(100),
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    material_name VARCHAR(100) NOT NULL,
    gross_weight_mt NUMERIC(12, 3) NOT NULL CHECK (gross_weight_mt >= 0),
    tare_weight_mt NUMERIC(12, 3) NOT NULL CHECK (tare_weight_mt >= 0),
    net_weight_mt NUMERIC(12, 3) NOT NULL CHECK (net_weight_mt >= 0),
    royalty_permit_number VARCHAR(100),
    transit_pass_number VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED', -- COMPLETED, CANCELLED
    weighbridge_operator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_weighbridge_inwards_slip UNIQUE (company_id, slip_number),
    CONSTRAINT chk_weighbridge_weights CHECK (gross_weight_mt >= tare_weight_mt)
);

CREATE INDEX IF NOT EXISTS idx_inwards_company_date ON weighbridge_inwards(company_id, inward_date);
CREATE INDEX IF NOT EXISTS idx_inwards_vehicle ON weighbridge_inwards(vehicle_number);

-- 4. Crushing Production Runs
CREATE TABLE IF NOT EXISTS production_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    run_number VARCHAR(50) NOT NULL,
    run_date DATE NOT NULL,
    shift VARCHAR(20) NOT NULL DEFAULT 'Day', -- Day, Night, General
    crusher_unit VARCHAR(50) NOT NULL DEFAULT 'Primary Crushing Plant',
    start_time TIME,
    end_time TIME,
    machine_hours NUMERIC(6, 2) NOT NULL DEFAULT 0.00 CHECK (machine_hours >= 0),
    electricity_kwh NUMERIC(10, 2) DEFAULT 0.00,
    raw_material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    raw_material_consumed_mt NUMERIC(12, 3) NOT NULL CHECK (raw_material_consumed_mt > 0),
    total_finished_goods_mt NUMERIC(12, 3) NOT NULL CHECK (total_finished_goods_mt >= 0),
    process_loss_mt NUMERIC(12, 3) NOT NULL DEFAULT 0.000 CHECK (process_loss_mt >= 0),
    yield_percentage NUMERIC(5, 2) NOT NULL CHECK (yield_percentage >= 0 AND yield_percentage <= 100),
    abnormal_yield_flag BOOLEAN NOT NULL DEFAULT FALSE, -- True if yield < 90% (process loss > 10%)
    supervisor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_production_runs_number UNIQUE (company_id, run_number),
    CONSTRAINT chk_production_balance CHECK (total_finished_goods_mt <= raw_material_consumed_mt)
);

CREATE INDEX IF NOT EXISTS idx_prod_runs_company_date ON production_runs(company_id, run_date);

-- 5. Crushing Production Run Outputs (Multi-grade aggregate distribution)
CREATE TABLE IF NOT EXISTS production_run_outputs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    production_run_id UUID NOT NULL REFERENCES production_runs(id) ON DELETE CASCADE,
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    material_name VARCHAR(100) NOT NULL,
    grade_size VARCHAR(50), -- 40mm, 20mm, 10mm, 6mm, M-Sand, P-Sand, GSB, Dust
    quantity_produced_mt NUMERIC(12, 3) NOT NULL CHECK (quantity_produced_mt > 0),
    output_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.00
);

CREATE INDEX IF NOT EXISTS idx_prod_outputs_run ON production_run_outputs(production_run_id);

-- 6. Diesel Consumption Log
CREATE TABLE IF NOT EXISTS diesel_consumptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    slip_number VARCHAR(50) NOT NULL,
    issue_date DATE NOT NULL,
    equipment_type VARCHAR(50) NOT NULL, -- Crusher Genset, Excavator, Loader, Tipper, Drilling Rig
    vehicle_or_equipment_id VARCHAR(50) NOT NULL,
    opening_meter NUMERIC(10, 1),
    closing_meter NUMERIC(10, 1),
    hours_or_km_run NUMERIC(10, 1),
    quantity_litres NUMERIC(10, 2) NOT NULL CHECK (quantity_litres > 0),
    diesel_material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    issued_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
    purpose TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_diesel_slip UNIQUE (company_id, slip_number)
);

CREATE INDEX IF NOT EXISTS idx_diesel_company_date ON diesel_consumptions(company_id, issue_date);

-- 7. Stores & Spares Consumption Log
CREATE TABLE IF NOT EXISTS stores_issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    issue_number VARCHAR(50) NOT NULL,
    issue_date DATE NOT NULL,
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    material_name VARCHAR(100) NOT NULL,
    quantity NUMERIC(12, 3) NOT NULL CHECK (quantity > 0),
    uom VARCHAR(20) NOT NULL,
    equipment_machine_name VARCHAR(100) NOT NULL,
    issue_category VARCHAR(50) NOT NULL DEFAULT 'Breakdown', -- Maintenance, Breakdown, Routine
    issued_to_technician VARCHAR(100),
    issued_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_stores_issue_number UNIQUE (company_id, issue_number)
);

-- 8. Physical Stock Verification & Adjustments
CREATE TABLE IF NOT EXISTS stock_counts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    count_number VARCHAR(50) NOT NULL,
    audit_date DATE NOT NULL,
    audited_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
    material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    material_name VARCHAR(100) NOT NULL,
    book_stock_mt NUMERIC(12, 3) NOT NULL,
    physical_stock_mt NUMERIC(12, 3) NOT NULL,
    difference_mt NUMERIC(12, 3) NOT NULL, -- physical_stock - book_stock
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL', -- PENDING_APPROVAL, APPROVED, REJECTED
    approved_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    adjustment_entry_id UUID REFERENCES stock_ledger_entries(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_stock_count_number UNIQUE (company_id, count_number)
);

CREATE INDEX IF NOT EXISTS idx_stock_counts_company_date ON stock_counts(company_id, audit_date);
