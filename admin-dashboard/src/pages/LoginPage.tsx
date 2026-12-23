import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, extractErrorMessage } from '../lib/api';
import { LexPunchLogo } from '../components/LexPunchLogo';
import { AlertBanner } from '../components/UiPrimitives';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        navigate('/overview');
      } else {
        await api.post('/auth/forgot-password', { email: email.trim() });
        setSuccess('If an account matches this email, password reset instructions have been issued.');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7FA] px-4 py-12 dark:bg-[#17151D]">
      <div className="w-full max-w-md">
        <div className="lex-card overflow-hidden">
          <div className="bg-gradient-to-r from-[#651A8A] via-[#AB2CB3] to-[#D946EF] px-8 py-6 text-white">
            <div className="flex items-center gap-3">
              <img src={`${import.meta.env.BASE_URL}lexpunch-logo.png`} alt="LexPunch" className="h-12 w-12 rounded-2xl bg-white/10 object-cover p-0.5 shadow" />
              <div>
                <h1 className="font-heading text-2xl font-bold tracking-tight">LexPunch Admin</h1>
                <p className="text-xs text-purple-100">Smart Attendance. Verified Presence.</p>
              </div>
            </div>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="p-8">
            <h2 className="font-heading text-lg font-semibold text-[#17151D] dark:text-[#F8F7FA]">
              {mode === 'login' ? 'Sign in to workspace' : 'Reset your password'}
            </h2>
            <p className="mb-6 mt-1 text-xs text-slate-500 dark:text-slate-400">
              {mode === 'login'
                ? 'Authorized Super Admins, Company Admins, HR & Department Managers.'
                : 'Enter your registered email to receive a password reset token.'}
            </p>

            <AlertBanner type="error" message={error} onClose={() => setError('')} />
            <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@company.com"
                    className="lex-input pl-10"
                  />
                </div>
              </div>

              {mode === 'login' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="lex-input pl-10"
                    />
                  </div>
                </div>
              )}

              <button type="submit" disabled={busy} className="lex-btn-primary w-full py-3">
                {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Send Reset Instructions'}
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'forgot' : 'login');
                  setError('');
                  setSuccess('');
                }}
                className="inline-flex items-center gap-1.5 font-medium text-[#AB2CB3] hover:underline"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {mode === 'login' ? 'Forgot password?' : 'Back to login'}
              </button>
              <span className="text-slate-400">LexionTech Solution</span>
            </div>
          </form>
        </div>
        <div className="mt-6 flex justify-center">
          <LexPunchLogo />
        </div>
      </div>
    </div>
  );
}
