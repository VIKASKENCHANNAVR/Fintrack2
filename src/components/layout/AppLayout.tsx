import React, { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Bell,
  ChevronRight,
  CreditCard,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  RefreshCw,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/formatters';
import { FinTrackMark } from '../shared/FinTrackMark';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/controls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const AppLayout: React.FC = () => {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    settings,
    toggleTheme,
    t,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    refreshData,
    loading,
    error,
    profile,
    vendors,
    loans,
    repayments,
  } = useAppStore();

  const { signOut } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const navItems: NavItem[] = [
    { label: t.nav.dashboard, to: '/dashboard', icon: LayoutDashboard },
    { label: t.nav.vendors, to: '/vendors', icon: Users },
    { label: t.nav.loans, to: '/loans', icon: CreditCard },
    { label: t.nav.repayments, to: '/repayments', icon: Receipt },
    { label: t.nav.reports, to: '/reports', icon: BarChart3 },
  ];

  const routeTitles: Record<string, string> = {
    '/dashboard': t.nav.dashboard,
    '/vendors': t.nav.vendors,
    '/loans': t.nav.loans,
    '/repayments': t.nav.repayments,
    '/reports': t.nav.reports,
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const pageTitle = routeTitles[location.pathname] ?? 'Workspace';

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { vendors: [], loans: [], repayments: [] };
    return {
      vendors: vendors
        .filter(
          (v) =>
            v.businessName.toLowerCase().includes(q) ||
            v.fullName.toLowerCase().includes(q) ||
            (v.vendorCode ?? v.id).toLowerCase().includes(q) ||
            v.phone.toLowerCase().includes(q)
        )
        .slice(0, 4),
      loans: loans
        .filter(
          (l) =>
            (l.loanCode ?? l.id).toLowerCase().includes(q) ||
            l.vendorName.toLowerCase().includes(q)
        )
        .slice(0, 4),
      repayments: repayments
        .filter(
          (r) =>
            r.receiptNumber.toLowerCase().includes(q) ||
            r.vendorName.toLowerCase().includes(q) ||
            (r.loanCode ?? r.loanId).toLowerCase().includes(q) ||
            r.paymentMethod.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [searchQuery, vendors, loans, repayments]);

  const hasSearchMatches =
    searchResults.vendors.length > 0 ||
    searchResults.loans.length > 0 ||
    searchResults.repayments.length > 0;

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#173B35] text-[#F6F0E5] dark:bg-[#0B1815]">
      <div
        className={cn(
          'flex h-16 items-center border-b border-[#B69A68]/25 px-4',
          sidebarCollapsed && !isMobile ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <Link
          to="/"
          className="flex items-center gap-2.5 overflow-hidden text-[#F6F0E5]"
          title="FinTrack — Making Loan Management Simple and Transparent."
        >
          <FinTrackMark light className="h-8 w-8" />
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <span className="block truncate font-display text-base font-bold tracking-tight text-[#F6F0E5] whitespace-nowrap">
                FinTrack
              </span>
              <span className="block truncate text-[10px] tracking-wide text-[#D49B4B]">
                Microloan Tracker
              </span>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-[#D8CEBC] hover:bg-[#224E46]"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {(!sidebarCollapsed || isMobile) && (
          <p className="mb-2 px-2.5 text-[11px] font-medium tracking-wide text-[#B69A68]">
            Core Modules
          </p>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => isMobile && setMobileOpen(false)}
              title={sidebarCollapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                  sidebarCollapsed && !isMobile ? 'justify-center px-2' : '',
                  isActive
                    ? 'bg-[#D18A36] text-[#173B35] font-semibold shadow-sm dark:bg-[#D49B4B] dark:text-[#0D1D1A]'
                    : 'text-[#EAE4D7]/85 hover:bg-[#204C44] hover:text-white dark:hover:bg-[#17312C]'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-[#B69A68]/25 p-3">
        <Link
          to="/"
          onClick={() => isMobile && setMobileOpen(false)}
          className={cn(
            'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#D8CEBC] transition-colors hover:bg-[#204C44] hover:text-white',
            sidebarCollapsed && !isMobile ? 'justify-center' : ''
          )}
          title="FinTrack Overview"
        >
          <Home className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Overview &amp; Landing</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F0E5] text-[#292B28] dark:bg-[#0D1D1A] dark:text-[#EAE4D7]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden shrink-0 border-r border-[#B69A68]/30 transition-all duration-200 dark:border-[#2C453E] lg:block',
          sidebarCollapsed ? 'w-[72px]' : 'w-[254px]'
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0D1D1A]/60 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 shadow-2xl">{renderNavContent(true)}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#B69A68]/30 bg-white/90 px-4 backdrop-blur-md dark:border-[#2C453E] dark:bg-[#132824]/95 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-[#173B35] hover:bg-[#F6F0E5] dark:text-[#EAE4D7] dark:hover:bg-[#1A3530] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden cursor-pointer rounded-lg p-2 text-[#5C5951] hover:bg-[#F6F0E5] hover:text-[#173B35] dark:text-[#B3ACA0] dark:hover:bg-[#1A3530] dark:hover:text-[#F6F0E5] lg:inline-flex"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden text-[#7A756B] dark:text-[#B3ACA0] sm:inline">FinTrack</span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-[#B69A68] sm:inline" />
              <h1 className="truncate font-display text-base font-semibold text-[#173B35] dark:text-[#F6F0E5] sm:text-lg">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Search Trigger */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="h-9 gap-2 text-[#6B675E] dark:text-[#B3ACA0]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search FinTrack...</span>
            </Button>

            {/* Refresh Trigger */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void refreshData()}
              disabled={loading}
              aria-label="Refresh database records"
              title="Refresh database records"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </Button>

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${settings.theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${settings.theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {settings.theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4 text-[#D49B4B]" />
              )}
            </Button>

            {/* Notification Panel Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative"
                  aria-label="Open notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#A64F3C] px-1 text-[10px] font-semibold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-[#B69A68]/25 px-4 py-3 dark:border-[#354C46]">
                  <span className="text-sm font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                    Notifications ({unreadCount})
                  </span>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="cursor-pointer text-xs font-medium text-[#173B35] hover:underline dark:text-[#D49B4B]"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 divide-y divide-[#B69A68]/20 overflow-y-auto dark:divide-[#2C453E]">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-xs text-[#6B675E]">
                      No notifications at this time.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.route) navigate(n.route);
                        }}
                        className={cn(
                          'flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-[#F6F0E5]/70 dark:hover:bg-[#1B3A33]/60',
                          !n.read && 'bg-[#FBF6EC] dark:bg-[#17312C]'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                            {n.title}
                          </span>
                          <span className="text-[11px] text-[#8E897E]">{n.timestamp}</span>
                        </div>
                        <p className="text-xs text-[#5C5951] dark:text-[#B3ACA0]">{n.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex cursor-pointer items-center gap-2 rounded-lg p-1 pr-2 text-left transition-colors hover:bg-[#F6F0E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D18A36] dark:hover:bg-[#1A3530]"
                >
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-lg border border-[#B69A68]/45 bg-[#EFE7D6] object-cover"
                  />
                  <div className="hidden text-left md:block">
                    <p className="max-w-[130px] truncate text-xs font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                      {profile.fullName}
                    </p>
                    <p className="max-w-[130px] truncate text-[11px] text-[#6B675E] dark:text-[#B3ACA0]">
                      {profile.role}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <div className="px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-[#173B35] dark:text-[#F6F0E5]">
                    {profile.fullName}
                  </p>
                  <p className="truncate text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                    {profile.email}
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void refreshData()}>
                  <RefreshCw className="h-4 w-4 text-[#B69A68]" />
                  <span>Sync Live Records</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/')}>
                  <Home className="h-4 w-4 text-[#B69A68]" />
                  <span>Overview &amp; Landing</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void handleSignOut()}>
                  <LogOut className="h-4 w-4 text-[#A64F3C]" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {error && (
            <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A64F3C]/40 bg-[#FBF1EE] px-4 py-3 text-xs text-[#A64F3C] dark:border-[#7A3B2E] dark:bg-[#2A1815] dark:text-[#E08772]">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              <Button variant="outline" size="sm" onClick={() => void refreshData()}>
                Retry Sync
              </Button>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      {/* Global Quick Search Modal */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Search Microloan Records</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-[#8E897E]" />
              <Input
                autoFocus
                placeholder="Search vendors, loan IDs, or receipt numbers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            {!searchQuery.trim() ? (
              <p className="py-6 text-center text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                Type a vendor name, loan ID, or receipt number from your live database.
              </p>
            ) : !hasSearchMatches ? (
              <p className="py-6 text-center text-xs text-[#6B675E] dark:text-[#B3ACA0]">
                No matching records found for &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              <div className="max-h-80 space-y-4 overflow-y-auto pr-1">
                {searchResults.vendors.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-[#6B675E]">Vendors</p>
                    <div className="space-y-1">
                      {searchResults.vendors.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate('/vendors');
                          }}
                          className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#B69A68]/35 px-3 py-2 text-left text-sm hover:bg-[#F6F0E5] dark:border-[#354C46] dark:hover:bg-[#1B3A33]"
                        >
                          <span className="font-medium">
                            {v.businessName} · {v.fullName}
                          </span>
                          <span className="font-mono-num text-xs text-[#6B675E]">
                            {v.vendorCode ?? v.id}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.loans.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-[#6B675E]">Loans</p>
                    <div className="space-y-1">
                      {searchResults.loans.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate('/loans');
                          }}
                          className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#B69A68]/35 px-3 py-2 text-left text-sm hover:bg-[#F6F0E5] dark:border-[#354C46] dark:hover:bg-[#1B3A33]"
                        >
                          <span className="font-medium">
                            {l.loanCode ?? l.id} · {l.vendorName}
                          </span>
                          <span className="font-mono-num text-xs text-[#6B675E]">
                            {formatCurrency(l.outstandingBalance, settings.currency)} due
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.repayments.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-[#6B675E]">Repayments</p>
                    <div className="space-y-1">
                      {searchResults.repayments.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            navigate('/repayments');
                          }}
                          className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#B69A68]/35 px-3 py-2 text-left text-sm hover:bg-[#F6F0E5] dark:border-[#354C46] dark:hover:bg-[#1B3A33]"
                        >
                          <span className="font-medium">
                            {r.receiptNumber} · {r.vendorName}
                          </span>
                          <span className="font-mono-num text-xs text-[#173B35] dark:text-[#6BCB9B]">
                            {formatCurrency(r.amount, settings.currency)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
