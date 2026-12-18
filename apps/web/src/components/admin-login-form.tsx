'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

interface LoginResponse {
  user?: { id: string; email: string; role: string; isDemo: boolean };
  error?: { message?: string | string[] };
}

function errorMessage(payload: LoginResponse | null): string {
  const message = payload?.error?.message;
  if (Array.isArray(message)) return message.join(' ');
  return message || 'ورود انجام نشد. ایمیل و گذرواژه را بررسی کنید.';
}

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('catalog@example.test');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/v1/admin/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json() as LoginResponse;
      if (!response.ok || !payload.user) {
        setMessage(errorMessage(payload));
        return;
      }
      router.replace('/admin/catalog');
      router.refresh();
    } catch {
      setMessage('API در دسترس نیست. سرویس محلی را بررسی کنید.');
    } finally {
      setBusy(false);
    }
  }

  return <form className="admin-login-form" onSubmit={submit}>
    <label className="field"><span>ایمیل مدیر نمونه</span><input autoComplete="username" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
    <label className="field"><span>گذرواژه</span><input autoComplete="current-password" type="password" required minLength={12} maxLength={200} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
    {message ? <p className="form-error" role="alert">{message}</p> : null}
    <button className="button button-primary full-button" type="submit" disabled={busy}>{busy ? 'در حال ورود…' : 'ورود به پنل نمونه'}</button>
  </form>;
}
