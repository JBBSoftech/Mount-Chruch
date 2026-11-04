'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../lib/api';
import Cookies from 'js-cookie';
import styles from '../styles/login1.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [checkedAuth, setCheckedAuth] = useState(false); // ← NEW

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      setCheckedAuth(true); // ← no token, safe to show form
      return;
    }
    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (data?.token) Cookies.set('token', data.token, { expires: 7 });
        if (data?.user) Cookies.set('user', JSON.stringify(data.user), { expires: 7 });
        if (data?.user?.role === 'SYSTEM_ADMIN') router.replace('/dashboard/system-admin');
        else router.replace('/dashboard');
      } catch {
        // token is invalid/expired — clear it and show the form
        Cookies.remove('token');
        Cookies.remove('user');
        setCheckedAuth(true); // ← safe to show form now
      }
    })();
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', form);
      Cookies.set('token', data.token, { expires: 7 });
      Cookies.set('user', JSON.stringify(data.user), { expires: 7 });
      try {
        const cid = data.user?.churchId;
        const uid = data.user?.id;
        if (cid) {
          localStorage.removeItem(`services_${cid}_${uid || 'user'}`);
          localStorage.removeItem(`services_${cid}`);
        }
      } catch { /* ignore */ }

      if (data.user.role === 'SYSTEM_ADMIN') {
        router.push('/dashboard/system-admin');
      } else {
        const allowed = Array.isArray(data.user.allowedServiceKeys)
          ? data.user.allowedServiceKeys
          : null;
        const shouldRedirect = data.user.role === 'ADMIN' && Array.isArray(allowed);
        if (shouldRedirect && allowed.length > 0) {
          const keyToRoute = {
            dashboard: '/dashboard',
            families: '/dashboard/families',
            members: '/dashboard/members',
            attendance: '/dashboard/attendance',
          };
          const firstCoreFeature = allowed.find(k => keyToRoute[k]);
          router.push(
            firstCoreFeature
              ? keyToRoute[firstCoreFeature]
              : `/dashboard/services/${allowed[0]}`
          );
        } else {
          router.push('/dashboard');
        }
      }
    } catch (err) {
      // ← clear stale cookies so useEffect never redirects away
      Cookies.remove('token');
      Cookies.remove('user');
      setError(err.response?.data?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Don't render the form until auth check is done — prevents flash/flicker
  if (!checkedAuth) return null;

  return (
    <div className={styles.loginContainer}>
      <div className={styles.loginCard}>

        {/* LEFT — Church image */}
        <div className={styles.loginLeftPanel}>
          <img
            src='./images/login.png'
            alt="Church"
            className={styles.loginImage}
          />
        </div>

        {/* RIGHT — Login form */}
        <div className={styles.loginRightPanel}>
          <h1 className={styles.loginTitle}>Login</h1>

          {error && (
            <div className={styles.loginError} role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.loginForm}>
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Email Id</label>
              <input
                type="email"
                value={form.email}
                required
                placeholder="Enter the Email Id"
                onChange={e => setForm(p => ({ ...p, email: e.target.value.toLowerCase() }))}
                className={styles.formInput}
              />
            </div>

            <div className={styles.formGroupLast}>
              <label className={styles.formLabel}>Password</label>
              <div className={styles.passwordWrapper}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  required
                  placeholder="Enter the Password"
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  className={styles.formInput}
                />
                <button
                  type="button"
                  className={styles.eyeButton}
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className={styles.loginButtonContainer}>
              <button
                type="submit"
                disabled={loading}
                className={`${styles.loginButton} ${loading ? styles.loginButtonDisabled : ''}`}
              >
                {loading ? 'Signing in…' : 'Login'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}