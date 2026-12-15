import React, { useState, useEffect } from 'react';
import { Eye } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CompanyProvider, useCompany } from './context/CompanyContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Sidebar } from './components/common/Sidebar';
import { Header } from './components/common/Header';
import { LoginView } from './components/common/LoginView';
import { OverdueModal } from './components/common/OverdueModal';

import { ToastProvider } from './components/ui';

// Modular Workspace Views
import { DashboardView } from './modules/dashboard/DashboardView';
import { MastersView } from './modules/masters/MastersView';
import { PurchasesView } from './modules/purchases/PurchasesView';
import { ProductionView } from './modules/production/ProductionView';
import { SalesView } from './modules/sales/SalesView';
import { InventoryView } from './modules/inventory/InventoryView';
import { AccountingView } from './modules/accounting/AccountingView';
import { OutstandingView } from './modules/outstanding/OutstandingView';
import { ReportsView } from './modules/reports/ReportsView';
import { AdminView } from './modules/admin/AdminView';
import { VehicleView } from './modules/vehicles/VehicleView';

const MODULE_NAMES: Record<string, string> = {
  dashboard: 'Operational & Financial Dashboard',
  vehicles: 'Vehicle & Gate Operations',
  masters: 'Master Registers & UOM Catalog',
  purchases: 'Purchases & Weighbridge Inward',
  production: 'Crushing Plant Production & Yield',
  sales: 'Sales Invoicing & Outward Dispatch',
  inventory: 'Stockpile Balances & Yard Inventory',
  accounts: 'Bank & Double-Entry Vouchers',
  outstanding: 'Receivables & Payables Ageing',
  reports: 'GST Statutory Registers & Financial Statements',
  admin: 'System Administration & Security Controls'
};

const TAB_PERMISSIONS: Record<string, string> = {
  dashboard: 'dashboard:view',
  vehicles: 'vehicles:view',
  masters: 'masters:view',
  purchases: 'purchases:view',
  production: 'production:view',
  sales: 'sales:view',
  inventory: 'inventory:view',
  accounts: 'accounts:view',
  outstanding: 'outstanding:view',
  reports: 'reports:view',
  admin: 'admin:view'
};

const MainShell: React.FC = () => {
  const { user, logout, hasPermission, isReadOnly } = useAuth();
  const { company, activeFY } = useCompany();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showOverdueModal, setShowOverdueModal] = useState(false);

  useEffect(() => {
    if (!user) return;
    const reqPerm = TAB_PERMISSIONS[activeTab];
    if (reqPerm && !hasPermission(reqPerm)) {
      const firstAllowed = Object.keys(TAB_PERMISSIONS).find((tab) =>
        hasPermission(TAB_PERMISSIONS[tab])
      );
      setActiveTab(firstAllowed || 'dashboard');
    }
  }, [user, activeTab, hasPermission]);

  // If unauthenticated, show secure enterprise login
  if (!user) {
    return <LoginView />;
  }

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onNavigateTab={setActiveTab} />;
      case 'vehicles':
        return <VehicleView />;
      case 'masters':
        return <MastersView />;
      case 'purchases':
        return <PurchasesView />;
      case 'production':
        return <ProductionView />;
      case 'sales':
        return <SalesView />;
      case 'inventory':
        return <InventoryView />;
      case 'accounts':
        return <AccountingView />;
      case 'outstanding':
        return <OutstandingView />;
      case 'reports':
        return <ReportsView />;
      case 'admin':
        return <AdminView />;
      default:
        return <DashboardView onNavigateTab={setActiveTab} />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-erp-bg text-erp-text font-sans antialiased">
      {/* Collapsible Enterprise Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        onLogout={logout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <Header
          companyName={company?.name || 'Jetty Satyanarayana & Others'}
          financialYearCode={activeFY?.code || '2026-27'}
          isPeriodLocked={activeFY?.isLocked || false}
          activeModuleName={MODULE_NAMES[activeTab] || 'QuarryBooks'}
          overdueCount={1}
          onOpenOverdueModal={() => setShowOverdueModal(true)}
          onNavigateToAdmin={() => setActiveTab('admin')}
        />

        {/* Dynamic Module Body */}
        <main className="flex-1 overflow-y-auto p-5 sm:p-6 bg-erp-bg">
          <div className="max-w-7xl mx-auto">
            {isReadOnly && (
              <div className="mb-4 px-3.5 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center gap-2">
                <Eye className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  <strong>View-Only Mode ({user.roles?.[0] || 'Auditor'}):</strong> You can inspect all ledgers, registers, and reports. Create, edit, delete, and approval actions are restricted.
                </span>
              </div>
            )}
            <ErrorBoundary key={activeTab} fallbackTitle={`${MODULE_NAMES[activeTab] || 'Workspace'} View Error`}>
              {renderActiveModule()}
            </ErrorBoundary>
          </div>
        </main>
      </div>

      {/* Overdue Alert Modal */}
      <OverdueModal
        isOpen={showOverdueModal}
        onClose={() => setShowOverdueModal(false)}
        onNavigateToOutstanding={() => setActiveTab('outstanding')}
        overdueAmount={642000}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CompanyProvider>
          <ToastProvider>
            <MainShell />
          </ToastProvider>
        </CompanyProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
