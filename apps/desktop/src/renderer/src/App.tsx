import React, { useState, useEffect, useRef } from 'react';
import { Eye, ArrowLeft } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CompanyProvider, useCompany } from './context/CompanyContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Sidebar } from './components/common/Sidebar';
import { Header } from './components/common/Header';
import { LoginView } from './components/common/LoginView';
import { OverdueModal } from './components/common/OverdueModal';

import { Breadcrumb, ToastProvider } from './components/ui';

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
import { WeighbridgeView } from './modules/weighbridge/WeighbridgeView';
import { VehicleView } from './modules/vehicles/VehicleView';

const MODULE_NAMES: Record<string, string> = {
  dashboard: 'Business overview',
  sales: 'Sales',
  purchases: 'Purchases',
  expenses: 'Expenses',
  accounts: 'Banking',
  'accounts:receipt': 'Money Received',
  'accounts:payment': 'Money Paid',
  outstanding: 'Outstanding',
  attention: 'Needs Attention',
  accounting: 'Accounting',
  tax: 'Tax Management',
  inventory: 'Inventory',
  production: 'Production',
  weighbridge: 'Weighbridge',
  vehicles: 'Dispatch & Weighbridge',
  reports: 'Reports',
  masters: 'Masters',
  admin: 'Settings'
};

const TAB_PERMISSIONS: Record<string, string> = {
  dashboard: 'dashboard:view',
  sales: 'sales:view',
  purchases: 'purchases:view',
  expenses: 'accounts:view',
  accounts: 'accounts:view',
  'accounts:receipt': 'accounts:view',
  'accounts:payment': 'accounts:view',
  outstanding: 'outstanding:view',
  attention: 'outstanding:view',
  accounting: 'accounts:view',
  tax: 'reports:view',
  inventory: 'inventory:view',
  production: 'production:view',
  weighbridge: 'vehicles:view',
  vehicles: 'vehicles:view',
  reports: 'reports:view',
  masters: 'masters:view',
  admin: 'admin:view'
};

const MainShell: React.FC = () => {
  const { user, logout, hasPermission, isReadOnly } = useAuth();
  const { company, activeFY } = useCompany();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showOverdueModal, setShowOverdueModal] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (activeTab === 'weighbridge' && window.matchMedia('(max-width: 760px)').matches) {
      setIsSidebarCollapsed(true);
    }
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activeTab]);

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

  // If unauthenticated, show QuarryBooks quarry login
  if (!user) {
    return <LoginView />;
  }

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onNavigateTab={setActiveTab} />;
      case 'weighbridge':
        return <WeighbridgeView />;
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
        return <AccountingView initialTab="brs" />;
      case 'accounts:receipt':
        return <AccountingView initialTab="receipt" />;
      case 'accounts:payment':
      case 'expenses':
        return <AccountingView initialTab="payment" />;
      case 'accounting':
        return <AccountingView initialTab="journal" />;
      case 'outstanding':
      case 'attention':
        return <OutstandingView />;
      case 'tax':
        return <ReportsView initialTab="gstr1" workspaceMode="tax" />;
      case 'reports':
        return <ReportsView />;
      case 'admin':
        return <AdminView />;
      default:
        return <DashboardView onNavigateTab={setActiveTab} />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F5F7F8] text-[#101828] font-sans antialiased">
      {/* Compact Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        onLogout={logout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {/* Top Header */}
        <Header
          companyName={company?.name || 'Jetty Satyanarayana'}
          financialYearCode={activeFY?.code || '2026-27'}
          isPeriodLocked={activeFY?.isLocked || false}
          activeModuleName={MODULE_NAMES[activeTab] || 'QuarryBooks'}
          overdueCount={1}
          onOpenOverdueModal={() => setShowOverdueModal(true)}
          onNavigateToAdmin={() => setActiveTab('admin')}
        />

        {/* Dynamic Module Body */}
        <main ref={mainRef} className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-[#F5F7F8]">
          <div className="max-w-7xl mx-auto">
            {activeTab !== 'dashboard' && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <Breadcrumb
                  items={[
                    { label: 'Overview', onClick: () => setActiveTab('dashboard') },
                    { label: MODULE_NAMES[activeTab] || 'Workspace' }
                  ]}
                />
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#087A40] hover:text-[#066536] transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Overview</span>
                </button>
              </div>
            )}

            {isReadOnly && (
              <div className="mb-4 px-3.5 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-[13px] flex items-center gap-2">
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
