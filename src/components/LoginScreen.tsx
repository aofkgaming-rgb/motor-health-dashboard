import React, { useEffect, useId, useState } from 'react';
import { ArrowRight, Eye, KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react';
import type { AuthUser } from '../types';

interface LoginScreenProps {
  onLoginSuccess: (user: AuthUser) => void;
  /** Why the user is back here, e.g. "You were signed out by the admin." */
  notice?: string | null;
}

type Account = { id: string; name: string; role: string };

const WAKE_HINT = 'Cannot reach the server. If the site was idle it may be waking up. Wait 30–60 s and try again.';

/** Thin rotating rings: the motor's revolutions, drawn as light. Decorative only. */
function RotorField() {
  return (
    <div className="ether-field" aria-hidden="true">
      <div className="ether-glow ether-glow-a" />
      <div className="ether-glow ether-glow-b" />
      <div className="ether-glow ether-glow-c" />
      <svg className="ether-rings" viewBox="0 0 800 800">
        <g fill="none" stroke="currentColor">
          <circle cx="400" cy="400" r="160" strokeWidth="1" opacity="0.55" />
          <circle cx="400" cy="400" r="240" strokeWidth="1" opacity="0.4" strokeDasharray="2 10" />
          <circle cx="400" cy="400" r="320" strokeWidth="1" opacity="0.3" />
          <circle cx="400" cy="400" r="390" strokeWidth="1" opacity="0.2" strokeDasharray="1 14" />
        </g>
        <circle cx="400" cy="160" r="4" fill="currentColor" opacity="0.6" />
        <circle cx="720" cy="400" r="3" fill="currentColor" opacity="0.45" />
      </svg>
    </div>
  );
}

function BrandMark() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" strokeOpacity="0.35" />
      <circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="20" cy="8" r="2.4" fill="currentColor" />
      <circle cx="20" cy="20" r="3" fill="currentColor" />
    </svg>
  );
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, notice }) => {
  // The server lists accounts (the admin can hide this list) and the admin's contact e-mail.
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contact, setContact] = useState('');
  const [site, setSite] = useState({ plantName: '', station: '' });
  const [identityId, setIdentityId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [busy, setBusy] = useState<null | 'signin' | 'guest'>(null);
  const [error, setError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);
  const errId = useId();

  useEffect(() => {
    fetch('/api/auth/accounts')
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: any) => d)
      .then((d) => {
        setAccounts(d.accounts || []);
        setContact(d.contactEmail || '');
        setSite({ plantName: d.plantName || '', station: d.station || '' });
      })
      .catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identityId.trim() || !password) {
      setError('Enter your user ID and password to continue.');
      return;
    }
    setBusy('signin');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: identityId.trim().toUpperCase(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        setError(data.error || 'That user ID and password do not match. Check both and try again.');
        return;
      }
      (rememberMe ? localStorage : sessionStorage).setItem('motor_auth_token', data.user.token);
      onLoginSuccess(data.user);
    } catch {
      setError(WAKE_HINT);
    } finally {
      setBusy(null);
    }
  };

  const guest = async () => {
    setError(null);
    setBusy('guest');
    try {
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        setError(data.error || 'Guest viewing is switched off right now. Ask the admin for an account.');
        return;
      }
      sessionStorage.setItem('motor_auth_token', data.user.token);
      onLoginSuccess(data.user);
    } catch {
      setError(WAKE_HINT);
    } finally {
      setBusy(null);
    }
  };

  const caps = (e: React.KeyboardEvent) => setCapsOn(e.getModifierState?.('CapsLock') ?? false);
  const invalid = !!error;

  return (
    <div className="ether-page">
      <RotorField />

      <main className="ether-main">
        <header className="flex items-center gap-3 mb-7 text-[var(--accent-ink)]">
          <BrandMark />
          <div>
            <h1 className="text-[22px] leading-tight font-semibold tracking-tight text-[var(--text)]">Motor Health Monitor</h1>
            <p className="text-[13px] text-[var(--text-2)]">{site.station || 'Edge AI condition monitoring'}</p>
          </div>
        </header>

        {notice && (
          <p role="status" className="mb-4 text-[13px] rounded-lg px-3.5 py-2.5 bg-[var(--warn-soft)] text-[var(--warn-ink)]">
            {notice}
          </p>
        )}

        <section className="ether-card" aria-labelledby="signin-title">
          <h2 id="signin-title" className="text-[17px] font-semibold text-[var(--text)]">
            Sign in
          </h2>
          <p className="text-[13px] text-[var(--text-2)] mt-0.5 mb-5">Use the user ID the admin gave you.</p>

          <form onSubmit={submit} noValidate className="space-y-4">
            <div>
              <label htmlFor="uid" className="ether-label">
                User ID
              </label>
              <div className="ether-input">
                <UserRound size={16} aria-hidden="true" />
                <input
                  id="uid"
                  className="num uppercase placeholder:normal-case"
                  autoComplete="username"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="e.g. ENG-101"
                  value={identityId}
                  aria-invalid={invalid}
                  aria-describedby={error ? errId : undefined}
                  onChange={(e) => {
                    setIdentityId(e.target.value);
                    setError(null);
                  }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="pw" className="ether-label">
                Password
              </label>
              <div className="ether-input">
                <KeyRound size={16} aria-hidden="true" />
                <input
                  id="pw"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  aria-invalid={invalid}
                  aria-describedby={[error ? errId : '', capsOn ? 'caps-note' : ''].filter(Boolean).join(' ') || undefined}
                  onKeyDown={caps}
                  onKeyUp={caps}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                />
                <button
                  type="button"
                  className="ether-show"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                  aria-controls="pw"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {capsOn && (
                <p id="caps-note" className="mt-1.5 text-[12px] text-[var(--warn-ink)]">
                  Caps Lock is on.
                </p>
              )}
            </div>

            <label className="flex items-center gap-2.5 text-[13px] text-[var(--text-2)] cursor-pointer select-none">
              <input type="checkbox" className="w-4 h-4 accent-[var(--accent)]" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Keep me signed in on this computer
            </label>

            {error && (
              <p id={errId} role="alert" className="text-[13px] text-[#9b2222] bg-[var(--crit-soft)] rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button type="submit" className="ether-primary" disabled={!!busy}>
              {busy === 'signin' ? 'Signing in…' : 'Sign in'}
            </button>

            <p className="flex items-center gap-2 text-[12.5px] text-[var(--text-2)]">
              <ShieldCheck size={15} aria-hidden="true" className="text-[var(--accent-ink)] shrink-0" />
              Authorised users only. Every sign-in is recorded in the audit log.
            </p>
          </form>

          <div className="ether-divider" role="separator">
            <span>Just want to look?</span>
          </div>

          <button type="button" className="ether-secondary" onClick={guest} disabled={!!busy}>
            <Eye size={16} aria-hidden="true" />
            {busy === 'guest' ? 'Opening…' : 'View as guest'}
            <ArrowRight size={15} aria-hidden="true" className="ml-auto" />
          </button>
          <p className="text-[12.5px] text-[var(--text-2)] mt-2 text-center">Read-only. No account needed.</p>
        </section>

        {accounts.length > 0 && (
          <details className="ether-accounts">
            <summary>Choose an account</summary>
            <ul>
              {accounts.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    aria-pressed={identityId.toUpperCase() === a.id}
                    onClick={() => {
                      setIdentityId(a.id);
                      setPassword('');
                      setError(null);
                      document.getElementById('pw')?.focus();
                    }}
                  >
                    <span className="font-medium text-[var(--text)]">
                      {a.name}
                      {a.name !== a.role && <span className="font-normal text-[var(--text-2)]"> · {a.role}</span>}
                    </span>
                    <span className="num text-[12.5px] text-[var(--text-2)]">{a.id}</span>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}

        {contact && (
          <aside className="ether-contact" aria-label="Contact the admin">
            <Mail size={16} aria-hidden="true" className="text-[var(--accent-ink)] shrink-0 mt-0.5" />
            <p>
              Need an account, a password reset or anything else?{' '}
              <a href={`mailto:${contact}?subject=${encodeURIComponent('MHM dashboard')}`}>{contact}</a>
            </p>
          </aside>
        )}

        <footer className="mt-8 text-center text-[12px] text-[var(--text-2)]">{site.plantName}</footer>
      </main>
    </div>
  );
};
