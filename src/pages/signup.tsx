import AuthShell from '@/components/auth/AuthShell';
import styles from '@/styles/Auth.module.css';
import { sendOtp, verifyOtp } from '@/utils/otpApi';
import Link from 'next/link';
import { useRouter } from 'next/router';
import React, { useState } from 'react';

const Signup: React.FC = () => {
  const router = useRouter();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' });
  const [contactNo, setContactNo] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp' | 'details'>('phone');
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // one handler for the whole flow, so Enter works on every step
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (step === 'phone' && !/^\d{10}$/.test(contactNo)) return setError('Enter a 10-digit mobile number.');
    if (step === 'details') {
      if (form.password.length < 8) return setError('Use at least 8 characters for your password.');
      if (form.password !== form.confirm) return setError('The passwords do not match.');
      if (!agreed) return setError('Accept the terms and conditions to continue.');
    }

    setBusy(true);
    try {
      if (step === 'phone') {
        await sendOtp(contactNo);
        setStep('otp');
      } else if (step === 'otp') {
        await verifyOtp(contactNo, otp);
        setStep('details');
      } else {
        const { confirm, ...details } = form;
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...details, contactNo }),
        });
        if (!res.ok) throw new Error((await res.json()).message || 'Signup failed');
        const rawRedirect = typeof router.query.redirect === 'string' ? router.query.redirect : '';
        const safeRedirect =
          rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '';
        await router.push(safeRedirect ? `/login?redirect=${encodeURIComponent(safeRedirect)}` : '/login');
      }
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const field = (name: keyof typeof form, label: string, type: string, autoComplete: string) => (
    <label className={styles.field}>
      {label}
      <input type={type} value={form[name]} autoComplete={autoComplete} required
        onChange={e => setForm({ ...form, [name]: e.target.value })} />
    </label>
  );

  const passwordType = showPassword ? 'text' : 'password';
  const action = { phone: 'Send OTP', otp: 'Verify OTP', details: 'Create account' }[step];

  return (
    <AuthShell>
        <h1>Create your account</h1>
        <p className={styles.hint}>
          {step === 'phone' && 'We will send a one-time code to your phone.'}
          {step === 'otp' && `Enter the 6-digit code sent to ${contactNo}.`}
          {step === 'details' && 'Phone verified. Tell us about yourself.'}
        </p>
        <ol className={styles.steps}>
          <li className={styles.active}>Verify phone</li>
          <li className={step === 'details' ? styles.active : ''}>Your details</li>
        </ol>
        {error && <p className={styles.error} role="alert">{error}</p>}

        <form onSubmit={handleSubmit} className={styles.form}>
          {step === 'phone' && (
            <label className={styles.field}>
              Mobile number
              <input type="tel" inputMode="numeric" autoComplete="tel-national" value={contactNo}
                onChange={e => setContactNo(e.target.value.replace(/\D/g, '').slice(0, 10))} required />
            </label>
          )}
          {step === 'otp' && (
            <label className={styles.field}>
              One-time code
              <input inputMode="numeric" autoComplete="one-time-code" value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} required />
            </label>
          )}
          {step === 'details' && (
            <>
              <div className={styles.row}>
                {field('firstName', 'First name', 'text', 'given-name')}
                {field('lastName', 'Last name', 'text', 'family-name')}
              </div>
              {field('email', 'Email', 'email', 'email')}
              {field('password', 'Password (8+ characters)', passwordType, 'new-password')}
              {field('confirm', 'Confirm password', passwordType, 'new-password')}
              <label className={styles.check}>
                <input type="checkbox" checked={showPassword} onChange={e => setShowPassword(e.target.checked)} />
                Show passwords
              </label>
              <label className={styles.check}>
                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
                <span>I agree to the <Link href="/terms">terms and conditions</Link></span>
              </label>
            </>
          )}
          <button type="submit" className={styles.button} disabled={busy}>
            {busy ? 'Please wait…' : action}
          </button>
          {step === 'otp' && (
            <button type="button" className={styles.link} onClick={() => { setStep('phone'); setOtp(''); setError(''); }}>
              Change number or resend code
            </button>
          )}
        </form>

        <p className={styles.footer}>Already have an account? <Link href="/login">Log in</Link></p>
    </AuthShell>
  );
};

export default Signup;
