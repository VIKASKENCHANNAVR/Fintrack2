import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toast } from 'sonner';
import { INITIAL_PROFILE } from '../data/mockData';
import {
  computeDashboardMetrics,
  loadThemeSettings,
  saveThemePreference,
} from '../services/dataService';
import {
  createLoanRecord,
  createVendorRecord,
  deleteLoanRecord,
  deleteVendorRecord,
  fetchWorkspaceData,
  recordRepaymentRpc,
  updateLoanRecord,
  updateVendorRecord,
} from '../services/supabaseService';
import {
  AppSettings,
  AuditLog,
  Loan,
  NotificationItem,
  PortfolioMetrics,
  Repayment,
  UserProfile,
  Vendor,
} from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getDictionary } from '../utils/i18n';
import { useAuth } from './useAuth';

export interface CreateLoanInput {
  vendorId: string;
  vendorName: string;
  principalAmount: number;
  interestAmount: number;
  repaymentFrequency: Loan['repaymentFrequency'];
  loanDate: string;
  repaymentStartDate: string;
  dueDate: string;
  status: Loan['status'];
  purpose?: string;
  notes?: string;
}

export interface UpdateLoanInput {
  vendorId?: string;
  vendorName?: string;
  principalAmount?: number;
  interestAmount?: number;
  repaymentFrequency?: Loan['repaymentFrequency'];
  loanDate?: string;
  repaymentStartDate?: string;
  dueDate?: string;
  status?: Loan['status'];
  purpose?: string;
  notes?: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface AppContextValue {
  vendors: Vendor[];
  loans: Loan[];
  repayments: Repayment[];
  auditLogs: AuditLog[];
  notifications: NotificationItem[];
  settings: AppSettings;
  profile: UserProfile;
  t: ReturnType<typeof getDictionary>;
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleTheme: () => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  addVendor: (vendor: Omit<Vendor, 'id'>) => Promise<ActionResult<Vendor>>;
  updateVendor: (id: string, data: Partial<Vendor>) => Promise<ActionResult>;
  toggleVendorStatus: (id: string) => Promise<ActionResult>;
  deleteVendor: (id: string) => Promise<ActionResult>;

  addLoan: (loan: CreateLoanInput) => Promise<ActionResult>;
  updateLoan: (id: string, data: UpdateLoanInput) => Promise<ActionResult>;
  deleteLoan: (id: string) => Promise<ActionResult>;

  recordRepayment: (data: Omit<Repayment, 'id' | 'receiptNumber'>) => Promise<{
    ok: boolean;
    error?: string;
    repayment?: Repayment;
  }>;

  metrics: PortfolioMetrics;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile: authProfile, isConfigured } = useAuth();

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [repayments, setRepayments] = useState<Repayment[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [readNotificationIds, setReadNotificationIds] = useState<Set<string>>(new Set());
  const [clearedNotifications, setClearedNotifications] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => loadThemeSettings());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const repaymentLockRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(settings.theme);
  }, [settings.theme]);

  const refreshData = useCallback(async () => {
    if (!user || !isConfigured) {
      setVendors([]);
      setLoans([]);
      setRepayments([]);
      setAuditLogs([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const snapshot = await fetchWorkspaceData();
      setVendors(snapshot.vendors);
      setLoans(snapshot.loans);
      setRepayments(snapshot.repayments);
      setAuditLogs(snapshot.auditLogs);
      setClearedNotifications(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch records from Supabase.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [user, isConfigured]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const t = useMemo(() => getDictionary('en'), []);

  const profile: UserProfile = useMemo(() => {
    if (authProfile) return authProfile;
    return {
      ...INITIAL_PROFILE,
      email: user?.email ?? '',
    };
  }, [authProfile, user]);

  const notifications = useMemo<NotificationItem[]>(() => {
    if (clearedNotifications || !user) return [];
    const items: NotificationItem[] = [];

    loans
      .filter((l) => l.status === 'Overdue' && l.outstandingBalance > 0)
      .slice(0, 4)
      .forEach((loan) => {
        const id = `overdue-${loan.id}`;
        items.push({
          id,
          title: 'Overdue loan balance',
          message: `${loan.vendorName} (${loan.loanCode ?? loan.id}) has ${formatCurrency(
            loan.outstandingBalance,
            'INR'
          )} past due (due ${formatDate(loan.dueDate)}).`,
          timestamp: formatDate(loan.dueDate),
          type: 'alert',
          read: readNotificationIds.has(id),
          route: '/loans',
        });
      });

    repayments.slice(0, 3).forEach((rep) => {
      const id = `rep-${rep.id}`;
      items.push({
        id,
        title: 'Repayment recorded',
        message: `${rep.vendorName} settled ${formatCurrency(rep.amount, 'INR')} via ${
          rep.paymentMethod
        }.`,
        timestamp: formatDate(rep.paymentDate),
        type: 'success',
        read: readNotificationIds.has(id),
        route: '/repayments',
      });
    });

    return items;
  }, [loans, repayments, readNotificationIds, clearedNotifications, user]);

  const toggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const markNotificationRead = (id: string) => {
    setReadNotificationIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const markAllNotificationsRead = () => {
    setReadNotificationIds(new Set(notifications.map((n) => n.id)));
    toast.success('All notifications marked as read');
  };

  const clearNotifications = () => {
    setClearedNotifications(true);
  };

  const addVendor = async (vendorData: Omit<Vendor, 'id'>): Promise<ActionResult<Vendor>> => {
    try {
      const created = await createVendorRecord(vendorData, user?.id);
      await refreshData();
      toast.success(`Vendor "${created.businessName}" registered`);
      return { ok: true, data: created };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to register vendor.';
      toast.error(message);
      return { ok: false, error: message };
    }
  };

  const updateVendor = async (id: string, data: Partial<Vendor>): Promise<ActionResult> => {
    try {
      await updateVendorRecord(id, data, user?.id);
      await refreshData();
      toast.success('Vendor profile updated');
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update vendor.';
      toast.error(message);
      return { ok: false, error: message };
    }
  };

  const toggleVendorStatus = async (id: string): Promise<ActionResult> => {
    const target = vendors.find((v) => v.id === id);
    if (!target) return { ok: false, error: 'Vendor not found.' };
    const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateVendorRecord(id, { status: nextStatus }, user?.id);
      await refreshData();
      toast.success(`${target.businessName} marked as ${nextStatus}`);
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update vendor status.';
      toast.error(message);
      return { ok: false, error: message };
    }
  };

  const deleteVendor = async (id: string): Promise<ActionResult> => {
    const target = vendors.find((v) => v.id === id);
    try {
      await deleteVendorRecord(id, user?.id);
      await refreshData();
      toast.success(`Vendor "${target?.businessName ?? id}" deleted`);
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete vendor.';
      toast.error(message);
      return { ok: false, error: message };
    }
  };

  const addLoan = async (loanData: CreateLoanInput): Promise<ActionResult> => {
    try {
      await createLoanRecord(
        {
          vendorId: loanData.vendorId,
          principalAmount: loanData.principalAmount,
          interestAmount: loanData.interestAmount,
          repaymentFrequency: loanData.repaymentFrequency,
          loanDate: loanData.loanDate,
          repaymentStartDate: loanData.repaymentStartDate,
          dueDate: loanData.dueDate,
          status: loanData.status,
          purpose: loanData.purpose,
          notes: loanData.notes,
        },
        user?.id
      );
      await refreshData();
      toast.success(`Loan created for ${loanData.vendorName}`);
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create loan.';
      toast.error(message);
      return { ok: false, error: message };
    }
  };

  const updateLoan = async (id: string, data: UpdateLoanInput): Promise<ActionResult> => {
    const existing = loans.find((l) => l.id === id);
    if (!existing) {
      return { ok: false, error: 'Loan record not found.' };
    }
    const nextPrincipal = data.principalAmount ?? existing.principalAmount;
    const nextInterest = data.interestAmount ?? existing.interestAmount;
    const nextTotalPayable = Number((nextPrincipal + nextInterest).toFixed(2));

    if (nextTotalPayable + 0.001 < existing.paidAmount) {
      const err = `Total payable (${formatCurrency(
        nextTotalPayable,
        'INR'
      )}) cannot be less than repayments already collected (${formatCurrency(
        existing.paidAmount,
        'INR'
      )}).`;
      toast.error(err);
      return { ok: false, error: err };
    }

    try {
      await updateLoanRecord(
        id,
        {
          vendorId: data.vendorId,
          principalAmount: data.principalAmount,
          interestAmount: data.interestAmount,
          repaymentFrequency: data.repaymentFrequency,
          loanDate: data.loanDate,
          repaymentStartDate: data.repaymentStartDate,
          dueDate: data.dueDate,
          status: data.status,
          purpose: data.purpose,
          notes: data.notes,
        },
        user?.id
      );
      await refreshData();
      toast.success(`Loan updated`);
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update loan.';
      toast.error(message);
      return { ok: false, error: message };
    }
  };

  const deleteLoan = async (id: string): Promise<ActionResult> => {
    try {
      await deleteLoanRecord(id, user?.id);
      await refreshData();
      toast.success('Loan deleted');
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete loan.';
      toast.error(message);
      return { ok: false, error: message };
    }
  };

  const recordRepayment = async (
    data: Omit<Repayment, 'id' | 'receiptNumber'>
  ): Promise<{ ok: boolean; error?: string; repayment?: Repayment }> => {
    if (repaymentLockRef.current) {
      return { ok: false, error: 'Payment submission is already in progress.' };
    }
    repaymentLockRef.current = true;
    try {
      const targetLoan = loans.find((l) => l.id === data.loanId);
      if (!targetLoan) {
        return { ok: false, error: 'Selected loan record was not found.' };
      }
      if (!Number.isFinite(data.amount) || data.amount <= 0) {
        return { ok: false, error: 'Repayment amount must be greater than zero.' };
      }
      if (data.amount > targetLoan.outstandingBalance + 0.001) {
        return {
          ok: false,
          error: `Amount exceeds the outstanding balance of ${formatCurrency(
            targetLoan.outstandingBalance,
            'INR'
          )}.`,
        };
      }

      // Execute exclusively through public.record_repayment RPC
      await recordRepaymentRpc({
        loanId: data.loanId,
        amount: data.amount,
        paymentDate: data.paymentDate,
        paymentMethod: data.paymentMethod,
        referenceNumber: data.referenceNumber,
        notes: data.notes,
      });

      await refreshData();
      toast.success(`Repayment of ${formatCurrency(data.amount, 'INR')} recorded`);
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to record repayment via database RPC.';
      toast.error(message);
      return { ok: false, error: message };
    } finally {
      repaymentLockRef.current = false;
    }
  };

  const metrics = useMemo(
    () => computeDashboardMetrics(vendors, loans, repayments),
    [vendors, loans, repayments]
  );

  return (
    <AppContext.Provider
      value={{
        vendors,
        loans,
        repayments,
        auditLogs,
        notifications,
        settings,
        profile,
        t,
        loading,
        error,
        refreshData,
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleTheme,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        addVendor,
        updateVendor,
        toggleVendorStatus,
        deleteVendor,
        addLoan,
        updateLoan,
        deleteLoan,
        recordRepayment,
        metrics,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppProvider');
  }
  return ctx;
}
