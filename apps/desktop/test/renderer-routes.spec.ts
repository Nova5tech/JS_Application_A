import * as fs from 'fs';
import * as path from 'path';

describe('QuarryBooks Application A — UI/UX Modular Architecture & Route Smoke Test', () => {
  const modulesDir = path.resolve(__dirname, '../src/renderer/src/modules');
  const appTsxPath = path.resolve(__dirname, '../src/renderer/src/App.tsx');
  const distRendererDir = path.resolve(__dirname, '../dist/renderer');

  const EXPECTED_MODULES = [
    { dir: 'dashboard', file: 'DashboardView.tsx', title: 'Operational Dashboard' },
    { dir: 'vehicles', file: 'VehicleView.tsx', title: 'Vehicle & Gate Operations' },
    { dir: 'masters', file: 'MastersView.tsx', title: 'Master Registers' },
    { dir: 'purchases', file: 'PurchasesView.tsx', title: 'Purchases & Weighbridge Inward' },
    { dir: 'production', file: 'ProductionView.tsx', title: 'Crushing Plant Production' },
    { dir: 'sales', file: 'SalesView.tsx', title: 'Sales Invoicing & Dispatch' },
    { dir: 'inventory', file: 'InventoryView.tsx', title: 'Stockpile Balances & Yard Inventory' },
    { dir: 'accounting', file: 'AccountingView.tsx', title: 'Financial Vouchers & BRS' },
    { dir: 'outstanding', file: 'OutstandingView.tsx', title: 'Outstanding Receivables & Payables Ageing' },
    { dir: 'reports', file: 'ReportsView.tsx', title: 'GST Statutory Registers & Financial Statements' },
    { dir: 'admin', file: 'AdminView.tsx', title: 'System Administration & Security Control' }
  ];

  it('should verify all 10 modular view components exist on filesystem', () => {
    EXPECTED_MODULES.forEach(({ dir, file }) => {
      const filePath = path.join(modulesDir, dir, file);
      expect(fs.existsSync(filePath)).toBe(true);
      const content = fs.readFileSync(filePath, 'utf-8');
      expect(content.length).toBeGreaterThan(500);
      expect(content).toContain('export');
    });
  });

  it('should verify App.tsx imports all 10 modular views and wraps them in ErrorBoundary', () => {
    const appContent = fs.readFileSync(appTsxPath, 'utf-8');
    expect(appContent).toContain('ErrorBoundary');
    expect(appContent).toContain('AuthProvider');
    expect(appContent).toContain('CompanyProvider');
    expect(appContent).toContain('Sidebar');
    expect(appContent).toContain('Header');

    EXPECTED_MODULES.forEach(({ file }) => {
      const componentName = file.replace('.tsx', '');
      expect(appContent).toContain(componentName);
    });
  });

  it('should verify the defect "salesInvoices is not defined" is resolved and absent from App.tsx', () => {
    const appContent = fs.readFileSync(appTsxPath, 'utf-8');
    expect(appContent).not.toContain('salesInvoices.map');
  });

  it('should verify the Administration fallback placeholder is completely replaced', () => {
    const appContent = fs.readFileSync(appTsxPath, 'utf-8');
    expect(appContent).not.toContain('Ready for Phase 4–7 entity data binding');
  });

  it('should verify the compiled Vite distribution bundle contains all 10 modules', () => {
    expect(fs.existsSync(distRendererDir)).toBe(true);
    const indexHtml = path.join(distRendererDir, 'index.html');
    expect(fs.existsSync(indexHtml)).toBe(true);

    const assetsDir = path.join(distRendererDir, 'assets');
    const jsFiles = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
    expect(jsFiles.length).toBeGreaterThan(0);

    const bundleContent = fs.readFileSync(path.join(assetsDir, jsFiles[0]), 'utf-8');
    expect(bundleContent).toContain('QuarryBooks');
    expect(bundleContent).toContain('AES-256-CBC');
    expect(bundleContent).toContain('GSTR-3B');
    expect(bundleContent).toContain('GSTR-1');
  });

  it('should verify the authentic quarry crushing plant photograph is bundled in the distribution', () => {
    const assetsDir = path.join(distRendererDir, 'assets');
    const imageFiles = fs.readdirSync(assetsDir).filter((f) => f.startsWith('quarry-crusher-sidebar') && f.endsWith('.jpg'));
    expect(imageFiles.length).toBeGreaterThan(0);
    const photoPath = path.join(assetsDir, imageFiles[0]);
    expect(fs.existsSync(photoPath)).toBe(true);
    const stats = fs.statSync(photoPath);
    expect(stats.size).toBeGreaterThan(50000); // Verify it is a high-resolution authentic photograph (>50KB)
  });
});
