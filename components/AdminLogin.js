'use client';
import { useState } from 'react';
import { api } from '@/lib/shared';

export default function AdminLogin() {
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); const f = event.currentTarget;
    try { await api('/api/auth', 'POST', { u: f.u.value, p: f.p.value }); window.location.assign('/admin'); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  return <main className="min-h-screen bg-fk grid place-items-center p-4"><form onSubmit={submit} className="card p-8 w-full max-w-sm"><h1 className="hd text-3xl text-center">Admin sign in</h1><p className="text-sm text-gray-500 text-center mt-2">Enter your admin username and password.</p><input name="u" className="in mt-5" placeholder="Username" autoComplete="username" required /><input name="p" type="password" className="in mt-3" placeholder="Password" autoComplete="current-password" required />{error && <p className="text-fr text-sm mt-3">{error}</p>}<button className="btn w-full mt-5" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button><a href="/" className="block text-center text-sm mt-3 text-gray-500">Back to website</a></form></main>;
}
