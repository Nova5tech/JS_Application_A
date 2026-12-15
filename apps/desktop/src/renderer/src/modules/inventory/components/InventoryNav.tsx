import React, { useState } from 'react';
import {
  Boxes,
  Layers,
  FileText,
  ShoppingCart,
  ArrowDownLeft,
  RotateCcw,
  ArrowUpRight,
  ArrowLeftRight,
  Truck,
  Warehouse,
  Fuel,
  Wrench,
  Activity,
  ClipboardCheck,
  FileCheck,
  TrendingUp,
  FileSpreadsheet,
  AlertTriangle,
  Sliders,
  ChevronDown,
  ChevronRight,
  Search,
  PackageCheck
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  badge?: number | string;
  badgeVariant?: 'gold' | 'emerald' | 'amber' | 'red' | 'gray';
}

export interface NavGroup {
  id: string;
  title: string;
  icon: React.ElementType;
  items: NavItem[];
}

export const INVENTORY_NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    title: 'Overview',
    icon: Boxes,
    items: [
      { id: 'overview-dashboard', label: 'Inventory Dashboard', icon: Boxes },
      { id: 'stock-balances', label: 'Stock Balances', icon: Layers },
      { id: 'reorder-alerts', label: 'Low Stock Alerts', icon: AlertTriangle, badgeVariant: 'amber' }
    ]
  },
  {
    id: 'masters',
    title: 'Materials & Masters',
    icon: Warehouse,
    items: [
      { id: 'item-master', label: 'Item Master', icon: FileSpreadsheet },
      { id: 'categories-uom', label: 'Categories and UOM', icon: Sliders },
      { id: 'stores-stockpiles', label: 'Stores and Stockpiles', icon: Warehouse },
      { id: 'reorder-settings', label: 'Reorder Settings', icon: Sliders }
    ]
  },
  {
    id: 'procurement',
    title: 'Procurement',
    icon: ShoppingCart,
    items: [
      { id: 'material-requisitions', label: 'Material Requisitions', icon: FileText, badgeVariant: 'gold' },
      { id: 'purchase-orders', label: 'Purchase Orders', icon: ShoppingCart },
      { id: 'goods-receipts', label: 'Goods Receipts (GRN)', icon: ArrowDownLeft },
      { id: 'purchase-returns', label: 'Purchase Returns', icon: RotateCcw }
    ]
  },
  {
    id: 'movements',
    title: 'Material Movements',
    icon: ArrowLeftRight,
    items: [
      { id: 'material-issues', label: 'Material Issues (MIN)', icon: ArrowUpRight },
      { id: 'material-dispatch', label: 'Material Dispatch (MDN)', icon: Truck },
      { id: 'stock-transfers', label: 'Stock Transfers', icon: ArrowLeftRight },
      { id: 'material-returns', label: 'Material Returns', icon: PackageCheck }
    ]
  },
  {
    id: 'equipment',
    title: 'Equipment & Fuel',
    icon: Fuel,
    items: [
      { id: 'diesel-fuel', label: 'Diesel and Fuel Tanks', icon: Fuel },
      { id: 'machinery-spares', label: 'Machinery Spares', icon: Wrench },
      { id: 'consumption-logs', label: 'Consumption Logs', icon: Activity }
    ]
  },
  {
    id: 'control',
    title: 'Control & Reports',
    icon: ClipboardCheck,
    items: [
      { id: 'stock-verification', label: 'Stock Verification', icon: ClipboardCheck },
      { id: 'stock-adjustments', label: 'Stock Adjustments', icon: FileCheck },
      { id: 'stock-ledger-valuation', label: 'Stock Ledger & Valuation', icon: TrendingUp },
      { id: 'inventory-reports', label: 'Inventory Reports', icon: FileSpreadsheet }
    ]
  }
];

interface InventoryNavProps {
  activeView: string;
  onSelectView: (viewId: string) => void;
  pendingPrsCount?: number;
  lowStockCount?: number;
  uninspectedGrnCount?: number;
}

export const InventoryNav: React.FC<InventoryNavProps> = ({
  activeView,
  onSelectView,
  pendingPrsCount = 0,
  lowStockCount = 0,
  uninspectedGrnCount = 0
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  // Attach dynamic badges
  const groupsWithDynamicBadges = INVENTORY_NAV_GROUPS.map(group => ({
    ...group,
    items: group.items.map(item => {
      if (item.id === 'reorder-alerts' && lowStockCount > 0) {
        return { ...item, badge: lowStockCount, badgeVariant: 'red' as const };
      }
      if (item.id === 'material-requisitions' && pendingPrsCount > 0) {
        return { ...item, badge: pendingPrsCount, badgeVariant: 'gold' as const };
      }
      if (item.id === 'goods-receipts' && uninspectedGrnCount > 0) {
        return { ...item, badge: uninspectedGrnCount, badgeVariant: 'amber' as const };
      }
      return item;
    })
  }));

  // Filter based on search term
  const filteredGroups = groupsWithDynamicBadges.map(group => {
    if (!searchTerm.trim()) return group;
    const matchingItems = group.items.filter(item =>
      item.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      group.title.toLowerCase().includes(searchTerm.toLowerCase())
    );
    return { ...group, items: matchingItems };
  }).filter(group => group.items.length > 0);

  return (
    <aside className="w-64 shrink-0 bg-white border border-gray-200 rounded-lg shadow-sm flex flex-col overflow-hidden h-full">
      {/* Search Header */}
      <div className="p-3 border-b border-gray-100 bg-gray-50/70">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search 22 inventory views..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gold-500 focus:border-gold-500 placeholder-gray-400 transition"
          />
        </div>
      </div>

      {/* Grouped Accordion List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-3 divide-y divide-gray-100/80">
        {filteredGroups.map(group => {
          const isCollapsed = !searchTerm && collapsedGroups[group.id];
          const hasActiveItem = group.items.some(i => i.id === activeView);

          return (
            <div key={group.id} className="pt-2 first:pt-0">
              {/* Group Title Bar */}
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider rounded hover:bg-gray-50 transition group"
              >
                <div className="flex items-center gap-2">
                  <group.icon className={`w-3.5 h-3.5 ${hasActiveItem ? 'text-gold-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                  <span className={hasActiveItem ? 'text-charcoal-900 font-extrabold' : ''}>{group.title}</span>
                </div>
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                )}
              </button>

              {/* Subview Items */}
              {!isCollapsed && (
                <div className="mt-1 space-y-0.5">
                  {group.items.map(item => {
                    const isActive = activeView === item.id;
                    const Icon = item.icon;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectView(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-all text-left ${
                          isActive
                            ? 'bg-charcoal-900 text-white font-semibold shadow-sm'
                            : 'text-gray-700 hover:bg-amber-50/70 hover:text-charcoal-900'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-gold-400' : 'text-gray-400'}`} />
                          <span className="truncate">{item.label}</span>
                        </div>

                        {item.badge !== undefined && (
                          <span
                            className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                              isActive
                                ? 'bg-gold-500 text-charcoal-950'
                                : item.badgeVariant === 'red'
                                ? 'bg-red-100 text-red-800'
                                : item.badgeVariant === 'gold'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Navigation Footer Status */}
      <div className="p-2.5 border-t border-gray-100 bg-gray-50/80 text-[11px] text-gray-500 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>22 Views Configured</span>
        </span>
        <span className="text-[10px] text-gray-400 font-mono">Alt+1..6</span>
      </div>
    </aside>
  );
};
