import React from 'react';
import {
  Home,
  FileText,
  ShoppingCart,
  Receipt,
  Landmark,
  Layers,
  BookOpen,
  Percent,
  Boxes,
  Factory,
  Scale,
  Truck,
  BarChart3,
  Database,
  Settings,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { UserProfileDto, RoleName } from '@quarrybooks/shared';
import quarryCrusherSidebarAsset from '../../assets/images/quarry-crusher-sidebar.jpg';
import { AppLogo } from './AppLogo';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: string;
  group: 'overview' | 'accounts' | 'operations' | 'management';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Overview', icon: Home, requiredPermission: 'dashboard:view', group: 'overview' },

  { id: 'sales', label: 'Sales', icon: FileText, requiredPermission: 'sales:view', group: 'accounts' },
  { id: 'purchases', label: 'Purchases', icon: ShoppingCart, requiredPermission: 'purchases:view', group: 'accounts' },
  { id: 'expenses', label: 'Expenses', icon: Receipt, requiredPermission: 'accounts:view', group: 'accounts' },
  { id: 'accounts', label: 'Banking', icon: Landmark, requiredPermission: 'accounts:view', group: 'accounts' },
  { id: 'outstanding', label: 'Outstanding', icon: Layers, requiredPermission: 'outstanding:view', group: 'accounts' },
  { id: 'accounting', label: 'Accounting', icon: BookOpen, requiredPermission: 'accounts:view', group: 'accounts' },
  { id: 'tax', label: 'Tax Management', icon: Percent, requiredPermission: 'reports:view', group: 'accounts' },

  { id: 'inventory', label: 'Inventory', icon: Boxes, requiredPermission: 'inventory:view', group: 'operations' },
  { id: 'production', label: 'Production', icon: Factory, requiredPermission: 'production:view', group: 'operations' },
  { id: 'weighbridge', label: 'Weighbridge', icon: Scale, requiredPermission: 'vehicles:view', group: 'operations' },
  { id: 'vehicles', label: 'Dispatch', icon: Truck, requiredPermission: 'vehicles:view', group: 'operations' },

  { id: 'reports', label: 'Reports', icon: BarChart3, requiredPermission: 'reports:view', group: 'management' },
  { id: 'masters', label: 'Masters', icon: Database, requiredPermission: 'masters:view', group: 'management' },
  { id: 'admin', label: 'Settings', icon: Settings, requiredPermission: 'admin:view', group: 'management' }
];

const GROUP_LABELS: Partial<Record<NavItem['group'], string>> = {
  accounts: 'ACCOUNTS',
  operations: 'OPERATIONS',
  management: 'MANAGEMENT'
};

export interface SidebarProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  user: UserProfileDto | null;
  onLogout: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  attentionCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  user,
  isCollapsed,
  onToggleCollapse
}) => {
  const visibleItems = NAV_ITEMS.filter((item) => {
    if (!item.requiredPermission || !user) return true;
    if (user.roles?.includes(RoleName.SUPER_ADMIN) || user.permissions?.includes('*')) {
      return true;
    }
    return user.permissions?.includes(item.requiredPermission) ?? false;
  });

  const groups: NavItem['group'][] = ['overview', 'accounts', 'operations', 'management'];

  const isNavItemActive = (itemId: string): boolean => {
    if (activeTab === itemId) return true;
    if (itemId === 'accounts' && (activeTab === 'accounts:receipt' || activeTab === 'accounts:payment')) {
      return true;
    }
    if (itemId === 'outstanding' && activeTab === 'attention') {
      return true;
    }
    return false;
  };

  return (
    <aside
      data-brand-asset={quarryCrusherSidebarAsset}
      className={`${
        isCollapsed ? 'w-16' : 'w-[228px]'
      } relative h-full bg-white text-[#101828] flex flex-col shrink-0 select-none border-r border-[#DDE3E8] transition-all duration-200 z-20`}
    >
      {/* Top JS Brand Header */}
      <div className="h-[60px] px-4 border-b border-[#DDE3E8] flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <AppLogo size={30} />
          {!isCollapsed && (
            <span className="font-display font-bold text-[21px] tracking-tight text-[#101828] truncate">
              QuarryBooks
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="p-1 rounded-md text-[#667085] hover:text-[#101828] hover:bg-[#F5F7F8] transition shrink-0 focus:outline-none"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="flex-1 min-h-0 overflow-y-auto py-3 px-3 space-y-4">
        {groups.map((groupKey) => {
          const groupItems = visibleItems.filter((item) => item.group === groupKey);
          if (groupItems.length === 0) return null;
          const groupLabel = GROUP_LABELS[groupKey];

          return (
            <div
              key={groupKey}
              className={groupKey === 'management' ? 'pt-3 border-t border-[#E5E7EB]' : ''}
            >
              {!isCollapsed && groupLabel && (
                <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                  {groupLabel}
                </div>
              )}

              <div className="space-y-0.5">
                {groupItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = isNavItemActive(item.id);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      title={isCollapsed ? item.label : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-[8px] text-[15.5px] leading-snug transition ${
                        isActive
                          ? 'bg-[#DCF5E5] text-[#064E2B] font-semibold'
                          : 'text-[#526071] hover:bg-[#F5F7F8] hover:text-[#101828] font-medium'
                      } ${isCollapsed ? 'justify-center px-0' : ''}`}
                    >
                      <Icon
                        className={`w-[19px] h-[19px] shrink-0 ${
                          isActive ? 'text-[#087A40]' : 'text-[#667085]'
                        }`}
                      />
                      {!isCollapsed && (
                        <span className="truncate flex-1 text-left">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
