import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope, Branch, Department, PageResult } from '../types';
import { AlertBanner, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/UiPrimitives';

export function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);

  const [form, setForm] = useState({ name: '', code: '', branchId: '', description: '', active: true });

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, bRes] = await Promise.all([
        api.get<ApiEnvelope<PageResult<Department>>>('/departments?page=0&size=50'),
        api.get<ApiEnvelope<PageResult<Branch>>>('/branches?page=0&size=50'),
      ]);
      setDepartments(dRes.data.data.items);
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
    setError('');
    try {
      const payload = { ...form, branchId: form.branchId || null };
      if (editing) {
        await api.put(`/departments/${editing.id}`, payload);
        setSuccess('Department updated.');
      } else {
        await api.post('/departments', payload);
        setSuccess('Department created.');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/departments/${id}`);
      setSuccess('Department removed.');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Departments"
        subtitle="Organize teams across branches and assign department heads."
        actions={
          <button
            onClick={() => {
              setEditing(null);
              setForm({ name: '', code: '', branchId: '', description: '', active: true });
              setModalOpen(true);
            }}
            className="lex-btn-primary"
          >
            <Plus className="h-4 w-4" />
            <span>Add Department</span>
          </button>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? <LoadingState /> : departments.length === 0 ? (
        <EmptyState title="No departments yet" description="Create departments like Engineering, Sales, Operations, or HR." />
      ) : (
        <div className="lex-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Department</th>
                <th className="px-6 py-3">Code</th>
                <th className="px-6 py-3">Branch</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {departments.map((d) => (
                <tr key={d.id}>
                  <td className="px-6 py-4">
                    <div className="font-semibold">{d.name}</div>
                    {d.description && <div className="text-xs text-slate-400">{d.description}</div>}
                  </td>
                  <td className="px-6 py-4 font-mono text-xs">{d.code}</td>
                  <td className="px-6 py-4 text-slate-500">
                    {branches.find((b) => b.id === d.branchId)?.name || 'All Branches'}
                  </td>
                  <td className="px-6 py-4"><StatusBadge status={d.active ? 'ACTIVE' : 'SUSPENDED'} /></td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => {
                          setEditing(d);
                          setForm({ name: d.name, code: d.code, branchId: d.branchId || '', description: d.description || '', active: d.active });
                          setModalOpen(true);
                        }}
                        className="lex-btn-secondary py-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => void remove(d.id)} className="lex-btn-secondary py-1.5 text-xs text-rose-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Edit Department' : 'Create Department'} onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => void save(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Department Name</label>
              <input className="lex-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Code</label>
              <input className="lex-input" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Branch (Optional)</label>
            <select className="lex-input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              <option value="">All Branches</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Description</label>
            <textarea className="lex-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="lex-btn-secondary">Cancel</button>
            <button type="submit" className="lex-btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
