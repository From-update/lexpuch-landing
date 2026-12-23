import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  BadgeIndianRupee,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  Clock,
  CreditCard,
  FileCheck2,
  GitBranch,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LexPunchLogo } from './LexPunchLogo';

export function AppLayout() {
  const { user, logout, darkMode, toggleDarkMode, hasRole, hasPermission, hasPageAccess } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/overview', label: 'Overview', icon: LayoutDashboard, pageKey: 'overview', show: true },
    { to: '/companies', label: 'Companies', icon: Building2, show: hasRole('SUPER_ADMIN') },
    { to: '/branches', label: 'Branches', icon: GitBranch, pageKey: 'branches', show: Boolean(user?.companyId) && hasPermission('BRANCH_READ') },
    { to: '/departments', label: 'Departments', icon: Activity, pageKey: 'departments', show: Boolean(user?.companyId) && hasPermission('DEPARTMENT_READ') },
    { to: '/employees', label: 'Employees', icon: Users, pageKey: 'employees', show: Boolean(user?.companyId) && hasPermission('EMPLOYEE_READ') },
    { to: '/attendance', label: 'Attendance', icon: Clock, pageKey: 'attendance', show: Boolean(user?.companyId) && hasPermission('ATTENDANCE_READ') },
    { to: '/shifts', label: 'Shifts', icon: CalendarClock, pageKey: 'shifts', show: Boolean(user?.companyId) && hasPermission('SHIFT_READ') },
    { to: '/leaves', label: 'Leave Management', icon: FileCheck2, pageKey: 'leaves', show: Boolean(user?.companyId) && hasPermission('LEAVE_READ') },
    {
      to: '/payroll',
      label: 'Payroll',
      icon: BadgeIndianRupee,
      pageKey: 'payroll',
      show: Boolean(user?.companyId) && (hasRole('COMPANY_ADMIN') || hasRole('HR_MANAGER') || hasPermission('REPORTS_READ')),
    },
    { to: '/geofences', label: 'Geofences', icon: MapPin, pageKey: 'geofences', show: Boolean(user?.companyId) && hasPermission('GEOFENCE_READ') },
    { to: '/reports', label: 'Reports', icon: BarChart3, pageKey: 'reports', show: Boolean(user?.companyId) && hasPermission('REPORTS_READ') },
    { to: '/subscriptions', label: 'Subscriptions', icon: CreditCard, pageKey: 'subscriptions', show: Boolean(user?.companyId) && hasPermission('SUBSCRIPTION_MANAGE') },
    { to: '/notifications', label: 'Notifications', icon: Bell, pageKey: 'notifications', show: true },
    { to: '/settings', label: 'Settings', icon: Settings, pageKey: 'settings', show: Boolean(user?.companyId) },
    { to: '/audit-logs', label: 'Audit Logs', icon: ShieldCheck, pageKey: 'audit_logs', show: hasPermission('AUDIT_LOG_READ') },
  ].filter((n) => n.show && (!n.pageKey || hasPageAccess(n.pageKey)));

  const renderLinks = () => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-gradient-to-r from-[#651A8A] to-[#AB2CB3] text-white shadow-sm'
                : 'text-slate-600 hover:bg-purple-50 hover:text-[#651A8A] dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-[#D946EF]'
            }`
          }
        >
          <item.icon className="h-4 w-4 shrink-0" />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F7FA] dark:bg-[#17151D]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-purple-100/80 bg-white dark:border-white/10 dark:bg-[#1E1B26] lg:flex">
        <div className="border-b border-purple-100/80 px-5 py-4 dark:border-white/10">
          <LexPunchLogo />
        </div>
        {renderLinks()}
        <div className="border-t border-purple-100/80 p-4 dark:border-white/10">
          <div className="mb-3 rounded-xl bg-[#F8F7FA] p-3 dark:bg-white/5">
            <p className="truncate text-xs font-semibold text-[#17151D] dark:text-[#F8F7FA]">{user?.fullName}</p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {user?.companyName || 'Platform Administration'}
            </p>
          </div>
          <button onClick={() => void logout()} className="lex-btn-secondary w-full justify-start text-rose-600 dark:text-rose-400">
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex w-72 flex-col bg-white dark:bg-[#1E1B26]">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/10">
              <LexPunchLogo />
              <button onClick={() => setMobileOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-x-hidden">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-purple-100/80 bg-white/90 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-[#1E1B26]/90 lg:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/10 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden text-xs font-medium text-slate-500 dark:text-slate-400 sm:inline">
              Smart Attendance. Verified Presence.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-[#651A8A] dark:bg-purple-950/60 dark:text-[#D946EF]">
              {user?.roles.join(', ')}
            </span>
            <button
              onClick={toggleDarkMode}
              title="Toggle Light / Dark Theme"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/5"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
