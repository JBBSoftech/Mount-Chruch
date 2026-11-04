'use client';
import Sidebar from '../../components/layout/Sidebar';
import Header from '../../components/layout/Header';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import api from '../../lib/api';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { PermissionProvider } from '../../context/permisiioncontext';

function PageContent({ children }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'SYSTEM_ADMIN';
  return <div className={`page-content${isSuperAdmin ? ' super-admin-ui' : ''}`}>{children}</div>;
}

function SessionSync({ children }) {
  const router = useRouter();
  const { setUser, user } = useAuth();

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      router.push('/');
      return;
    }

    let storedUser = null;
    try {
      const raw = Cookies.get('user');
      if (raw) storedUser = JSON.parse(raw);
    } catch {
      storedUser = null;
    }
    if (storedUser && !user) setUser(storedUser);

    const lastSync = sessionStorage.getItem('authMeSyncedAt');
    const recentlySynced = lastSync && Date.now() - Number(lastSync) < 120_000;
    if (recentlySynced && storedUser) return;

    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (data?.token) Cookies.set('token', data.token, { expires: 7 });
        if (data?.user) {
          Cookies.set('user', JSON.stringify(data.user), { expires: 7 });
          setUser(data.user);
          sessionStorage.setItem('authMeSyncedAt', String(Date.now()));
        }
      } catch (err) {
        if (err?.response?.status === 401) router.push('/');
      }
    })();
  }, [router, setUser, user]);

  return children;
}

export default function DashboardLayout({ children }) {
  return (
    <AuthProvider>
      <PermissionProvider>
        <SessionSync>
          <div className="layout">
            <Header />
            <div className="layout-body">
              <Sidebar />
              <main className="main">
                <PageContent>{children}</PageContent>
              </main>
            </div>
          </div>
        </SessionSync>
      </PermissionProvider>
    </AuthProvider>
  );
}