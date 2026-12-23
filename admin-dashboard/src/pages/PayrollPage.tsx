import React, { useEffect, useState } from 'react';
import {
  BadgeIndianRupee,
  Calculator,
  CheckCircle2,
  Download,
  Landmark,
  Save,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type {
  ApiEnvelope,
  Employee,
  PageResult,
  PayrollConfig,
  PayrollMonthSummary,
  PayrollRecord,
} from '../types';
import {
  AlertBanner,
  EmptyState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../components/UiPrimitives';

function formatInr(val: number | string | undefined): string {
  const num = Number(val ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

function defaultPayMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function PayrollPage() {
  const [payMonth, setPayMonth] = useState(defaultPayMonth);
  const [prorateByAttendance, setProrateByAttendance] = useState(false);
  const [activeTab, setActiveTab] = useState<'register' | 'compensation'>('register');

  const [config, setConfig] = useState<PayrollConfig>({
    pfEnabled: true,
    esiEnabled: true,
    pfEmployeeRate: 12,
    pfEmployerRate: 12,
    esiEmployeeRate: 0.75,
    esiEmployerRate: 3.25,
    basicSalaryPct: 50,
  });
  const [summary, setSummary] = useState<PayrollMonthSummary | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [compDrafts, setCompDrafts] = useState<
    Record<string, { annualCtcInr: string; pfApplicable: boolean; esiApplicable: boolean }>
  >({});

  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [savingEmpId, setSavingEmpId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async (monthStr = payMonth) => {
    setLoading(true);
    setError('');
    try {
      const [payRes, empRes] = await Promise.all([
        api.get<ApiEnvelope<PayrollMonthSummary>>(`/payroll?month=${encodeURIComponent(monthStr)}`),
        api.get<ApiEnvelope<PageResult<Employee>>>('/employees?page=0&size=200'),
      ]);
      const data = payRes.data.data;
      setSummary(data);
      setConfig(data.config);
      const emps = empRes.data.data.items;
      setEmployees(emps);
      const nextDrafts: Record<
        string,
        { annualCtcInr: string; pfApplicable: boolean; esiApplicable: boolean }
      > = {};
      for (const e of emps) {
        nextDrafts[e.id] = {
          annualCtcInr: String(e.annualCtcInr ?? 0),
          pfApplicable: e.pfApplicable ?? true,
          esiApplicable: e.esiApplicable ?? true,
        };
      }
      setCompDrafts(nextDrafts);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData(payMonth);
  }, [payMonth]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.put<ApiEnvelope<PayrollConfig>>('/payroll/config', config);
      setConfig(res.data.data);
      setSuccess('Company PF, ESI & Basic pay configuration saved. Click "Calculate Payroll" to apply changes.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCalculatePayroll = async () => {
    setCalculating(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post<ApiEnvelope<PayrollMonthSummary>>('/payroll/calculate', {
        payMonth,
        prorateByAttendance,
      });
      setSummary(res.data.data);
      setSuccess(`Payroll calculated for ${payMonth} (${res.data.data.employeeCount} active employees).`);
      setActiveTab('register');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCalculating(false);
    }
  };

  const handleUpdateRecordStatus = async (rec: PayrollRecord, nextStatus: 'PROCESSED' | 'PAID') => {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/payroll/${rec.id}/status`, { status: nextStatus });
      setSuccess(`${rec.employeeName} marked ${nextStatus}.`);
      await loadData(payMonth);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleSaveCompensation = async (empId: string) => {
    const draft = compDrafts[empId];
    if (!draft) return;
    setSavingEmpId(empId);
    setError('');
    setSuccess('');
    try {
      await api.put(`/payroll/employees/${empId}/compensation`, {
        annualCtcInr: Number(draft.annualCtcInr || 0),
        pfApplicable: draft.pfApplicable,
        esiApplicable: draft.esiApplicable,
      });
      setSuccess('Employee CTC & PF/ESI settings saved.');
      await loadData(payMonth);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingEmpId(null);
    }
  };

  const handleExportExcel = async () => {
    setError('');
    try {
      const res = await api.get(`/payroll/export?month=${encodeURIComponent(payMonth)}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lexpunch-payroll-${payMonth}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Payroll & Statutory Compliance"
        subtitle="Configure company PF & ESI policies, set employee Annual CTC, and run attendance-linked monthly payroll."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="month"
              value={payMonth}
              onChange={(e) => setPayMonth(e.target.value)}
              className="lex-input w-40"
              aria-label="Payroll month"
            />
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-[#1f1c29] dark:text-slate-200">
              <input
                type="checkbox"
                checked={prorateByAttendance}
                onChange={(e) => setProrateByAttendance(e.target.checked)}
                className="accent-[#AB2CB3]"
              />
              Prorate by Attendance
            </label>
            <button
              type="button"
              onClick={handleCalculatePayroll}
              disabled={calculating}
              className="lex-btn-primary"
            >
              <Calculator className="h-4 w-4" />
              {calculating ? 'Calculating...' : 'Calculate Payroll'}
            </button>
            <button type="button" onClick={handleExportExcel} className="lex-btn-secondary">
              <Download className="h-4 w-4" /> Export Excel
            </button>
          </div>
        }
      />

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {/* Company PF & ESI Policy Bar */}
      <form onSubmit={handleSaveConfig} className="lex-card mb-6 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold">Company PF &amp; ESI Statutory Configuration</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              PF applies to Basic Pay ({config.basicSalaryPct}% of Gross). ESI automatically applies to eligible employees whose Monthly Gross ≤ ₹21,000.
            </p>
          </div>
          <button type="submit" disabled={savingConfig} className="lex-btn-secondary">
            <Save className="h-4 w-4" /> {savingConfig ? 'Saving...' : 'Save Statutory Policy'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/10">
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
              <span>Calculate PF (EPF)</span>
              <input
                type="checkbox"
                checked={config.pfEnabled}
                onChange={(e) => setConfig((p) => ({ ...p, pfEnabled: e.target.checked }))}
                className="h-4 w-4 accent-[#AB2CB3]"
              />
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <span className="text-[11px] text-slate-500">EE %</span>
                <input
                  type="number"
                  step="0.25"
                  min={0}
                  max={25}
                  disabled={!config.pfEnabled}
                  value={config.pfEmployeeRate}
                  onChange={(e) => setConfig((p) => ({ ...p, pfEmployeeRate: Number(e.target.value) }))}
                  className="lex-input mt-0.5 py-1 text-xs"
                />
              </div>
              <div>
                <span className="text-[11px] text-slate-500">ER %</span>
                <input
                  type="number"
                  step="0.25"
                  min={0}
                  max={25}
                  disabled={!config.pfEnabled}
                  value={config.pfEmployerRate}
                  onChange={(e) => setConfig((p) => ({ ...p, pfEmployerRate: Number(e.target.value) }))}
                  className="lex-input mt-0.5 py-1 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/10">
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold">
              <span>Calculate ESI (ESIC)</span>
              <input
                type="checkbox"
                checked={config.esiEnabled}
                onChange={(e) => setConfig((p) => ({ ...p, esiEnabled: e.target.checked }))}
                className="h-4 w-4 accent-[#AB2CB3]"
              />
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <span className="text-[11px] text-slate-500">EE %</span>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={10}
                  disabled={!config.esiEnabled}
                  value={config.esiEmployeeRate}
                  onChange={(e) => setConfig((p) => ({ ...p, esiEmployeeRate: Number(e.target.value) }))}
                  className="lex-input mt-0.5 py-1 text-xs"
                />
              </div>
              <div>
                <span className="text-[11px] text-slate-500">ER %</span>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={10}
                  disabled={!config.esiEnabled}
                  value={config.esiEmployerRate}
                  onChange={(e) => setConfig((p) => ({ ...p, esiEmployerRate: Number(e.target.value) }))}
                  className="lex-input mt-0.5 py-1 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/10">
            <span className="text-xs font-semibold">Basic Salary %</span>
            <p className="mt-0.5 text-[11px] text-slate-500">Share of Gross Pay</p>
            <input
              type="number"
              step="1"
              min={20}
              max={80}
              value={config.basicSalaryPct}
              onChange={(e) => setConfig((p) => ({ ...p, basicSalaryPct: Number(e.target.value) }))}
              className="lex-input mt-2 py-1 text-xs"
            />
          </div>

          <div className="flex flex-col justify-center rounded-xl bg-purple-50/70 p-3 text-xs dark:bg-purple-950/30 sm:col-span-2">
            <div className="font-semibold text-[#651A8A] dark:text-purple-200">CTC Formula Used</div>
            <div className="mt-1 text-slate-600 dark:text-slate-300">
              Monthly CTC = Gross Earnings + Employer PF + Employer ESI
            </div>
            <div className="mt-0.5 text-slate-600 dark:text-slate-300">
              Net Take Home = Gross Earnings − (Employee PF + Employee ESI)
            </div>
          </div>
        </div>
      </form>

      {/* Summary KPIs */}
      {summary && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Monthly CTC"
            value={formatInr(summary.totalMonthlyCtcInr)}
            hint={`${summary.employeeCount} employees calculated`}
            icon={BadgeIndianRupee}
            accent="purple"
          />
          <StatCard
            label="PF (EE + ER)"
            value={formatInr(Number(summary.totalPfEmployeeInr) + Number(summary.totalPfEmployerInr))}
            hint={`EE: ${formatInr(summary.totalPfEmployeeInr)} • ER: ${formatInr(summary.totalPfEmployerInr)}`}
            icon={Landmark}
            accent="indigo"
          />
          <StatCard
            label="ESI (EE + ER)"
            value={formatInr(Number(summary.totalEsiEmployeeInr) + Number(summary.totalEsiEmployerInr))}
            hint={`EE: ${formatInr(summary.totalEsiEmployeeInr)} • ER: ${formatInr(summary.totalEsiEmployerInr)}`}
            icon={ShieldCheck}
            accent="amber"
          />
          <StatCard
            label="Net Take Home"
            value={formatInr(summary.totalNetTakeHomeInr)}
            hint={`Gross: ${formatInr(summary.totalGrossEarningsInr)}`}
            icon={Wallet}
            accent="emerald"
          />
        </div>
      )}

      {/* Tabs */}
      <div className="mb-4 flex gap-2 border-b border-slate-200 pb-2 dark:border-white/10">
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
            activeTab === 'register'
              ? 'bg-[#AB2CB3] text-white'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'
          }`}
        >
          Monthly Salary Register ({summary?.records.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('compensation')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
            activeTab === 'compensation'
              ? 'bg-[#AB2CB3] text-white'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'
          }`}
        >
          <Users className="h-4 w-4" /> Employee CTC &amp; PF/ESI Setup ({employees.length})
        </button>
      </div>

      {loading ? (
        <LoadingState label="Loading payroll data..." />
      ) : activeTab === 'register' ? (
        !summary || summary.records.length === 0 ? (
          <EmptyState
            title={`No payroll calculated for ${payMonth}`}
            description='Set employee Annual CTC values in Employees or the "Employee CTC & PF/ESI Setup" tab, then click "Calculate Payroll".'
          />
        ) : (
          <div className="lex-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500 dark:border-white/10">
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Payable Days</th>
                  <th className="px-4 py-3 text-right">Annual CTC</th>
                  <th className="px-4 py-3 text-right">Monthly CTC</th>
                  <th className="px-4 py-3 text-right">Basic / HRA / Spl</th>
                  <th className="px-4 py-3 text-right">Gross Pay</th>
                  <th className="px-4 py-3 text-right">PF (EE / ER)</th>
                  <th className="px-4 py-3 text-right">ESI (EE / ER)</th>
                  <th className="px-4 py-3 text-right">Net Take Home</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {summary.records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-sm">{r.employeeName}</div>
                      <div className="text-[11px] text-slate-500">
                        {r.employeeCode} • {r.departmentName}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        {Number(r.presentDays) + Number(r.paidLeaveDays)} / {r.workingDays}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        P: {r.presentDays} • L: {r.paidLeaveDays}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatInr(r.annualCtcInr)}</td>
                    <td className="px-4 py-3 text-right">{formatInr(r.monthlyCtcInr)}</td>
                    <td className="px-4 py-3 text-right">
                      <div>{formatInr(r.basicPayInr)}</div>
                      <div className="text-[11px] text-slate-500">
                        {formatInr(r.hraInr)} / {formatInr(r.specialAllowanceInr)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatInr(r.grossEarningsInr)}</td>
                    <td className="px-4 py-3 text-right">
                      <div>{formatInr(r.pfEmployeeInr)}</div>
                      <div className="text-[11px] text-slate-500">ER {formatInr(r.pfEmployerInr)}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div>{formatInr(r.esiEmployeeInr)}</div>
                      <div className="text-[11px] text-slate-500">ER {formatInr(r.esiEmployerInr)}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700 dark:text-emerald-300">
                      {formatInr(r.netTakeHomeInr)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {r.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateRecordStatus(r, 'PROCESSED')}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium hover:border-[#AB2CB3] hover:text-[#AB2CB3] dark:border-white/15"
                          >
                            Process
                          </button>
                        )}
                        {r.status === 'PROCESSED' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateRecordStatus(r, 'PAID')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Mark Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="lex-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500 dark:border-white/10">
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Branch / Dept</th>
                <th className="px-5 py-3">Annual CTC (INR)</th>
                <th className="px-5 py-3">Est. Monthly CTC</th>
                <th className="px-5 py-3">PF Applicable</th>
                <th className="px-5 py-3">ESI Applicable</th>
                <th className="px-5 py-3 text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {employees.map((e) => {
                const draft = compDrafts[e.id] ?? {
                  annualCtcInr: String(e.annualCtcInr ?? 0),
                  pfApplicable: e.pfApplicable ?? true,
                  esiApplicable: e.esiApplicable ?? true,
                };
                return (
                  <tr key={e.id}>
                    <td className="px-5 py-3">
                      <div className="font-semibold">{e.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {e.employeeCode} • {e.designation || e.roleName}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <div>{e.branchName || '-'}</div>
                      <div className="text-slate-400">{e.departmentName || '-'}</div>
                    </td>
                    <td className="px-5 py-3">
                      <input
                        type="number"
                        min={0}
                        step="1000"
                        value={draft.annualCtcInr}
                        onChange={(ev) =>
                          setCompDrafts((prev) => ({
                            ...prev,
                            [e.id]: { ...draft, annualCtcInr: ev.target.value },
                          }))
                        }
                        className="lex-input w-40 py-1.5 text-sm"
                      />
                    </td>
                    <td className="px-5 py-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                      {formatInr(Number(draft.annualCtcInr || 0) / 12)}
                    </td>
                    <td className="px-5 py-3">
                      <input
                        type="checkbox"
                        checked={draft.pfApplicable}
                        onChange={(ev) =>
                          setCompDrafts((prev) => ({
                            ...prev,
                            [e.id]: { ...draft, pfApplicable: ev.target.checked },
                          }))
                        }
                        className="h-4 w-4 accent-[#AB2CB3]"
                      />
                    </td>
                    <td className="px-5 py-3">
                      <input
                        type="checkbox"
                        checked={draft.esiApplicable}
                        onChange={(ev) =>
                          setCompDrafts((prev) => ({
                            ...prev,
                            [e.id]: { ...draft, esiApplicable: ev.target.checked },
                          }))
                        }
                        className="h-4 w-4 accent-[#AB2CB3]"
                      />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        disabled={savingEmpId === e.id}
                        onClick={() => handleSaveCompensation(e.id)}
                        className="lex-btn-secondary py-1.5 text-xs"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingEmpId === e.id ? 'Saving...' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
