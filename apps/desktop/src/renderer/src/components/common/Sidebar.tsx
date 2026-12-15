import React, { useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  ShoppingCart,
  Factory,
  Receipt,
  Boxes,
  BookOpen,
  AlertCircle,
  FileText,
  Shield,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LogOut,
  Pickaxe,
  Truck
} from 'lucide-react';
import { UserProfileDto, RoleName } from '@quarrybooks/shared';
import quarryCrusherSidebarAsset from '../../assets/images/quarry-crusher-sidebar.jpg';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: string;
  group: 'overview' | 'operations' | 'finance' | 'system';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard, requiredPermission: 'dashboard:view', group: 'overview' },
  { id: 'outstanding', label: 'Needs Attention', icon: AlertCircle, requiredPermission: 'outstanding:view', group: 'overview' },
  { id: 'vehicles', label: 'Vehicle & Gate Operations', icon: Truck, requiredPermission: 'vehicles:view', group: 'operations' },
  { id: 'purchases', label: 'Purchases & Inward', icon: ShoppingCart, requiredPermission: 'purchases:view', group: 'operations' },
  { id: 'production', label: 'Crushing Production', icon: Factory, requiredPermission: 'production:view', group: 'operations' },
  { id: 'sales', label: 'Sales & Dispatch', icon: Receipt, requiredPermission: 'sales:view', group: 'operations' },
  { id: 'inventory', label: 'Inventory & Stock', icon: Boxes, requiredPermission: 'inventory:view', group: 'operations' },
  { id: 'masters', label: 'Masters', icon: Building2, requiredPermission: 'masters:view', group: 'finance' },
  { id: 'accounts', label: 'Bank & Vouchers', icon: BookOpen, requiredPermission: 'accounts:view', group: 'finance' },
  { id: 'reports', label: 'GST & Reports', icon: FileText, requiredPermission: 'reports:view', group: 'finance' },
  { id: 'admin', label: 'Administration', icon: Shield, requiredPermission: 'admin:view', group: 'system' }
];

const GROUP_LABELS: Record<NavItem['group'], string> = {
  overview: 'Overview',
  operations: 'Operations & Plant',
  finance: 'Accounts & Masters',
  system: 'System'
};

export interface SidebarProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  user: UserProfileDto | null;
  onLogout: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  user,
  onLogout,
  isCollapsed,
  onToggleCollapse
}) => {
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (!item.requiredPermission || !user) return true;
    if (user.roles?.includes(RoleName.SUPER_ADMIN) || user.permissions?.includes('*')) {
      return true;
    }
    return user.permissions?.includes(item.requiredPermission) ?? false;
  });

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const groups: NavItem['group'][] = ['overview', 'operations', 'finance', 'system'];

  return (
    <aside
      data-brand-asset={quarryCrusherSidebarAsset}
      className={`${
        isCollapsed ? 'w-16' : 'w-[232px]'
      } relative h-full bg-white text-erp-text flex flex-col shrink-0 select-none border-r border-erp-border transition-all duration-200 z-20`}
    >
      {/* Top Brand Header */}
      <div className="h-14 px-3.5 border-b border-erp-border flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-[#EAF3FF] border border-[#1765BD]/20 shrink-0 flex items-center justify-center">
            <Pickaxe className="w-4 h-4 text-[#1765BD] stroke-[2.2]" />
          </div>
          {!isCollapsed && (
            <div className="truncate">
              <h1 className="font-bold text-[14px] tracking-tight text-erp-text leading-tight">
                QuarryBooks
              </h1>
              <p className="text-[10px] text-erp-muted font-semibold uppercase tracking-wider">
                Official ERP • App A
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="p-1 rounded-md text-erp-muted hover:text-erp-text hover:bg-erp-bg transition shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="flex-1 min-h-0 overflow-y-auto py-3 px-2.5 space-y-3">
        {groups.map((groupKey, gIdx) => {
          const groupItems = visibleItems.filter((item) => item.group === groupKey);
          if (groupItems.length === 0) return null;
          const isGroupCollapsed = !!collapsedGroups[groupKey];

          return (
            <div
              key={groupKey}
              className={gIdx > 0 ? 'pt-2.5 border-t border-erp-border' : ''}
            >
              {!isCollapsed && groupKey !== 'overview' && (
                <button
                  type="button"
                  onClick={() => toggleGroup(groupKey)}
                  className="w-full px-2.5 pb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-erp-muted hover:text-erp-secondary transition"
                >
                  <span>{GROUP_LABELS[groupKey]}</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${
                      isGroupCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                </button>
              )}

              {(!isGroupCollapsed || isCollapsed) && (
                <div className="space-y-0.5">
                  {groupItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTab(item.id)}
                        title={isCollapsed ? item.label : undefined}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition ${
                          isActive
                            ? 'bg-[#EAF3FF] text-[#1765BD] font-semibold'
                            : 'text-erp-secondary hover:bg-[#F5F6F8] hover:text-erp-text font-medium'
                        } ${isCollapsed ? 'justify-center px-0' : ''}`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#1765BD]' : 'text-erp-muted'
                          }`}
                        />
                        {!isCollapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                        {!isCollapsed && isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#1765BD] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom User & Logout Footer */}
      <div className="p-3 border-t border-erp-border bg-white flex items-center justify-between shrink-0">
        {!isCollapsed ? (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#EAF3FF] border border-[#1765BD]/20 text-[#1765BD] flex items-center justify-center text-xs font-bold shrink-0">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-erp-text truncate leading-tight">
                {user?.fullName || 'Operator'}
              </p>
              <p className="text-[11px] text-erp-secondary truncate">
                {user?.roles[0] || 'User'}
              </p>
            </div>
          </div>
        ) : (
          <div className="w-8 h-8 mx-auto rounded-full bg-[#EAF3FF] text-[#1765BD] flex items-center justify-center text-xs font-bold">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
        )}

        <button
          type="button"
          onClick={onLogout}
          title="Sign Out"
          className={`p-1.5 hover:bg-red-50 text-erp-muted hover:text-[#DC2626] rounded-md transition shrink-0 ${
            isCollapsed ? 'hidden' : ''
          }`}
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
