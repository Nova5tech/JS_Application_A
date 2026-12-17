import React, { createContext, useContext, useState, useEffect } from 'react';
import { CompanyDto, FinancialYearDto } from '@quarrybooks/shared';
import { apiClient } from '../services/api/client';

interface CompanyContextType {
  company: CompanyDto | null;
  financialYears: FinancialYearDto[];
  activeFY: FinancialYearDto | null;
  workingDate: string;
  isCustomWorkingDate: boolean;
  isLoading: boolean;
  refreshCompanyData: () => Promise<void>;
  refresh: () => Promise<void>;
  togglePeriodLock: (yearId: string, isLocked: boolean) => Promise<void>;
  selectFinancialYear: (yearId: string) => void;
  setWorkingDate: (date: string) => void;
  resetWorkingDate: () => void;
}

const getTodayIsoDate = (): string => {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to local date
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const WORKING_DATE_STORAGE_KEY = 'qb_working_date';
const ACTIVE_FY_STORAGE_KEY = 'qb_active_fy_id';

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export const CompanyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [company, setCompany] = useState<CompanyDto | null>({
    id: '50000000-0000-0000-0000-000000000001',
    name: 'Jetty Satyanarayana & Others',
    tradeName: 'Jetty Stone Crushing Unit',
    gstin: '37AAAAJ1234A1Z5',
    pan: 'AAAAJ1234A',
    stateCode: '37',
    phone: '+91 98480 12345',
    email: 'accounts@jettysatyanarayana.com',
    address: 'Sy. No. 142/2, Quarry Site, Stone Crushing Zone, Andhra Pradesh',
    currency: 'INR'
  });

  const [financialYears, setFinancialYears] = useState<FinancialYearDto[]>([
    {
      id: '60000000-0000-0000-0000-000000000001',
      companyId: '50000000-0000-0000-0000-000000000001',
      code: '2026-27',
      startDate: '2026-04-01',
      endDate: '2027-03-31',
      isCurrent: true,
      isLocked: false
    }
  ]);

  const [activeFY, setActiveFY] = useState<FinancialYearDto | null>(() => financialYears[0]);
  const [workingDate, setWorkingDateState] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem(WORKING_DATE_STORAGE_KEY);
      if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return getTodayIsoDate();
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshCompanyData = async () => {
    setIsLoading(true);
    try {
      const comp = await apiClient.get<CompanyDto>('company');
      setCompany(comp);
      if (comp?.id) {
        const years = await apiClient.get<FinancialYearDto[]>(`company/${comp.id}/financial-years`);
        setFinancialYears(years);
        let savedFyId: string | null = null;
        try {
          savedFyId = localStorage.getItem(ACTIVE_FY_STORAGE_KEY);
        } catch {
          savedFyId = null;
        }
        const curr =
          (savedFyId && years.find((y) => y.id === savedFyId)) ||
          years.find((y) => y.isCurrent) ||
          years[0] ||
          null;
        setActiveFY(curr);
      }
    } catch (e) {
      console.warn('Could not fetch remote company data (using cached state):', e);
    } finally {
      setIsLoading(false);
    }
  };

  const togglePeriodLock = async (yearId: string, isLocked: boolean) => {
    if (!company?.id) return;
    try {
      await apiClient.patch(`company/financial-years/${yearId}/lock`, { isLocked });
      setFinancialYears((prev) =>
        prev.map((fy) => (fy.id === yearId ? { ...fy, isLocked } : fy))
      );
      if (activeFY?.id === yearId) {
        setActiveFY((prev) => (prev ? { ...prev, isLocked } : null));
      }
    } catch (e) {
      console.error('Failed to toggle financial period lock:', e);
      throw e;
    }
  };

  const selectFinancialYear = (yearId: string) => {
    const found = financialYears.find((fy) => fy.id === yearId);
    if (!found) return;
    setActiveFY(found);
    try {
      localStorage.setItem(ACTIVE_FY_STORAGE_KEY, found.id);
    } catch {
      // Ignore storage errors
    }
  };

  const setWorkingDate = (date: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    setWorkingDateState(date);
    try {
      sessionStorage.setItem(WORKING_DATE_STORAGE_KEY, date);
    } catch {
      // Ignore storage errors
    }
  };

  const resetWorkingDate = () => {
    const today = getTodayIsoDate();
    setWorkingDateState(today);
    try {
      sessionStorage.removeItem(WORKING_DATE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    refreshCompanyData();
  }, []);

  return (
    <CompanyContext.Provider
      value={{
        company,
        financialYears,
        activeFY,
        workingDate,
        isCustomWorkingDate: workingDate !== getTodayIsoDate(),
        isLoading,
        refreshCompanyData,
        refresh: refreshCompanyData,
        togglePeriodLock,
        selectFinancialYear,
        setWorkingDate,
        resetWorkingDate
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
};

export const useCompany = (): CompanyContextType => {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error('useCompany must be used within a CompanyProvider');
  }
  return context;
};
