'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../lib/api';
import Cookies from 'js-cookie';
import styles from '../../styles/login2.module.css';
import Image from 'next/image';

export default function SecureLoginPage() {
  const router = useRouter();
  const [loginType, setLoginType] = useState('admin');
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ─── Route map shared between session-restore and post-login routing ──────
  const keyToRoute = {
    dashboard: '/dashboard',
    families: '/dashboard/families',
    members: '/dashboard/members',
    attendance: '/dashboard/attendance',
  };

  const resolveAdminRoute = (allowedServiceKeys) => {
    const allowed = Array.isArray(allowedServiceKeys) ? allowedServiceKeys : null;
    if (allowed && allowed.length > 0) {
      const firstCoreFeature = allowed.find((key) => keyToRoute[key]);
      return firstCoreFeature ? keyToRoute[firstCoreFeature] : `/dashboard/services/${allowed[0]}`;
    }
    return '/dashboard';
  };

  // ─── Restore existing session on mount ───────────────────────────────────
  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) return;

    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (data?.token) Cookies.set('token', data.token, { expires: 7 });
        if (data?.user) Cookies.set('user', JSON.stringify(data.user), { expires: 7 });

        const role = data?.user?.role;
        if (role === 'SYSTEM_ADMIN') {
          router.push('/dashboard/system-admin');
        } else if (role === 'SUPER_ADMIN') {
          router.push('/dashboard/admin');
        } else if (role === 'ADMIN') {
          router.push(resolveAdminRoute(data.user.allowedServiceKeys));
        } else {
          router.push('/dashboard');
        }
      } catch {
        // Invalid / expired session — stay on login page
      }
    })();
  }, [router]);

  // ─── Main login handler (no <form> tag → no browser-native submit) ────────
  const handleLogin = async () => {
    if (loading) return;

    if (!form.username.trim() || !form.password.trim()) {
      setError('Please enter your email and password.');
      return;
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = loginType === 'organization' ? '/auth/secure-login' : '/auth/login';
      const { data } = await api.post(endpoint, {
        email: form.username,
        password: form.password,
      });

      // Successful auth — clear error and persist session
      setError('');
      Cookies.set('token', data.token, { expires: 7 });
      Cookies.set('user', JSON.stringify(data.user), { expires: 7 });

      // Clear stale service cache for this user/church
      try {
        const cid = data.user?.churchId;
        const uid = data.user?.id;
        if (cid) {
          localStorage.removeItem(`services_${cid}_${uid || 'user'}`);
          localStorage.removeItem(`services_${cid}`);
        }
      } catch { /* ignore localStorage errors (e.g. private browsing) */ }

      const role = data.user?.role;

      if (loginType === 'organization') {
        if (role === 'SUPER_ADMIN') {
          router.push('/dashboard/admin');
        } else if (role === 'SYSTEM_ADMIN') {
          router.push('/dashboard/system-admin');
        } else {
          setError('Invalid credentials. Organization login requires a Super Administrator account.');
        }
      } else {
        // Admin login tab
        if (role === 'ADMIN') {
          router.push(resolveAdminRoute(data.user.allowedServiceKeys));
        } else {
          setError('Invalid login type for admin access.');
        }
      }
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || 'Invalid email or password. Please try again.';
      const errorStatus = err.response?.status;

      // Specific message when a church has been disabled by a system admin
      const isChurchDisabled =
        (errorMessage.toLowerCase().includes('disabled') ||
          errorMessage.toLowerCase().includes('inactive') ||
          errorMessage.toLowerCase().includes('church') ||
          errorStatus === 403) &&
        loginType === 'organization';

      setError(
        isChurchDisabled
          ? 'System admin disabled your church. Contact the super admin.'
          : errorMessage
      );
    } finally {
      setLoading(false);
    }
  };

  // ─── Allow Enter key in either input to trigger login ────────────────────
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleLogin();
  };

  // ─── Clear error as soon as the user starts correcting their input ────────
  const handleUsernameChange = (e) => {
    if (error) setError('');
    const value = e.target.value;
    setForm((p) => ({ ...p, username: value.length > 50 ? value.slice(0, 50) : value }));
  };

  const handlePasswordChange = (e) => {
    if (error) setError('');
    setForm((p) => ({ ...p, password: e.target.value }));
  };

  // ─── Tab switch also clears any stale error ───────────────────────────────
  const handleTabChange = (type) => {
    setError('');
    setLoginType(type);
  };

  // ─── Eye icon SVGs ────────────────────────────────────────────────────────
  const EyeIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );

  const EyeOffIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className={styles.page}>
      {/* Header — three logos */}
      <div className={styles.header}>
        <div className={styles.logoItem}>
          <Image
            src="/images/old-logo2.png"
            alt="Mount Church Logo"
            width={140}
            height={80}
            className={styles.logoImg}
            priority
          />
        </div>
        <div className={styles.logoItem}>
          <Image
            src="/images/old-logo1.png"
            alt="KG Logo"
            width={140}
            height={80}
            className={styles.logoImg}
            priority
          />
        </div>
        <div className={styles.logoItem}>
          <Image
            src="/images/old-logo3.png"
            alt="Revival Logo"
            width={140}
            height={80}
            className={styles.logoImg}
            priority
          />
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.mainContent}>
        {/* Left Panel — Church Image */}
        <div className={styles.leftPanel}>
          <div className={styles.churchImageBox}>
            <Image
              src="/images/login1.png"
              alt="Mount Church Building"
              width={396}
              height={274}
              className={styles.churchImage}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          </div>
        </div>

        {/* Right Panel — Login Form */}
        <div className={styles.rightPanel}>
          {/* Tab Toggle */}
          <div className={styles.tabBar}>
            <button
              type="button"
              className={`${styles.tab} ${loginType === 'admin' ? styles.tabActive : styles.tabInactive}`}
              onClick={() => handleTabChange('admin')}
            >
              Admin Login
            </button>
            <button
              type="button"
              className={`${styles.tab} ${loginType === 'organization' ? styles.tabActive : styles.tabInactive}`}
              onClick={() => handleTabChange('organization')}
            >
              Organizar Login
            </button>
          </div>

          {/* Error box — only rendered when there is a message */}
          {error && (
            <div className={styles.errorBox} role="alert" aria-live="assertive">
              {error}
            </div>
          )}

          {/* Plain div — NO <form> tag to prevent any browser-native page reload */}
          <div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Username</label>
              <input
                type="text"
                className={styles.input}
                value={form.username}
                onChange={handleUsernameChange}
                onKeyDown={handleKeyDown}
                autoComplete="username"
                maxLength={50}
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={styles.input}
                  value={form.password}
                  onChange={handlePasswordChange}
                  onKeyDown={handleKeyDown}
                  autoComplete="current-password"
                  style={{ paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    color: '#888',
                    lineHeight: 0,
                  }}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <button
              type="button"
              className={styles.loginBtn}
              onClick={handleLogin}
              disabled={loading}
            >
              {loading ? 'Authenticating…' : 'Login'}
            </button>
          </div>

          <div className={styles.footerLink}>
            <a href="/terms" className={styles.termsLink}>Terms and Conditions</a>
          </div>
        </div>
      </div>
    </div>
  );
}