import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { RoleName } from '@quarrybooks/shared';

describe('QuarryBooks Application A — Staging E2E Verification & Security Suite', () => {
  let app: INestApplication;
  let adminToken: string;
  let storeKeeperToken: string;
  let companyId: string;
  let material20mmId: string;
  let customerId: string;
  let supplierId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true
      })
    );
    app.useGlobalFilters(new AllExceptionsFilter());

    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // -------------------------------------------------------------
  // 1. HEALTH CHECK & RUNTIME CONNECTIVITY
  // -------------------------------------------------------------
  describe('1. Runtime Connectivity & Health', () => {
    it('GET /api/health should return 200 OK with service metadata', async () => {
      const res = await request(app.getHttpServer()).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toBe('QuarryBooks Application A API');
      expect(res.body.version).toBe('1.0.0');
    });
  });

  // -------------------------------------------------------------
  // 2. OWASP ASVS LEVEL 2 AUTHENTICATION & SESSION MANAGEMENT
  // -------------------------------------------------------------
  describe('2. Authentication & Session Controls (OWASP ASVS L2)', () => {
    it('POST /api/auth/login should reject invalid credentials with 401 Unauthorized', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ username: 'admin', password: 'WrongPassword999!' });

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Invalid username or password/i);
    });

    it('POST /api/auth/login should authenticate valid Super Admin credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ username: 'admin', password: 'Quarry@Admin2026!' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe('admin');
      expect(res.body.user.roles).toContain(RoleName.SUPER_ADMIN);

      adminToken = res.body.token;
    });

    it('POST /api/auth/login should authenticate Billing Operator user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ username: 'billing', password: 'Billing@2026' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe('billing');
      expect(res.body.user.roles).toContain(RoleName.BILLING_OPERATOR);

      storeKeeperToken = res.body.token;
    });

    it('GET /api/auth/me should return current user profile from valid JWT', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.username).toBe('admin');
    });

    it('GET /api/auth/me should reject expired or invalid tokens with 401', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.payload');

      expect(res.status).toBe(401);
    });
  });

  // -------------------------------------------------------------
  // 3. OWASP AUTHORIZATION & ROLE-BASED ACCESS CONTROL (RBAC)
  // -------------------------------------------------------------
  describe('3. Authorization & RBAC Checks', () => {
    it('Protected endpoints should deny unauthenticated requests with 401', async () => {
      const res = await request(app.getHttpServer()).get('/api/company');
      expect(res.status).toBe(401);
    });

    it('Billing Operator role should be FORBIDDEN (403) from accessing Profit & Loss report', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/reports/pnl?companyId=50000000-0000-0000-0000-000000000001')
        .set('Authorization', `Bearer ${storeKeeperToken}`);

      expect(res.status).toBe(403);
    });
  });

  // -------------------------------------------------------------
  // 4. MASTERS & CONFIGURATION ENGINE
  // -------------------------------------------------------------
  describe('4. Masters & Configuration Engine', () => {
    it('GET /api/company should return client company details', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/company')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBeDefined();
      expect(res.body.name).toBe('Jetty Satyanarayana & Others');
      expect(res.body.gstin).toBe('37AAAAJ1234A1Z5');

      companyId = res.body.id;
    });

    it('GET /api/company/:id/financial-years should return active locked/unlocked FY', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/company/${companyId}/financial-years`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body[0].isLocked).toBe(false);
    });

    it('GET /api/masters/materials should return materials with HSN and UOM', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/masters/materials')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(5);

      const mat20mm = res.body.find((m: { name: string }) => m.name.includes('20mm'));
      expect(mat20mm).toBeDefined();
      expect(mat20mm.hsnCode).toBe('25171010');
      material20mmId = mat20mm.id;
    });

    it('POST /api/masters/materials/convert should perform brass to CFT to MT conversion', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/masters/materials/convert')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          materialId: material20mmId,
          quantity: '10.0',
          fromUom: 'Brass',
          toUom: 'CFT'
        });

      expect(res.status).toBe(201);
      expect(parseFloat(res.body.convertedQuantity)).toBe(1000.0);
    });

    it('GET /api/masters/parties should return customer and supplier accounts', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/masters/parties')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const cust = res.body.find((p: { partyType: string }) => p.partyType === 'CUSTOMER');
      const supp = res.body.find((p: { partyType: string }) => p.partyType === 'SUPPLIER');

      expect(cust).toBeDefined();
      expect(supp).toBeDefined();
      customerId = cust.id;
      supplierId = supp.id;
    });
  });

  // -------------------------------------------------------------
  // 5. INWARD WEIGHBRIDGE & CRUSHING PRODUCTION ENGINE
  // -------------------------------------------------------------
  describe('5. Quarry Inward Weighbridge & Crushing Engine', () => {
    it('POST /api/inventory/inwards should record raw stone weighbridge slip (Gross - Tare = Net)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/inventory/inwards')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          companyId,
          inwardDate: '2026-05-18',
          vehicleNumber: 'AP39TY9988',
          supplierPartyId: supplierId,
          supplierName: 'Deccan Boulder Quarry Works',
          materialId: '80000000-0000-0000-0000-000000000001', // Raw Boulders
          materialName: 'Raw Stone Boulders',
          royaltyPermitNumber: 'RP-2026-9921',
          grossWeightMt: 142.0,
          tareWeightMt: 12.0
        });

      expect(res.status).toBe(201);
      expect(res.body.netWeightMt).toBe(130.0);
      expect(res.body.slipNumber).toMatch(/^INW\/26-27\/\d{4}$/);
    });

    it('POST /api/inventory/production should record crushing run with yield calculation', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/inventory/production')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          companyId,
          runDate: '2026-05-19',
          shift: 'Day',
          machineHours: 8.0,
          rawMaterialId: '80000000-0000-0000-0000-000000000001',
          rawMaterialConsumedMt: 100.0,
          outputs: [
            { materialId: material20mmId, materialName: '20mm Graded Aggregate', quantityProducedMt: 50.0 },
            { materialId: '80000000-0000-0000-0000-000000000003', materialName: '40mm Graded Aggregate', quantityProducedMt: 25.0 },
            { materialId: '80000000-0000-0000-0000-000000000004', materialName: 'Manufactured Sand (M-Sand)', quantityProducedMt: 20.0 }
          ]
        });

      expect(res.status).toBe(201);
      expect(res.body.totalFinishedGoodsMt).toBe(95.0);
      expect(res.body.processLossMt).toBe(5.0);
      expect(res.body.yieldPercentage).toBe(95.0);
      expect(res.body.abnormalYieldFlag).toBe(false);
    });

    it('POST /api/inventory/stock-counts and approve should follow 2-stage verification workflow', async () => {
      // 1. Audit count creates in PENDING_APPROVAL
      const countRes = await request(app.getHttpServer())
        .post('/api/inventory/stock-counts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          companyId,
          auditDate: '2026-05-19',
          materialId: material20mmId,
          materialName: '20mm Graded Aggregate',
          physicalStockMt: 285.0,
          notes: 'Laser survey audit'
        });

      expect(countRes.status).toBe(201);
      expect(countRes.body.status).toBe('PENDING_APPROVAL');

      // 2. Super Admin approves count adjustment
      const approveRes = await request(app.getHttpServer())
        .post(`/api/inventory/stock-counts/${countRes.body.id}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ approved: true });

      expect(approveRes.status).toBe(201);
      expect(approveRes.body.status).toBe('APPROVED');
    });
  });

  // -------------------------------------------------------------
  // 6. SALES BILLING, DISPATCH CHALLANS & DEBTOR RECEIVABLES
  // -------------------------------------------------------------
  describe('6. Sales Billing & Idempotent Dispatch Engine', () => {
    it('POST /api/sales/challans should issue delivery challan and be strictly idempotent', async () => {
      const idempKey = `idemp-test-e2e-${Date.now()}`;
      const payload = {
        companyId,
        dispatchDate: '2026-05-20',
        customerPartyId: customerId,
        customerName: 'Sri Venkateswara Constructions',
        vehicleNumber: 'AP39TY1122',
        destinationSite: 'NH-16 Flyover Package 2',
        materialId: material20mmId,
        materialName: '20mm Graded Aggregate',
        grossWeightMt: 38.5,
        tareWeightMt: 11.5,
        idempotencyKey: idempKey
      };

      // First submission
      const res1 = await request(app.getHttpServer())
        .post('/api/sales/challans')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res1.status).toBe(201);
      expect(res1.body.netWeightMt).toBe(27.0);

      // Duplicate submission with same idempotency key
      const res2 = await request(app.getHttpServer())
        .post('/api/sales/challans')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res2.status).toBe(201);
      expect(res2.body.id).toBe(res1.body.id);
    });

    it('POST /api/sales/invoices should generate GST invoice with proper CGST and SGST', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/sales/invoices')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          companyId,
          invoiceDate: '2026-05-20',
          customerPartyId: customerId,
          customerName: 'Sri Venkateswara Constructions',
          vehicleNumber: 'AP39TY1122',
          destinationSite: 'NH-16 Flyover Package 2',
          isInterstate: false,
          lines: [
            {
              materialId: material20mmId,
              materialName: '20mm Graded Aggregate',
              hsnCode: '25171010',
              quantity: 27.0,
              unitRate: 480.0,
              gstRatePercent: 5.0
            }
          ]
        });

      expect(res.status).toBe(201);
      expect(res.body.subtotalTaxable).toBe(12960.0);
      expect(res.body.cgstAmount).toBe(324.0);
      expect(res.body.sgstAmount).toBe(324.0);
      expect(res.body.grandTotal).toBe(13608.0);
    });

    it('GET /api/sales/ageing should return 0-30, 31-60, 61-90, 90+ days debtor ageing', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/sales/ageing?companyId=${companyId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      const debtor = res.body[0];
      expect(debtor.totalOutstanding).toBeGreaterThan(0);
      expect(debtor.bucket0To30).toBeDefined();
    });
  });

  // -------------------------------------------------------------
  // 7. PURCHASES, PAYABLES & STATUTORY REPORTS
  // -------------------------------------------------------------
  describe('7. Purchases, Payables & Statutory GST Registers', () => {
    it('POST /api/purchases/bills should record purchase bill and post to ledger', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/purchases/bills')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          companyId,
          supplierInvoiceNumber: 'INV-IOCL-E2E-1',
          supplierInvoiceDate: '2026-05-15',
          billDate: '2026-05-15',
          supplierPartyId: supplierId,
          supplierName: 'Indian Oil Corporation Ltd (IOCL)',
          isInterstate: false,
          creditDays: 15,
          lines: [
            {
              materialId: '80000000-0000-0000-0000-000000000005', // Diesel
              materialName: 'Diesel HSD Bulk Tanker',
              hsnCode: '27101930',
              quantity: 1000.0,
              uom: 'Litre',
              unitRate: 85.0,
              gstRatePercent: 0.0
            }
          ]
        });

      expect(res.status).toBe(201);
      expect(res.body.subtotalTaxable).toBe(85000.0);
      expect(res.body.grandTotal).toBe(85000.0);
    });

    it('GET /api/purchases/reports/gstr3b should calculate net tax payable in cash', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/purchases/reports/gstr3b?companyId=${companyId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.outwardTaxableSupplies).toBeDefined();
      expect(res.body.eligibleItcInwardSupplies).toBeDefined();
      expect(res.body.netTaxPayableInCash).toBeDefined();
      expect(res.body.netTaxPayableInCash.totalNetPayable).toBeGreaterThanOrEqual(0);
    });
  });

  // -------------------------------------------------------------
  // 8. FINANCIAL STATEMENTS & BALANCE INVARIANT VERIFICATION
  // -------------------------------------------------------------
  describe('8. Financial Statements & Balance Invariants', () => {
    it('GET /api/reports/pnl should return accurate Profit & Loss statement', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/reports/pnl?companyId=${companyId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.salesRevenue).toBeGreaterThan(0);
      expect(res.body.totalDirectCosts).toBeGreaterThanOrEqual(0);
      expect(res.body.grossProfit).toBe(
        parseFloat((res.body.totalIncome - res.body.totalDirectCosts).toFixed(2))
      );
      expect(res.body.netProfitBeforeTax).toBe(
        parseFloat((res.body.grossProfit - res.body.totalIndirectExpenses).toFixed(2))
      );
    });

    it('GET /api/reports/balancesheet should verify mathematical balance invariant (Assets === Liabilities)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/reports/balancesheet?companyId=${companyId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.totalAssets).toBeGreaterThan(0);
      expect(res.body.totalLiabilities).toBeGreaterThan(0);
      expect(Math.abs(res.body.difference)).toBeLessThan(1.0);
      expect(res.body.isBalanced).toBe(true);
    });

    it('GET /api/reports/stock-valuation should return itemized stock valuation', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/reports/stock-valuation?companyId=${companyId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body.totalInventoryValue).toBeGreaterThan(0);
    });

    it('GET /api/reports/export should export clean CSV statement', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/reports/export?reportType=pnl&companyId=${companyId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('PROFIT AND LOSS STATEMENT');
    });
  });

  // -------------------------------------------------------------
  // 9. OWASP INPUT VALIDATION & MASS-ASSIGNMENT PROTECTION
  // -------------------------------------------------------------
  describe('9. OWASP Injection & Input Validation Protection', () => {
    it('Should reject requests with unexpected / forbidden fields (Mass Assignment)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'Quarry@Admin2026!',
          injectedAdminRole: 'SUPER_ADMIN',
          isAdmin: true
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('should not exist')
        ])
      );
    });

    it('Should safely reject SQL injection payloads in parameters without leaking database details', async () => {
      const sqlInjection = "' OR '1'='1; DROP TABLE companies; --";
      const res = await request(app.getHttpServer())
        .get(`/api/reports/pnl?companyId=${encodeURIComponent(sqlInjection)}`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Returns 400 Bad Request or handled error, never an unhandled internal error or database crash
      expect([400, 404]).toContain(res.status);
      expect(res.body.stack).toBeUndefined();
    });
  });
});
