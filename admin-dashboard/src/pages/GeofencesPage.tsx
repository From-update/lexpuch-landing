import React, { useEffect, useState } from 'react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope, Branch, Geofence, PageResult } from '../types';
import { AlertBanner, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/UiPrimitives';

export function GeofencesPage() {
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Geofence | null>(null);

  const [form, setForm] = useState({
    branchId: '', name: '', latitude: '12.9716', longitude: '77.5946',
    radiusMeters: 150, maxAccuracyMeters: 100, strictEnforcement: true, allowExceptionRequest: true, active: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [gRes, bRes] = await Promise.all([
        api.get<ApiEnvelope<PageResult<Geofence>>>('/geofences?page=0&size=50'),
        api.get<ApiEnvelope<PageResult<Branch>>>('/branches?page=0&size=50'),
      ]);
      setGeofences(gRes.data.data.items);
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
      const payload = { ...form, latitude: Number(form.latitude), longitude: Number(form.longitude) };
      if (editing) {
        await api.put(`/geofences/${editing.id}`, payload);
        setSuccess('Geofence updated.');
      } else {
        await api.post('/geofences', payload);
        setSuccess('Geofence created.');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/geofences/${id}`);
      setSuccess('Geofence deleted.');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Office Geofences"
        subtitle="Configure workplace GPS coordinates, allowed check-in radii, and exception approval rules."
        actions={
          <button
            onClick={() => {
              setEditing(null);
              setForm({
                branchId: branches[0]?.id || '', name: '', latitude: '12.9716', longitude: '77.5946',
                radiusMeters: 150, maxAccuracyMeters: 100, strictEnforcement: true, allowExceptionRequest: true, active: true,
              });
              setModalOpen(true);
            }}
            className="lex-btn-primary"
          >
            <Plus className="h-4 w-4" />
            <span>Add Geofence</span>
          </button>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? <LoadingState /> : geofences.length === 0 ? (
        <EmptyState title="No geofences defined" description="Add an office coordinate boundary for GPS attendance validation." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {geofences.map((g) => (
            <div key={g.id} className="lex-card p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[#AB2CB3] dark:bg-purple-950/60">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-semibold">{g.name}</h3>
                    <p className="text-xs text-slate-400">{g.branchName}</p>
                  </div>
                </div>
                <StatusBadge status={g.active ? 'ACTIVE' : 'SUSPENDED'} />
              </div>

              <div className="mt-4 space-y-1.5 rounded-xl bg-[#F8F7FA] p-3 text-xs dark:bg-white/5">
                <div className="flex justify-between"><span>Coordinates:</span><span className="font-mono">{g.latitude}, {g.longitude}</span></div>
                <div className="flex justify-between"><span>Allowed Radius:</span><strong>{g.radiusMeters} m</strong></div>
                <div className="flex justify-between"><span>Max GPS Accuracy:</span><span>{g.maxAccuracyMeters} m</span></div>
                <div className="flex justify-between"><span>Exception Requests:</span><span>{g.allowExceptionRequest ? 'Allowed' : 'Blocked'}</span></div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => {
                    setEditing(g);
                    setForm({
                      branchId: g.branchId, name: g.name, latitude: String(g.latitude), longitude: String(g.longitude),
                      radiusMeters: g.radiusMeters, maxAccuracyMeters: g.maxAccuracyMeters,
                      strictEnforcement: g.strictEnforcement, allowExceptionRequest: g.allowExceptionRequest, active: g.active,
                    });
                    setModalOpen(true);
                  }}
                  className="lex-btn-secondary flex-1 py-2 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button onClick={() => void remove(g.id)} className="lex-btn-secondary py-2 text-xs text-rose-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Edit Geofence' : 'Add Office Geofence'} onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => void save(e)} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Branch</label>
            <select className="lex-input" required value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              <option value="">Select Branch</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Geofence Name</label>
            <input className="lex-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Bengaluru HQ Perimeter" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Latitude</label>
            <input type="number" step="any" className="lex-input" required value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Longitude</label>
            <input type="number" step="any" className="lex-input" required value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Allowed Radius (Meters)</label>
            <input type="number" min={10} max={50000} className="lex-input" required value={form.radiusMeters} onChange={(e) => setForm({ ...form, radiusMeters: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Max GPS Accuracy (Meters)</label>
            <input type="number" min={5} max={2000} className="lex-input" required value={form.maxAccuracyMeters} onChange={(e) => setForm({ ...form, maxAccuracyMeters: Number(e.target.value) })} />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.strictEnforcement} onChange={(e) => setForm({ ...form, strictEnforcement: e.target.checked })} /> Strict radius enforcement
          </label>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.allowExceptionRequest} onChange={(e) => setForm({ ...form, allowExceptionRequest: e.target.checked })} /> Allow exception request
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="lex-btn-secondary">Cancel</button>
            <button type="submit" className="lex-btn-primary">Save Geofence</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
