'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { usePermission } from '../../context/permisiioncontext';
import SuperAdminExecutiveCharts from '../../components/dashboard/SuperAdminExecutiveCharts';
import DynamicDashboardCards from '../../components/dashboard/DynamicDashboardCards';
import LoadingOverlay from '../../components/ui/LoadingOverlay';
import jsPDF from 'jspdf';
import 'bootstrap-icons/font/bootstrap-icons.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const { hasAnyServices } = usePermission();
  const router = useRouter();
  const [stats, setStats] = useState({ familyMembers: 0, admins: 0, birthdays: 0, anniversaries: 0 });
  const [membersList, setMembersList] = useState([]);
  const [showBirthdaysModal, setShowBirthdaysModal] = useState(false);
  const [showAnniversariesModal, setShowAnniversariesModal] = useState(false);
  const [birthdayList, setBirthdayList] = useState([]);
  const [anniversaryList, setAnniversaryList] = useState([]);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);

  // ── ADMIN redirect ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    if (user.role === 'ADMIN') {
      const allowed = Array.isArray(user.allowedServiceKeys) ? user.allowedServiceKeys : [];
      if (allowed.length === 0) return;
      router.replace(`/dashboard/services/${allowed[0]}`);
    }
  }, [user, router]);

  // ── Stats fetcher (extracted so it can be called anytime) ─────────────────
  const refreshStats = useCallback(async () => {
    if (!user || user.role === 'ADMIN') return;
    
    // Prevent multiple simultaneous requests
    if (refreshStats.isFetching) return;
    refreshStats.isFetching = true;
    
    try {
      const [m, a, b, ann] = await Promise.all([
        api.get('/members').catch(() => ({ data: [] })),
        api.get('/admin/count').catch(() => ({ data: { count: 0 } })),
        api.get('/members/birthdays/count').catch(() => ({ data: { count: 0 } })),
        api.get('/members/anniversaries/count').catch(() => ({ data: { count: 0 } })),
      ]);
      const members = Array.isArray(m.data) ? m.data : [];
      setMembersList(members);
      setStats({
        familyMembers: members.length,
        admins: a.data.count || 0,
        birthdays: b.data.count,
        anniversaries: ann.data.count,
      });
      // Hide loading overlay after data loads
      setShowLoadingOverlay(false);
    } finally {
      refreshStats.isFetching = false;
    }
  }, [user]);

  // ── Auto-refresh: on mount and every 120s with debounced focus/visibility handlers ────────────────
  useEffect(() => {
    refreshStats();

    // Add minimum delay to ensure loading overlay is visible
    const timeout = setTimeout(() => {
      setShowLoadingOverlay(false);
    }, 500);

    const interval = setInterval(refreshStats, 120_000); // Increased from 60s to 120s
    
    let focusTimeout;
    const onFocus = () => {
      clearTimeout(focusTimeout);
      focusTimeout = setTimeout(refreshStats, 5000); // Increased debounce from 1s to 5s
    };
    
    let visibilityTimeout;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(visibilityTimeout);
        visibilityTimeout = setTimeout(refreshStats, 5000); // Increased debounce from 1s to 5s
      }
    };
    
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      clearTimeout(focusTimeout);
      clearTimeout(visibilityTimeout);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refreshStats]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const currentMonth = new Date().toLocaleString('default', { month: 'long' }).toUpperCase();

  const thisMonthCount = membersList.filter((member) => {
    const created = new Date(member.createdAt);
    const now = new Date();
    return (
      created.getMonth() === now.getMonth() &&
      created.getFullYear() === now.getFullYear()
    );
  }).length;

  const handleShowBirthdays = async () => {
    try {
      const response = await api.get('/members/birthdays');
      setBirthdayList(response.data);
      setShowBirthdaysModal(true);
    } catch (error) {
      console.error('Birthday fetch failed:', error.message);
    }
  };

  const handleShowAnniversaries = async () => {
    try {
      const response = await api.get('/members/anniversaries');
      setAnniversaryList(response.data);
      setShowAnniversariesModal(true);
    } catch (error) {
      console.error('Anniversary fetch failed:', error.message);
    }
  };

  const handleDownloadBirthdayPDF = () => {
    const doc = new jsPDF();
    const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    
    doc.setFontSize(20);
    doc.text(`Birthday List - ${currentMonth}`, 14, 20);
    
    doc.setFontSize(12);
    let y = 35;
    
    if (birthdayList.length === 0) {
      doc.text('No birthdays this month.', 14, y);
    } else {
      birthdayList.forEach((person, index) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.text(`${index + 1}. ${person.name} (${person.memberId}) - Age: ${person.age ?? 'N/A'} - ${person.date}`, 14, y);
        y += 10;
      });
    }
    
    doc.save(`birthday-list-${currentMonth.toLowerCase()}.pdf`);
  };

  const handleDownloadWeddingPDF = () => {
    const doc = new jsPDF();
    const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    
    doc.setFontSize(20);
    doc.text(`Wedding List - ${currentMonth}`, 14, 20);
    
    doc.setFontSize(12);
    let y = 35;
    
    if (anniversaryList.length === 0) {
      doc.text('No anniversaries this month.', 14, y);
    } else {
      anniversaryList.forEach((person, index) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.text(`${index + 1}. ${person.name} (${person.memberId}) - Years: ${person.years ?? 'N/A'} - ${person.date}`, 14, y);
        y += 10;
      });
    }
    
    doc.save(`wedding-list-${currentMonth.toLowerCase()}.pdf`);
  };

  // ── ADMIN: no services ────────────────────────────────────────────────────
  if (user?.role === 'ADMIN') {
    const allowed = Array.isArray(user.allowedServiceKeys) ? user.allowedServiceKeys : [];

    if (allowed.length === 0) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: '16px' }}>
          <div style={{ fontSize: '64px', marginBottom: '24px' }}>🔒</div>
          <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#1e293b', margin: '0 0 12px 0' }}>No Services Enabled</h2>
          <p style={{ color: '#64748b', fontSize: '16px', textAlign: 'center', maxWidth: '500px', margin: 0 }}>
            You don't have access to any services yet. Please contact your Super Admin or System Admin to configure your service permissions.
          </p>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: '16px' }}>
        <div style={{
          width: '32px',
          height: '32px',
          border: '3px solid rgba(51, 89, 141, 0.1)',
          borderTop: '3px solid #33598d',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', fontWeight: '500', margin: 0 }}>Redirecting to your forms...</p>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // ── Main dashboard ────────────────────────────────────────────────────────
  return (
    <>
      {showLoadingOverlay && <LoadingOverlay message="Loading dashboard…" />}
      
      <div>
      <h1 style={{ marginBottom: 8 }}>
        {user?.role === 'SUPER_ADMIN' ? 'Executive Dashboard' : 'Dashboard'}
      </h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>
        {user?.role === 'SUPER_ADMIN'
          ? 'Overview of organizational performance and administrative tasks.'
          : "Welcome back. Here's an overview of your church."}
      </p>

      <div className="stats-grid">
        {/* Total Family Members */}
        <div className="stat-card">
          <div className="stat-row">
            <div className="stat-icon">
              <img src='\images\su-dashboard1.png' />
            </div>
            <div style={{ flex: 1 }}>
              <div className="stat-label">TOTAL FAMILY MEMBERS</div>
              <div className="stat-value">{stats.familyMembers}</div>
              <div className="stat-sub" style={{ color: 'green' }}>+{thisMonthCount} this month</div>
            </div>
          </div>
        </div>

        {/* Total Admins */}
        <div className="stat-card">
          <div className="stat-row">
            <div className="stat-icon">
              <img src='\images\su-dashboard2.png' />
            </div>
            <div style={{ flex: 1 }}>
              <div className="stat-label">TOTAL ADMINS</div>
              <div className="stat-value">{stats.admins}</div>
              <div className="stat-sub">Active users</div>
            </div>
          </div>
        </div>

        {/* Birthdays */}
        <div className="stat-card clickable-stat" onClick={handleShowBirthdays}>
          <div className="stat-row">
            <div className="stat-icon">
              <img src='\images\su-birthday.png' />
            </div>
            <div style={{ flex: 1 }}>
              <div className="stat-label">{currentMonth}</div>
              <div className="stat-value">{stats.birthdays}</div>
              <div className="stat-sub">Birthday Celebration</div>
            </div>
          </div>
        </div>

        {/* Anniversaries */}
        <div className="stat-card clickable-stat" onClick={handleShowAnniversaries}>
          <div className="stat-row">
            <div className="stat-icon">
              <img src='\images\su-wedding.png' />
            </div>
            <div style={{ flex: 1 }}>
              <div className="stat-label">{currentMonth}</div>
              <div className="stat-value">{stats.anniversaries}</div>
              <div className="stat-sub">Wedding Celebration</div>
            </div>
          </div>
        </div>
      </div>

      {user?.role === 'SUPER_ADMIN' && (
        <SuperAdminExecutiveCharts members={membersList} />
      )}

      {/* ── Birthdays Modal ──────────────────────────────────────────────── */}
      {showBirthdaysModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '20px',
            maxWidth: '560px',
            width: '93%',
            maxHeight: '88vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 8px 40px rgba(0,0,0,0.18)',
            overflow: 'hidden',
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '22px 24px 18px 24px',
              borderBottom: '1px solid #f0f0f0',
              backgroundColor: '#fff',
            }}>
              <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111', margin: 0 }}>
                Month Birthday List
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => handleDownloadBirthdayPDF()}
                  aria-label="Download PDF"
                  style={{
                    background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer',
                    color: '#33598d', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: '32px', height: '32px', borderRadius: '50%', padding: 0,
                  }}
                  title="Download PDF"
                >📄</button>
                <button
                  onClick={() => { setShowBirthdaysModal(false); setBirthdayList([]); }}
                  aria-label="Close"
                  style={{
                    background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer',
                    color: '#666', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: '32px', height: '32px', borderRadius: '50%', padding: 0,
                  }}
                >✕</button>
              </div>
            </div>

            {/* List */}
            <div style={{ overflowY: 'auto', padding: '16px 20px 20px 20px', flex: 1, backgroundColor: '#fff' }}>
              {birthdayList.length === 0 ? (
                <p style={{ color: '#aaa', textAlign: 'center', padding: '2.5rem 1rem', fontSize: '14px' }}>
                  No birthdays this month.
                </p>
              ) : (
                birthdayList.map((person) => (
                  <div key={person.id} style={{
                    display: 'flex', alignItems: 'center', backgroundColor: '#f0f0f0',
                    borderRadius: '14px', padding: '14px 18px', marginBottom: '12px', gap: '10px',
                  }}>
                    <div style={{ flex: '0 0 150px', minWidth: 0 }}>
                      <div style={{ fontWeight: '700', fontSize: '15px', color: '#111', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {person.name}
                      </div>
                      <div style={{ fontSize: '13px', color: '#22c55e', fontWeight: '600' }}>
                        {person.memberId}
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '14px', color: '#222', fontWeight: '500', marginBottom: '4px' }}>
                        Birthday Celebration
                      </div>
                      <div style={{ fontSize: '13px', color: '#22c55e', fontWeight: '600' }}>
                        {person.date}
                      </div>
                    </div>
                    <div style={{ fontSize: '17px', fontWeight: '700', color: '#111', minWidth: '36px', flexShrink: 0 }}>
                      {person.age ?? ''}
                    </div>
                    <div style={{ fontSize: '26px', flexShrink: 0, lineHeight: 1 }}>🎂</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Anniversaries Modal ──────────────────────────────────────────── */}
      {showAnniversariesModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '20px',
            maxWidth: '560px',
            width: '93%',
            maxHeight: '88vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 8px 40px rgba(0,0,0,0.18)',
            overflow: 'hidden',
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '22px 24px 18px 24px',
              borderBottom: '1px solid #f0f0f0',
              backgroundColor: '#fff',
            }}>
              <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111', margin: 0 }}>
                Month Wedding List
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => handleDownloadWeddingPDF()}
                  aria-label="Download PDF"
                  style={{
                    background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer',
                    color: '#33598d', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: '32px', height: '32px', borderRadius: '50%', padding: 0,
                  }}
                  title="Download PDF"
                >📄</button>
                <button
                  onClick={() => { setShowAnniversariesModal(false); setAnniversaryList([]); }}
                  aria-label="Close"
                  style={{
                    background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer',
                    color: '#666', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: '32px', height: '32px', borderRadius: '50%', padding: 0,
                  }}
                >✕</button>
              </div>
            </div>

            {/* List */}
            <div style={{ overflowY: 'auto', padding: '16px 20px 20px 20px', flex: 1, backgroundColor: '#fff' }}>
              {anniversaryList.length === 0 ? (
                <p style={{ color: '#aaa', textAlign: 'center', padding: '2.5rem 1rem', fontSize: '14px' }}>
                  No anniversaries this month.
                </p>
              ) : (
                anniversaryList.map((person) => (
                  <div key={person.id} style={{
                    display: 'flex', alignItems: 'center', backgroundColor: '#f0f0f0',
                    borderRadius: '14px', padding: '14px 18px', marginBottom: '12px', gap: '10px',
                  }}>
                    <div style={{ flex: '0 0 150px', minWidth: 0 }}>
                      <div style={{ fontWeight: '700', fontSize: '15px', color: '#111', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {person.name}
                      </div>
                      <div style={{ fontSize: '13px', color: '#22c55e', fontWeight: '600' }}>
                        {person.memberId}
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '14px', color: '#222', fontWeight: '500', marginBottom: '4px' }}>
                        Wedding Celebration
                      </div>
                      <div style={{ fontSize: '13px', color: '#22c55e', fontWeight: '600' }}>
                        {person.date}
                      </div>
                    </div>
                    <div style={{ fontSize: '17px', fontWeight: '700', color: '#111', minWidth: '36px', flexShrink: 0 }}>
                      {person.years ?? ''}
                    </div>
                    <div style={{ fontSize: '26px', flexShrink: 0, lineHeight: 1 }}>💑</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}