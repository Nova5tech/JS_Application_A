import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Unlock,
  Bell,
  Calendar,
  ChevronDown,
  Check,
  RotateCcw,
  ShieldAlert,
  Settings,
  Building2
} from 'lucide-react';
import { RoleName } from '@quarrybooks/shared';
import { ConnectionIndicator } from './ConnectionIndicator';
import { useAuth } from '../../context/AuthContext';
import { useCompany } from '../../context/CompanyContext';
import { useToast } from '../ui';

export interface HeaderProps {
  companyName?: string;
  financialYearCode?: string;
  isPeriodLocked?: boolean;
  activeModuleName: string;
  overdueCount?: number;
  onOpenOverdueModal?: () => void;
  onNavigateToAdmin?: () => void;
}

const formatDisplayDate = (isoDate: string): string => {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }
  const [year, month, day] = parts;
  const localDate = new Date(year, month - 1, day);
  return localDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

export const Header: React.FC<HeaderProps> = ({
  companyName = 'Jetty Satyanarayana & Others',
  financialYearCode = '2026-27',
  isPeriodLocked = false,
  activeModuleName,
  overdueCount = 0,
  onOpenOverdueModal,
  onNavigateToAdmin
}) => {
  const { user, hasRole, hasPermission } = useAuth();
  const {
    financialYears,
    activeFY,
    workingDate,
    isCustomWorkingDate,
    setWorkingDate,
    resetWorkingDate,
    selectFinancialYear,
    togglePeriodLock
  } = useCompany();
  const { showSuccess, showError, showWarning } = useToast();

  const [openMenu, setOpenMenu] = useState<'date' | 'fy' | null>(null);
  const [draftDate, setDraftDate] = useState<string>(workingDate);
  const [confirmLockAction, setConfirmLockAction] = useState<boolean>(false);
  const [isUpdatingLock, setIsUpdatingLock] = useState<boolean>(false);

  const headerControlsRef = useRef<HTMLDivElement>(null);

  const canChangeWorkingDate =
    hasRole(RoleName.SUPER_ADMIN) ||
    hasRole(RoleName.ACCOUNTANT) ||
    hasPermission('company:edit') ||
    hasPermission('accounts:edit');

  const canSwitchFinancialYear =
    hasRole(RoleName.SUPER_ADMIN) || hasPermission('company:view');

  const canLockPeriod = hasRole(RoleName.SUPER_ADMIN);
  const canViewAdmin = hasRole(RoleName.SUPER_ADMIN) || hasPermission('admin:view');
  const primaryRole = user?.roles?.[0] || 'Guest';

  useEffect(() => {
    setDraftDate(workingDate);
  }, [workingDate]);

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

  const isDateInLockedFY = (dateStr: string): string | null => {
    const target = new Date(dateStr);
    if (isNaN(target.getTime())) return null;
    for (const fy of financialYears) {
      if (fy.isLocked && dateStr >= fy.startDate && dateStr <= fy.endDate) {
        return fy.code;
      }
    }
    return null;
  };

  const handleApplyWorkingDate = () => {
    if (!canChangeWorkingDate) {
      showError('Only Super Admin or Accountant can change the working date.', 'RBAC Restricted');
      return;
    }
    if (!draftDate || !/^\d{4}-\d{2}-\d{2}$/.test(draftDate)) {
      showError('Please select a valid date.', 'Invalid Date');
      return;
    }
    const lockedFyCode = isDateInLockedFY(draftDate);
    if (lockedFyCode) {
      showWarning(
        `Date ${draftDate} falls in locked FY ${lockedFyCode}. Postings on this date are prohibited.`,
        'Locked Period'
      );
      return;
    }
    setWorkingDate(draftDate);
    setOpenMenu(null);
    showSuccess(`Working date set to ${formatDisplayDate(draftDate)}.`, 'Working Date Updated');
  };

  const handleResetWorkingDate = () => {
    if (!canChangeWorkingDate) {
      showError('Only Super Admin or Accountant can reset the working date.', 'RBAC Restricted');
      return;
    }
    resetWorkingDate();
    setOpenMenu(null);
    showSuccess('Working date reset to today.', 'Working Date Reset');
  };

  const handleSelectFY = (fyId: string) => {
    if (!canSwitchFinancialYear) {
      showError(
        'Your role does not have permission (company:view) to switch financial years.',
        'RBAC Restricted'
      );
      return;
    }
    const target = financialYears.find((f) => f.id === fyId);
    if (!target) return;
    selectFinancialYear(fyId);
    setConfirmLockAction(false);
    showSuccess(`Switched active context to FY ${target.code}.`, 'Financial Year Changed');
  };

  const handleConfirmPeriodLock = async () => {
    if (!activeFY) return;
    if (!canLockPeriod) {
      showError(
        'Only Super Admin can lock or unlock statutory financial periods.',
        'RBAC Restricted'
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
    <header className="h-14 bg-white border-b border-erp-border px-5 sm:px-6 flex items-center justify-between select-none shrink-0 z-30 relative">
      {/* Left: Page Title & Contextual Subtitle */}
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-erp-text tracking-tight leading-tight truncate">
          {activeModuleName}
        </h2>
        <p className="text-xs text-erp-secondary truncate">
          {companyName} • Official Accounting &amp; Inventory
        </p>
      </div>

      {/* Right: Date, FY Control, Notifications, Connectivity & Unit */}
      <div ref={headerControlsRef} className="flex items-center gap-2.5 relative shrink-0">
        {/* Interactive Working Date Control */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setConfirmLockAction(false);
              setOpenMenu(openMenu === 'date' ? null : 'date');
            }}
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
              isCustomWorkingDate
                ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                : 'bg-white text-erp-secondary border-erp-border hover:bg-erp-bg hover:text-erp-text'
            }`}
            title={
              canChangeWorkingDate
                ? 'Click to change working / accounting date'
                : `Active working date (Read-only for ${primaryRole})`
            }
          >
            <Calendar
              className={`w-3.5 h-3.5 shrink-0 ${
                isCustomWorkingDate ? 'text-[#F59E0B]' : 'text-erp-muted'
              }`}
            />
            <span className="font-tabular">{formatDisplayDate(workingDate)}</span>
            {isCustomWorkingDate && (
              <span className="px-1.5 py-0.2 bg-[#F59E0B] text-white rounded text-[10px] font-bold">
                Custom
              </span>
            )}
            <ChevronDown className="w-3 h-3 text-erp-muted" />
          </button>

          {openMenu === 'date' && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-erp-border p-3.5 z-50">
              <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-erp-border">
                <div>
                  <p className="text-xs font-bold text-erp-text">Working Date Control</p>
                  <p className="text-[11px] text-erp-secondary">
                    Active date for day-book &amp; vouchers
                  </p>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-erp-bg text-erp-secondary text-[10px] font-semibold">
                  {primaryRole}
                </span>
              </div>

              {canChangeWorkingDate ? (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="header-working-date"
                      className="block text-[11px] font-semibold text-erp-text mb-1"
                    >
                      Select Working Date
                    </label>
                    <input
                      id="header-working-date"
                      type="date"
                      value={draftDate}
                      min={activeFY?.startDate}
                      max={activeFY?.endDate}
                      onChange={(e) => setDraftDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-erp-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    />
                    {activeFY && (
                      <p className="mt-1 text-[10px] text-erp-muted">
                        FY {activeFY.code} range: {activeFY.startDate} to {activeFY.endDate}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleResetWorkingDate}
                      disabled={!isCustomWorkingDate}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-erp-secondary hover:bg-erp-bg disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Today</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyWorkingDate}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-white hover:bg-primary-hover transition"
                    >
                      Apply Date
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2 text-[11px]">
                  <ShieldAlert className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Read-Only Access</p>
                    <p className="mt-0.5 text-amber-800">
                      Changing the working date requires{' '}
                      <span className="font-semibold">Super Admin</span> or{' '}
                      <span className="font-semibold">Accountant</span> role.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interactive Financial Year & Period Lock Control */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setConfirmLockAction(false);
              setOpenMenu(openMenu === 'fy' ? null : 'fy');
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
              displayPeriodLocked
                ? 'bg-red-50 text-[#DC2626] border-red-200 hover:bg-red-100'
                : 'bg-[#EAF3FF] text-[#1765BD] border-[#1765BD]/20 hover:bg-[#DBEAFE]'
            }`}
            title={
              displayPeriodLocked
                ? 'Financial Period Locked: Click for FY & RBAC controls'
                : 'Financial Period Active: Click for FY & RBAC controls'
            }
          >
            {displayPeriodLocked ? (
              <Lock className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
            ) : (
              <Unlock className="w-3.5 h-3.5 text-[#1765BD] shrink-0" />
            )}
            <span className="font-mono font-bold">FY {displayFYCode}</span>
            <span className="text-[11px] font-medium opacity-85 hidden sm:inline">
              {displayPeriodLocked ? '(Locked)' : '(Open)'}
            </span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {openMenu === 'fy' && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-erp-border p-3.5 z-50">
              <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-erp-border">
                <div>
                  <p className="text-xs font-bold text-erp-text">
                    Financial Year &amp; Period Lock
                  </p>
                  <p className="text-[11px] text-erp-secondary">
                    Statutory fiscal context &amp; RBAC control
                  </p>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-erp-bg text-erp-secondary text-[10px] font-semibold">
                  {primaryRole}
                </span>
              </div>

              <div className="mb-3">
                <p className="text-[11px] font-semibold text-erp-text mb-1.5">
                  Financial Years
                </p>
                {canSwitchFinancialYear ? (
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {financialYears.map((fy) => {
                      const isSelected = activeFY?.id === fy.id;
                      return (
                        <button
                          key={fy.id}
                          type="button"
                          onClick={() => handleSelectFY(fy.id)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition ${
                            isSelected
                              ? 'bg-[#EAF3FF] border-primary/40 text-primary font-semibold'
                              : 'bg-white border-erp-border text-erp-text hover:bg-erp-bg'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {fy.isLocked ? (
                              <Lock className="w-3.5 h-3.5 text-[#DC2626]" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5 text-[#16B981]" />
                            )}
                            <span className="font-mono">FY {fy.code}</span>
                            {fy.isCurrent && (
                              <span className="px-1.5 py-0.2 rounded bg-blue-50 text-primary text-[10px] font-medium">
                                Default
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] ${
                                fy.isLocked ? 'text-[#DC2626]' : 'text-[#16B981]'
                              }`}
                            >
                              {fy.isLocked ? 'Locked' : 'Open'}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-erp-bg border border-erp-border text-erp-secondary flex items-start gap-2 text-[11px]">
                    <ShieldAlert className="w-4 h-4 text-erp-muted shrink-0 mt-0.5" />
                    <span>
                      Switching financial years requires{' '}
                      <span className="font-semibold">company:view</span> permission.
                    </span>
                  </div>
                )}
              </div>

              {activeFY && (
                <div className="pt-2.5 border-t border-erp-border">
                  {canLockPeriod ? (
                    !confirmLockAction ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-erp-secondary">
                          {activeFY.isLocked
                            ? 'Backdated edits are blocked'
                            : 'Transactions allowed'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmLockAction(true)}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                            activeFY.isLocked
                              ? 'bg-[#F59E0B] text-white hover:bg-amber-600'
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
                        <p className="text-[11px] font-semibold text-red-900">
                          {activeFY.isLocked
                            ? `Unlock FY ${activeFY.code} for edits?`
                            : `Lock FY ${activeFY.code} permanently against backdated edits?`}
                        </p>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmLockAction(false)}
                            disabled={isUpdatingLock}
                            className="px-2.5 py-1 rounded-md text-xs font-medium bg-white border border-erp-border text-erp-text hover:bg-erp-bg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirmPeriodLock}
                            disabled={isUpdatingLock}
                            className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#DC2626] text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            {isUpdatingLock
                              ? 'Updating...'
                              : activeFY.isLocked
                              ? 'Confirm Unlock'
                              : 'Confirm Lock'}
                          </button>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2 text-[11px]">
                      <ShieldAlert className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                      <span>
                        Only <span className="font-semibold">Super Admin</span> can lock or unlock
                        statutory financial periods.
                      </span>
                    </div>
                  )}

                  {canViewAdmin && onNavigateToAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onNavigateToAdmin();
                      }}
                      className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-medium text-erp-secondary hover:text-erp-text hover:bg-erp-bg border border-erp-border transition"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Manage Financial Years in Administration</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notification / Overdue Alert Button */}
        {overdueCount > 0 && (
          <button
            type="button"
            onClick={onOpenOverdueModal}
            className="relative p-2 rounded-lg border border-erp-border bg-white hover:bg-erp-bg text-erp-secondary hover:text-erp-text transition"
            title="Overdue customer receivables requiring attention"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-[#DC2626] text-white rounded-full text-[10px] font-bold flex items-center justify-center">
              {overdueCount}
            </span>
          </button>
        )}

        {/* Active LAN Server Connection Indicator */}
        <ConnectionIndicator />

        {/* Company Unit Pill */}
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-erp-border bg-white text-xs font-medium text-erp-text">
          <Building2 className="w-3.5 h-3.5 text-erp-muted shrink-0" />
          <span className="truncate max-w-[160px]">{companyName}</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
