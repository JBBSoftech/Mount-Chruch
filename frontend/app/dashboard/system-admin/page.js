'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import SystemAdminExecutiveCharts from '../../../components/dashboard/SystemAdminExecutiveCharts';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import 'bootstrap-icons/font/bootstrap-icons.css';

export default function SystemAdminDashboardPage() {
  const auth = useAuth();
  const user = auth?.user;
  const [stats, setStats] = useState({
    totalChurches: 0,
    superAdmins: 0,
    admins: 0,
    totalLocations: 0,
    newChurchesThisMonth: 0,
  });
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);
  const [chartsLoading, setChartsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get('/admin/system-dashboard/stats');
        if (!mounted) return;
        setStats({
          totalChurches: res.data?.totalChurches ?? 0,
          superAdmins: res.data?.superAdmins ?? 0,
          admins: res.data?.admins ?? 0,
          totalLocations: res.data?.totalLocations ?? 0,
          newChurchesThisMonth: res.data?.newChurchesThisMonth ?? 0,
        });
      } catch {
        if (!mounted) return;
        setStats({
          totalChurches: 0,
          superAdmins: 0,
          admins: 0,
          totalLocations: 0,
          newChurchesThisMonth: 0,
        });
      } finally {
        if (mounted) setLoading(false);
        // Add minimum delay to ensure loading overlay is visible
        setTimeout(() => {
          if (mounted) setShowLoadingOverlay(false);
        }, 500);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    setChartsLoading(true);
    api
      .get('/admin/system-dashboard/charts')
      .then((res) => {
        if (mounted) setChartData(res.data || null);
      })
      .catch(() => {
        if (mounted) setChartData(null);
      })
      .finally(() => {
        if (mounted) setChartsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (user && user.role !== 'SYSTEM_ADMIN') {
    return (
      <div className="page-content">
        <h1>Access Denied</h1>
        <p>Only System Admin can access this page.</p>
      </div>
    );
  }

  return (
    <>
      {showLoadingOverlay && <LoadingOverlay message="Loading dashboard…" />}
      
      <div className="page-content">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 8 }}>
          <div>
            <h1 style={{ marginBottom: 8 }}>Dashboard</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 0, maxWidth: 560 }}>
              Super Admin create across all churches.
            </p>
          </div>
          <Link href="/dashboard/admin" className="btn" style={{ whiteSpace: 'nowrap', backgroundColor: '#395f94', color: 'white', borderRadius: '21px', fontSize: '16px' }}>
            + Create Super Admin
          </Link>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading…</p>
        ) : (
          <div className="stats-grid">
          <div className="stat-card stat-card--default-sub">
            <div className="stat-label">Total Churches</div>
            <div className="stat-value">{stats.totalChurches}</div>
            <div className="stat-sub">
              {stats.newChurchesThisMonth > 0
                ? `+${stats.newChurchesThisMonth} this month`
                : 'No new churches this month'}
            </div>
          </div>

          <div className="stat-card stat-card--default-sub">
            <div className="stat-label">Super Admin</div>
            <div className="stat-value">{stats.superAdmins}</div>
            <div className="stat-sub">• All access person</div>
          </div>

          <div className="stat-card stat-card--green-sub clickable-stat">
            <div className="stat-label">Admin</div>
            <div className="stat-value">{stats.admins}</div>
            <div className="stat-sub">• Limited Access person</div>
          </div>

          <div className="stat-card stat-card--default-sub">
            <div className="stat-label">Total Location</div>
            <div className="stat-value">{stats.totalLocations}</div>
            <div className="stat-sub">• Uses</div>
          </div>
        </div>
      )}

      <SystemAdminExecutiveCharts chartData={chartData} loading={chartsLoading} />
    </div>
    </>
  );
}