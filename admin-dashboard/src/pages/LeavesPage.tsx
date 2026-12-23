import React, { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope, LeaveRequest, LeaveType, PageResult } from '../types';
import { AlertBanner, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/UiPrimitives';

export function LeavesPage() {
  const [tab, setTab] = useState<'requests' | 'types'>('requests');
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [typeModal, setTypeModal] = useState(false);

  const [ltForm, setLtForm] = useState({ name: '', code: '', paid: true, annualAllowanceDays: 12, requiresDocument: false, active: true });

  const load = async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `&status=${statusFilter}` : '';
      const [rRes, tRes] = await Promise.all([
        api.get<ApiEnvelope<PageResult<LeaveRequest>>>(`/leaves?page=0&size=40${qs}`),
        api.get<ApiEnvelope<LeaveType[]>>('/leave-types'),
      ]);
      setRequests(rRes.data.data.items);
      setLeaveTypes(tRes.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [statusFilter]);

  const decide = async (id: string, action: 'approve' | 'reject') => {
    const remarks = window.prompt(`Optional remarks for ${action}:`, '') ?? '';
    try {
      await api.patch(`/leaves/${id}/${action}`, { remarks });
      setSuccess(`Leave request ${action}d.`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const saveType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/leave-types', ltForm);
      setSuccess('Leave type created.');
      setTypeModal(false);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Leave Management"
        subtitle="Review employee leave applications, supporting documents, and company leave policies."
        actions={
          <button onClick={() => setTypeModal(true)} className="lex-btn-primary">
            <Plus className="h-4 w-4" />
            <span>Add Leave Type</span>
          </button>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button onClick={() => setTab('requests')} className={`rounded-xl px-4 py-2 text-sm font-medium ${tab === 'requests' ? 'bg-[#651A8A] text-white' : 'bg-white dark:bg-[#211E29]'}`}>
            Requests ({requests.length})
          </button>
          <button onClick={() => setTab('types')} className={`rounded-xl px-4 py-2 text-sm font-medium ${tab === 'types' ? 'bg-[#651A8A] text-white' : 'bg-white dark:bg-[#211E29]'}`}>
            Leave Types ({leaveTypes.length})
          </button>
        </div>
        {tab === 'requests' && (
          <select className="lex-input w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        )}
      </div>

      {loading ? <LoadingState /> : tab === 'requests' ? (
        requests.length === 0 ? <EmptyState title="No leave requests" description="Submitted employee leave requests appear here." /> : (
          <div className="lex-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Dates</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {requests.map((lr) => (
                  <tr key={lr.id}>
                    <td className="px-5 py-4">
                      <div className="font-semibold">{lr.employeeName}</div>
                      <div className="text-xs text-slate-400">{lr.departmentName || '-'}</div>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium">{lr.leaveTypeName} ({lr.leaveTypeCode})</td>
                    <td className="px-5 py-4 text-xs">{lr.startDate} to {lr.endDate} ({lr.totalDays}d)</td>
                    <td className="px-5 py-4 text-xs text-slate-500">{lr.reason}</td>
                    <td className="px-5 py-4"><StatusBadge status={lr.status} /></td>
                    <td className="px-5 py-4 text-right">
                      {lr.status === 'PENDING' && (
                        <div className="inline-flex gap-2">
                          <button onClick={() => void decide(lr.id, 'approve')} className="lex-btn-secondary py-1 text-xs text-emerald-600"><Check className="h-3.5 w-3.5" /></button>
                          <button onClick={() => void decide(lr.id, 'reject')} className="lex-btn-secondary py-1 text-xs text-rose-600"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {leaveTypes.map((lt) => (
            <div key={lt.id} className="lex-card p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold">{lt.name}</h3>
                <span className="rounded bg-purple-100 px-2 py-0.5 font-mono text-xs text-[#651A8A]">{lt.code}</span>
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-500">
                <div>Allowance: <strong className="text-[#17151D] dark:text-white">{lt.annualAllowanceDays} days/yr</strong></div>
                <div>Paid: {lt.paid ? 'Yes' : 'Unpaid'}</div>
                <div>Document Required: {lt.requiresDocument ? 'Yes' : 'No'}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={typeModal} title="Add Leave Type" onClose={() => setTypeModal(false)}>
        <form onSubmit={(e) => void saveType(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Name</label>
              <input className="lex-input" required value={ltForm.name} onChange={(e) => setLtForm({ ...ltForm, name: e.target.value })} placeholder="Maternity Leave" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Code</label>
              <input className="lex-input" required value={ltForm.code} onChange={(e) => setLtForm({ ...ltForm, code: e.target.value })} placeholder="ML" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Annual Allowance (Days)</label>
            <input type="number" className="lex-input" required value={ltForm.annualAllowanceDays} onChange={(e) => setLtForm({ ...ltForm, annualAllowanceDays: Number(e.target.value) })} />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={ltForm.paid} onChange={(e) => setLtForm({ ...ltForm, paid: e.target.checked })} /> Paid Leave
          </label>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={ltForm.requiresDocument} onChange={(e) => setLtForm({ ...ltForm, requiresDocument: e.target.checked })} /> Requires Supporting Document
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTypeModal(false)} className="lex-btn-secondary">Cancel</button>
            <button type="submit" className="lex-btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
