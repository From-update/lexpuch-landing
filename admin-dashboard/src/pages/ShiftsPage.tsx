import React, { useEffect, useState } from 'react';
import { Moon, Pencil, Plus } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope, Branch, PageResult, Shift } from '../types';
import { AlertBanner, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/UiPrimitives';

export function ShiftsPage() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Shift | null>(null);

  const [form, setForm] = useState({
    branchId: '', name: '', shiftType: 'GENERAL', startTime: '09:00', endTime: '18:00',
    overnight: false, gracePeriodMinutes: 15, halfDayThresholdMinutes: 240,
    fullDayThresholdMinutes: 480, breakDurationMinutes: 60, overtimeEnabled: true,
    overtimeThresholdMinutes: 30, weeklyOffDays: 'SUNDAY', active: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, bRes] = await Promise.all([
        api.get<ApiEnvelope<PageResult<Shift>>>('/shifts?page=0&size=50'),
        api.get<ApiEnvelope<PageResult<Branch>>>('/branches?page=0&size=50'),
      ]);
      setShifts(sRes.data.data.items);
      setBranches(bRes.data.data.items);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, branchId: form.branchId || null };
      if (editing) {
        await api.put(`/shifts/${editing.id}`, payload);
        setSuccess('Shift updated.');
      } else {
        await api.post('/shifts', payload);
        setSuccess('Shift created.');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Shift Management"
        subtitle="Configure General, Morning, Evening, Night, and Custom overnight shifts."
        actions={
          <button
            onClick={() => {
              setEditing(null);
              setForm({
                branchId: '', name: '', shiftType: 'GENERAL', startTime: '09:00', endTime: '18:00',
                overnight: false, gracePeriodMinutes: 15, halfDayThresholdMinutes: 240,
                fullDayThresholdMinutes: 480, breakDurationMinutes: 60, overtimeEnabled: true,
                overtimeThresholdMinutes: 30, weeklyOffDays: 'SUNDAY', active: true,
              });
              setModalOpen(true);
            }}
            className="lex-btn-primary"
          >
            <Plus className="h-4 w-4" />
            <span>Create Shift</span>
          </button>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? <LoadingState /> : shifts.length === 0 ? (
        <EmptyState title="No shifts configured" description="Create shifts for your branches and workforce." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {shifts.map((s) => (
            <div key={s.id} className="lex-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-heading text-base font-semibold">{s.name}</h3>
                    <span className="text-xs font-medium text-[#AB2CB3]">{s.shiftType}</span>
                  </div>
                  <StatusBadge status={s.active ? 'ACTIVE' : 'SUSPENDED'} />
                </div>
                <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center justify-between">
                    <span>Timing:</span>
                    <span className="font-semibold">
                      {s.startTime.slice(0, 5)} – {s.endTime.slice(0, 5)}
                      {s.overnight && <Moon className="ml-1 inline h-3.5 w-3.5 text-indigo-500" />}
                    </span>
                  </div>
                  <div className="flex justify-between"><span>Grace Period:</span><span>{s.gracePeriodMinutes} mins</span></div>
                  <div className="flex justify-between"><span>Break Duration:</span><span>{s.breakDurationMinutes} mins</span></div>
                  <div className="flex justify-between"><span>Weekly Off:</span><span>{s.weeklyOffDays}</span></div>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditing(s);
                  setForm({
                    branchId: s.branchId || '', name: s.name, shiftType: s.shiftType,
                    startTime: s.startTime.slice(0, 5), endTime: s.endTime.slice(0, 5),
                    overnight: s.overnight, gracePeriodMinutes: s.gracePeriodMinutes,
                    halfDayThresholdMinutes: s.halfDayThresholdMinutes, fullDayThresholdMinutes: s.fullDayThresholdMinutes,
                    breakDurationMinutes: s.breakDurationMinutes, overtimeEnabled: s.overtimeEnabled,
                    overtimeThresholdMinutes: s.overtimeThresholdMinutes, weeklyOffDays: s.weeklyOffDays, active: s.active,
                  });
                  setModalOpen(true);
                }}
                className="lex-btn-secondary mt-5 w-full py-2 text-xs"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Shift</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Edit Shift' : 'Create Shift'} onClose={() => setModalOpen(false)} maxWidth="max-w-2xl">
        <form onSubmit={(e) => void save(e)} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Shift Name</label>
            <input className="lex-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Night Operations Shift" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Shift Type</label>
            <select className="lex-input" value={form.shiftType} onChange={(e) => setForm({ ...form, shiftType: e.target.value })}>
              <option value="GENERAL">GENERAL</option>
              <option value="MORNING">MORNING</option>
              <option value="EVENING">EVENING</option>
              <option value="NIGHT">NIGHT</option>
              <option value="CUSTOM">CUSTOM</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Start Time</label>
            <input type="time" className="lex-input" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">End Time</label>
            <input type="time" className="lex-input" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Grace Period (mins)</label>
            <input type="number" className="lex-input" value={form.gracePeriodMinutes} onChange={(e) => setForm({ ...form, gracePeriodMinutes: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Break Duration (mins)</label>
            <input type="number" className="lex-input" value={form.breakDurationMinutes} onChange={(e) => setForm({ ...form, breakDurationMinutes: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Branch (Optional)</label>
            <select className="lex-input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              <option value="">All Branches</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Weekly Off Days</label>
            <input className="lex-input" value={form.weeklyOffDays} onChange={(e) => setForm({ ...form, weeklyOffDays: e.target.value })} placeholder="SATURDAY,SUNDAY" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.overnight} onChange={(e) => setForm({ ...form, overnight: e.target.checked })} />
            Overnight shift (crosses midnight)
          </label>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.overtimeEnabled} onChange={(e) => setForm({ ...form, overtimeEnabled: e.target.checked })} />
            Enable overtime calculation
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="lex-btn-secondary">Cancel</button>
            <button type="submit" className="lex-btn-primary">Save Shift</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
