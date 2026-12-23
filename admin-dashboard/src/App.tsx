import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/AppLayout';
import { LoadingState } from './components/UiPrimitives';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { BranchesPage } from './pages/BranchesPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { AttendancePage } from './pages/AttendancePage';
import { ShiftsPage } from './pages/ShiftsPage';
import { LeavesPage } from './pages/LeavesPage';
import { PayrollPage } from './pages/PayrollPage';
import { GeofencesPage } from './pages/GeofencesPage';
import { ReportsPage } from './pages/ReportsPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { AuditLogsPage, NotificationsPage, SettingsPage } from './pages/NotificationsSettingsAuditPages';

function ProtectedShell() {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-12"><LoadingState label="Restoring session..." /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <AppLayout />;
}

function PageRoute({ pageKey, element }: { pageKey?: string; element: React.ReactElement }) {
  const { hasPageAccess } = useAuth();
  if (pageKey && !hasPageAccess(pageKey)) {
    return (
      <div className="lex-card mx-auto mt-10 max-w-lg p-8 text-center">
        <h2 className="font-heading text-lg font-bold text-[#17151D] dark:text-[#F8F7FA]">
          Module Disabled by Super Admin
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Access to this page has been disabled for your organization by the Platform Administrator.
        </p>
      </div>
    );
  }
  return element;
}

function DefaultLandingRedirect() {
  const { user, hasPageAccess } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const orderedRoutes: Array<[string, string]> = [
    ['overview', '/overview'],
    ['employees', '/employees'],
    ['attendance', '/attendance'],
    ['payroll', '/payroll'],
    ['shifts', '/shifts'],
    ['leaves', '/leaves'],
    ['branches', '/branches'],
    ['departments', '/departments'],
    ['geofences', '/geofences'],
    ['reports', '/reports'],
    ['subscriptions', '/subscriptions'],
    ['notifications', '/notifications'],
    ['settings', '/settings'],
    ['audit_logs', '/audit-logs'],
  ];
  const first = orderedRoutes.find(([key]) => hasPageAccess(key));
  return <Navigate to={first ? first[1] : user.platformAdmin ? '/companies' : '/overview'} replace />;
}

const ROUTER_BASE = (import.meta.env.BASE_URL || '/lexpunch/').replace(/\/+$/, '') || undefined;

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={ROUTER_BASE}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedShell />}>
            <Route path="/overview" element={<PageRoute pageKey="overview" element={<OverviewPage />} />} />
            <Route path="/companies" element={<CompaniesPage />} />
            <Route path="/branches" element={<PageRoute pageKey="branches" element={<BranchesPage />} />} />
            <Route path="/departments" element={<PageRoute pageKey="departments" element={<DepartmentsPage />} />} />
            <Route path="/employees" element={<PageRoute pageKey="employees" element={<EmployeesPage />} />} />
            <Route path="/attendance" element={<PageRoute pageKey="attendance" element={<AttendancePage />} />} />
            <Route path="/shifts" element={<PageRoute pageKey="shifts" element={<ShiftsPage />} />} />
            <Route path="/leaves" element={<PageRoute pageKey="leaves" element={<LeavesPage />} />} />
            <Route path="/payroll" element={<PageRoute pageKey="payroll" element={<PayrollPage />} />} />
            <Route path="/geofences" element={<PageRoute pageKey="geofences" element={<GeofencesPage />} />} />
            <Route path="/reports" element={<PageRoute pageKey="reports" element={<ReportsPage />} />} />
            <Route path="/subscriptions" element={<PageRoute pageKey="subscriptions" element={<SubscriptionsPage />} />} />
            <Route path="/notifications" element={<PageRoute pageKey="notifications" element={<NotificationsPage />} />} />
            <Route path="/settings" element={<PageRoute pageKey="settings" element={<SettingsPage />} />} />
            <Route path="/audit-logs" element={<PageRoute pageKey="audit_logs" element={<AuditLogsPage />} />} />
          </Route>
          <Route path="*" element={<DefaultLandingRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
