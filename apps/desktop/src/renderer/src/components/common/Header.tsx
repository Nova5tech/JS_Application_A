import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Unlock,
  Bell,
  ChevronDown,
  Check,
  ShieldAlert,
  Settings,
  LogOut
} from 'lucide-react';
import { RoleName } from '@quarrybooks/shared';
import { useAuth } from '../../context/AuthContext';
import { useCompany } from '../../context/CompanyContext';
import { useToast } from '../ui';

export interface HeaderProps {
  companyName?: string;
  financialYearCode?: string;
  isPeriodLocked?: boolean;
  activeModuleName?: string;
  overdueCount?: number;
  onOpenOverdueModal?: () => void;
  onNavigateToAdmin?: () => void;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const formatClientBrandName = (rawName?: string): string => {
  if (!rawName) return 'Jetty Satyanarayana';
  const cleaned = rawName.replace(/\s*(&|and)\s*Others\b/gi, '').trim();
  return cleaned || 'Jetty Satyanarayana';
};

export const Header: React.FC<HeaderProps> = ({
  companyName,
  financialYearCode = '2026-27',
  isPeriodLocked = false,
  overdueCount = 0,
  onOpenOverdueModal,
  onNavigateToAdmin
}) => {
  const { user, logout, hasRole, hasPermission } = useAuth();
  const { financialYears, activeFY, selectFinancialYear, togglePeriodLock } = useCompany();
  const { showSuccess, showError } = useToast();

  const [openMenu, setOpenMenu] = useState<'fy' | 'profile' | null>(null);
  const [confirmLockAction, setConfirmLockAction] = useState<boolean>(false);
  const [isUpdatingLock, setIsUpdatingLock] = useState<boolean>(false);

  const headerControlsRef = useRef<HTMLDivElement>(null);

  const canSwitchFinancialYear =
    hasRole(RoleName.SUPER_ADMIN) || hasPermission('company:view');
  const canLockPeriod = hasRole(RoleName.SUPER_ADMIN);
  const canViewAdmin = hasRole(RoleName.SUPER_ADMIN) || hasPermission('admin:view');
  const primaryRole = user?.roles?.[0] || 'User';
  const displayBrandName = formatClientBrandName(companyName);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        headerControlsRef.current &&
        !headerControlsRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
        setConfirmLockAction(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setConfirmLockAction(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const displayFYCode = activeFY?.code || financialYearCode;
  const displayPeriodLocked = activeFY ? activeFY.isLocked : isPeriodLocked;

  const handleSelectFY = (fyId: string) => {
    if (!canSwitchFinancialYear) {
      showError(
        'Your role does not have permission to switch financial years.',
        'Access Restricted'
      );
      return;
    }
    const target = financialYears.find((f) => f.id === fyId);
    if (!target) return;
    selectFinancialYear(fyId);
    setConfirmLockAction(false);
    setOpenMenu(null);
    showSuccess(`Switched active financial year to FY ${target.code}.`, 'Financial Year Updated');
  };

  const handleConfirmPeriodLock = async () => {
    if (!activeFY) return;
    if (!canLockPeriod) {
      showError(
        'Only Super Admin can lock or unlock financial periods.',
        'Access Restricted'
      );
      return;
    }
    setIsUpdatingLock(true);
    const nextLocked = !activeFY.isLocked;
    try {
      await togglePeriodLock(activeFY.id, nextLocked);
      setConfirmLockAction(false);
      showSuccess(
        `FY ${activeFY.code} has been ${nextLocked ? 'locked' : 'unlocked'}.`,
        'Period Status Updated'
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to update financial period lock status.';
      showError(msg, 'Period Lock Error');
    } finally {
      setIsUpdatingLock(false);
    }
  };

  return (
    <header className="h-[60px] bg-white border-b border-[#DDE3E8] px-5 sm:px-6 flex items-center justify-between select-none shrink-0 z-30 relative">
      {/* Left: Client Display Name */}
      <div className="min-w-0 flex items-center">
        <span className="font-display text-[17px] font-semibold text-[#101828] tracking-tight truncate">
          {displayBrandName}
        </span>
      </div>

      {/* Right: Financial Year, Notifications, User Profile */}
      <div ref={headerControlsRef} className="flex items-center gap-3 relative shrink-0">
        {/* Financial Year Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setConfirmLockAction(false);
              setOpenMenu(openMenu === 'fy' ? null : 'fy');
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-[8px] text-[14px] font-medium border transition ${
              displayPeriodLocked
                ? 'bg-red-50 text-[#DC2626] border-red-200 hover:bg-red-100'
                : 'bg-white text-[#101828] border-[#DDE3E8] hover:bg-[#F5F7F8]'
            }`}
            title={
              displayPeriodLocked
                ? 'Financial Period Locked'
                : 'Select Financial Year'
            }
          >
            {displayPeriodLocked && <Lock className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />}
            <span>FY {displayFYCode}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#667085]" />
          </button>

          {openMenu === 'fy' && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-[#DDE3E8] p-3.5 z-50">
              <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#E5E7EB]">
                <div>
                  <p className="text-[13px] font-semibold text-[#101828]">
                    Financial Year &amp; Period Lock
                  </p>
                  <p className="text-[12px] text-[#526071]">
                    Active accounting period
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#F5F7F8] text-[#526071] text-[11px] font-semibold">
                  {primaryRole}
                </span>
              </div>

              <div className="mb-3">
                {canSwitchFinancialYear ? (
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {financialYears.map((fy) => {
                      const isSelected = activeFY?.id === fy.id;
                      return (
                        <button
                          key={fy.id}
                          type="button"
                          onClick={() => handleSelectFY(fy.id)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] border transition ${
                            isSelected
                              ? 'bg-[#DCF5E5] border-[#087A40]/30 text-[#064E2B] font-semibold'
                              : 'bg-white border-[#DDE3E8] text-[#101828] hover:bg-[#F5F7F8]'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {fy.isLocked ? (
                              <Lock className="w-3.5 h-3.5 text-[#DC2626]" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5 text-[#16A34A]" />
                            )}
                            <span>FY {fy.code}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[11px] ${
                                fy.isLocked ? 'text-[#DC2626]' : 'text-[#16A34A]'
                              }`}
                            >
                              {fy.isLocked ? 'Locked' : 'Open'}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#087A40]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-[#F5F7F8] border border-[#DDE3E8] text-[#526071] flex items-start gap-2 text-[12px]">
                    <ShieldAlert className="w-4 h-4 text-[#667085] shrink-0 mt-0.5" />
                    <span>Only authorized roles can switch financial years.</span>
                  </div>
                )}
              </div>

              {activeFY && canLockPeriod && (
                <div className="pt-2.5 border-t border-[#E5E7EB]">
                  {!confirmLockAction ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] text-[#526071]">
                        {activeFY.isLocked ? 'Period is locked' : 'Transactions open'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmLockAction(true)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition ${
                          activeFY.isLocked
                            ? 'bg-[#D97706] text-white hover:bg-amber-700'
                            : 'bg-[#DC2626] text-white hover:bg-red-700'
                        }`}
                      >
                        {activeFY.isLocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Unlock Period</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Lock Period</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 space-y-2">
                      <p className="text-[12px] font-semibold text-red-900">
                        {activeFY.isLocked
                          ? `Unlock FY ${activeFY.code} for edits?`
                          : `Lock FY ${activeFY.code} against backdated edits?`}
                      </p>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmLockAction(false)}
                          disabled={isUpdatingLock}
                          className="px-2.5 py-1 rounded-md text-[12px] font-medium bg-white border border-[#DDE3E8] text-[#101828]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmPeriodLock}
                          disabled={isUpdatingLock}
                          className="px-2.5 py-1 rounded-md text-[12px] font-semibold bg-[#DC2626] text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {isUpdatingLock ? 'Updating...' : 'Confirm'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notification Bell */}
        <div className="pl-2 border-l border-[#E5E7EB]">
          <button
            type="button"
            onClick={onOpenOverdueModal}
            className="relative p-2 rounded-[8px] text-[#526071] hover:text-[#101828] hover:bg-[#F5F7F8] transition"
            title="Notifications & overdue alerts"
            aria-label="Notifications"
          >
            <Bell className="w-[18px] h-[18px]" />
            {overdueCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-[#DC2626] text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                {overdueCount}
              </span>
            )}
          </button>
        </div>

        {/* User Avatar + Role Dropdown */}
        <div className="relative pl-2 border-l border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
            className="flex items-center gap-2.5 px-2 py-1 rounded-[8px] hover:bg-[#F5F7F8] transition"
          >
            <div className="w-8 h-8 rounded-full bg-[#087A40] text-white flex items-center justify-center text-[12px] font-bold shrink-0">
              {getInitials(primaryRole)}
            </div>
            <span className="hidden sm:inline text-[14.5px] font-medium text-[#101828]">
              {primaryRole}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#667085]" />
          </button>

          {openMenu === 'profile' && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-[#DDE3E8] py-2 z-50">
              <div className="px-3.5 py-2 border-b border-[#E5E7EB]">
                <p className="text-[13px] font-semibold text-[#101828] truncate">
                  {user?.fullName || primaryRole}
                </p>
                <p className="text-[12px] text-[#526071] truncate">
                  {primaryRole} • @{user?.username}
                </p>
              </div>
              {canViewAdmin && onNavigateToAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigateToAdmin();
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#101828] hover:bg-[#F5F7F8] flex items-center gap-2"
                >
                  <Settings className="w-4 h-4 text-[#667085]" />
                  <span>Settings</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  logout();
                }}
                className="w-full px-3.5 py-2 text-left text-[13.5px] text-[#DC2626] hover:bg-red-50 flex items-center gap-2 font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
