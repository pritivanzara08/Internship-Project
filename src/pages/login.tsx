import AuthShell from '@/components/auth/AuthShell';
import { useAuth } from '@/context/AuthContext';
import styles from '@/styles/Auth.module.css';
import Link from 'next/link';
import { useRouter } from 'next/router';
import React, { useState } from 'react';

const Login: React.FC = () => {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const rawRedirect = typeof router.query.redirect === 'string' ? router.query.redirect : '';
  const safeRedirect =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      await router.push(safeRedirect);
    } catch {
      setError('Login failed. Check your email and password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <h1>Welcome back</h1>
      <p className={styles.hint}>Log in to continue shopping.</p>
      {error && <p className={styles.error} role="alert">{error}</p>}

      <form onSubmit={handleLogin} className={styles.form}>
        <label className={styles.field}>
          Email
          <input type="email" autoComplete="email" value={email}
            onChange={e => setEmail(e.target.value)} required />
        </label>
        <label className={styles.field}>
          Password
          <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password}
            onChange={e => setPassword(e.target.value)} required />
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={showPassword} onChange={e => setShowPassword(e.target.checked)} />
          Show password
        </label>
        <button type="submit" className={styles.button} disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className={styles.footer}>
        New here?{' '}
        <Link href={safeRedirect !== '/' ? `/signup?redirect=${encodeURIComponent(safeRedirect)}` : '/signup'}>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
};

export default Login;
