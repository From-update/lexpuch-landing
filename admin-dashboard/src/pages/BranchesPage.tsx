import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope, Branch, PageResult } from '../types';
import { AlertBanner, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/UiPrimitives';

export function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState<Branch | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '', code: '', address: '', city: '', state: '', country: 'India',
    timezone: 'Asia/Kolkata', latitude: '', longitude: '', headquarters: false, active: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiEnvelope<PageResult<Branch>>>('/branches?page=0&size=50');
      setBranches(res.data.data.items);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', code: '', address: '', city: '', state: '', country: 'India', timezone: 'Asia/Kolkata', latitude: '', longitude: '', headquarters: false, active: true });
    setModalOpen(true);
  };

  const openEdit = (b: Branch) => {
    setEditing(b);
    setForm({
      name: b.name, code: b.code, address: b.address || '', city: b.city || '', state: b.state || '',
      country: b.country || 'India', timezone: b.timezone || 'Asia/Kolkata',
      latitude: b.latitude != null ? String(b.latitude) : '',
      longitude: b.longitude != null ? String(b.longitude) : '',
      headquarters: b.headquarters, active: b.active,
    });
    setModalOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        ...form,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
      };
      if (editing) {
        await api.put(`/branches/${editing.id}`, payload);
        setSuccess('Branch updated.');
      } else {
        await api.post('/branches', payload);
        setSuccess('Branch created.');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/branches/${id}`);
      setSuccess('Branch deactivated.');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Branches & Offices"
        subtitle="Manage physical workplace locations, coordinates, and regional timezones."
        actions={
          <button onClick={openNew} className="lex-btn-primary">
            <Plus className="h-4 w-4" />
            <span>Add Branch</span>
          </button>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? <LoadingState /> : branches.length === 0 ? (
        <EmptyState title="No branches configured" description="Create your first office branch." />
      ) : (
        <div className="lex-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Branch</th>
                <th className="px-6 py-3">Code</th>
                <th className="px-6 py-3">Location</th>
                <th className="px-6 py-3">Coordinates</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {branches.map((b) => (
                <tr key={b.id}>
                  <td className="px-6 py-4 font-semibold">
                    {b.name} {b.headquarters && <span className="ml-2 rounded bg-purple-100 px-2 py-0.5 text-[10px] text-[#651A8A]">HQ</span>}
                  </td>
                  <td className="px-6 py-4 font-mono text-xs">{b.code}</td>
                  <td className="px-6 py-4 text-slate-500">{[b.city, b.state, b.country].filter(Boolean).join(', ') || '-'}</td>
                  <td className="px-6 py-4 font-mono text-xs">{b.latitude && b.longitude ? `${b.latitude}, ${b.longitude}` : '-'}</td>
                  <td className="px-6 py-4"><StatusBadge status={b.active ? 'ACTIVE' : 'SUSPENDED'} /></td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-2">
                      <button onClick={() => openEdit(b)} className="lex-btn-secondary py-1.5 text-xs"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => void remove(b.id)} className="lex-btn-secondary py-1.5 text-xs text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Edit Branch' : 'Add Branch'} onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => void save(e)} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Branch Name</label>
            <input className="lex-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Code</label>
            <input className="lex-input" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">City</label>
            <input className="lex-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">State</label>
            <input className="lex-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Latitude</label>
            <input type="number" step="any" className="lex-input" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="12.9716" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Longitude</label>
            <input type="number" step="any" className="lex-input" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="77.5946" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Address</label>
            <input className="lex-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.headquarters} onChange={(e) => setForm({ ...form, headquarters: e.target.checked })} />
            Headquarters Branch
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="lex-btn-secondary">Cancel</button>
            <button type="submit" className="lex-btn-primary">Save Branch</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
