'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../lib/api';
import Cookies from 'js-cookie';
import styles from '../../styles/secure.module.css';

export default function SecureLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) return;

    // If already logged in, validate session and redirect away from login page
    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (data?.token) Cookies.set('token', data.token, { expires: 7 });
        if (data?.user) Cookies.set('user', JSON.stringify(data.user), { expires: 7 });

        if (data?.user?.role === 'SYSTEM_ADMIN') {
          router.replace('/dashboard/admin');
        } else {
          router.replace('/dashboard');
        }
      } catch {
        // If invalid, interceptor will clear cookies and keep user on login page.
      }
    })();
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!form.email.trim() || !form.password.trim()) {
      setError('Please enter your email and password.');
      return;
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true); setError('');
    try {
      // Use the hidden secure-login endpoint
      const { data } = await api.post('/auth/secure-login', form);
      Cookies.set('token', data.token, { expires: 7 });
      Cookies.set('user', JSON.stringify(data.user), { expires: 7 });
      
      // Redirect System Admin directly to admin management
      if (data.user.role === 'SYSTEM_ADMIN') {
        router.push('/dashboard/admin');
      } else {
        // For other roles, redirect to first allowed feature/service
        const allowed = Array.isArray(data.user.allowedServiceKeys) ? data.user.allowedServiceKeys : null;
        const shouldRedirect = data.user.role === 'ADMIN' && Array.isArray(allowed);

        if (shouldRedirect && allowed.length > 0) {
          // Map allowed keys to their routes
          const keyToRoute = {
            'dashboard': '/dashboard',
            'families': '/dashboard/families',
            'members': '/dashboard/members',
            'attendance': '/dashboard/attendance',
          };

          // Find first allowed core feature
          const firstCoreFeature = allowed.find(key => keyToRoute[key]);
          if (firstCoreFeature) {
            router.push(keyToRoute[firstCoreFeature]);
          } else {
            // If no core features, try to find first service
            const firstService = allowed[0];
            router.push(`/dashboard/services/${firstService}`);
          }
        } else {
          // Default to dashboard for SUPER_ADMIN or if no allowedServiceKeys
          router.push('/dashboard');
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.icon}>🔐</div>
          <h1 className={styles.title}>Secure Access</h1>
          <p className={styles.subtitle}>Enter your credentials</p>
        </div>
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className={`form-group ${styles.formGroup}`}>
            <label>Email</label>
            <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="admin@church.com" required />
          </div>
          <div className={`form-group ${styles.formGroupLarge}`}>
            <label>Password</label>
            <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="••••••••" required />
          </div>
          <button type="submit" className={`btn btn-primary ${styles.submitButton}`} disabled={loading}>
            {loading ? 'Authenticating…' : 'Access System'}
          </button>
        </form>
        <div className={styles.footer}>
          <button 
            type="button" 
            onClick={() => router.push('/')} 
            className={styles.backButton}
          >
            ← Back to main login
          </button>
        </div>
      </div>
    </div>
  );
}