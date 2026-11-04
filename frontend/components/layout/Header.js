'use client';
import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';
import Cookies from 'js-cookie';
import { useAuth } from '../../context/AuthContext';
import { useActionModal } from '../../context/ActionModalContext';
import { usePageTitle } from '../../hooks/usePageTitle';
import ProfileModal from './ProfileModal';
import { useProfilePhotoUrl } from '../../hooks/useProfilePhotoUrl';
import { getPrayerOrChurchServiceSearchConfig } from '../../lib/serviceHubLinks';
import { getManagementAttendanceSearchConfig } from '../../lib/managementAttendanceSearch';
import loadingStyles from '../../styles/loading.module.css';

export default function Header({ title, subtitle }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, setUser, logout, currentChurchId } = useAuth();
  const { confirmLogout } = useActionModal();
  const [mounted, setMounted] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // ── Search state ───────────────────────────────────────────────────────────
  const [pageSearchQuery, setPageSearchQuery] = useState('');
  const [serviceShowFilters, setServiceShowFilters] = useState(false);

  const [churchInfo, setChurchInfo] = useState(null);
  const pageTitleInfo = usePageTitle();
  const [eduNotifications, setEduNotifications] = useState([]);
  const [showEduNotifications, setShowEduNotifications] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifError, setNotifError] = useState(null);
  const [nextStepValue, setNextStepValue] = useState({});
  const [occupationDraft, setOccupationDraft] = useState({});
  const [occupationLoadingFor, setOccupationLoadingFor] = useState(null);
  const [occupationSavingFor, setOccupationSavingFor] = useState(null);
  const [pendingMembers, setPendingMembers] = useState([]);
  const [pendingMembersLoading, setPendingMembersLoading] = useState(false);
  const [activeNotifTab, setActiveNotifTab] = useState('education');

  // Use props if provided, otherwise use dynamic title from hook
  const displayTitle = title || pageTitleInfo.title;
  const displaySubtitle = subtitle || pageTitleInfo.subtitle;

  // ── Mount ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    setMounted(true);
  }, []);

  // ── Church info ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!mounted) return;

    const fetchChurchInfo = async () => {
      try {
        const churchId = currentChurchId || user?.churchId;
        if (!churchId) {
          setChurchInfo(null);
          return;
        }

        const token = Cookies.get('token');
        if (!token) return;

        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const response = await fetch(`${baseUrl}/churches/${churchId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const churchData = await response.json();
          setChurchInfo(churchData);
        } else {
          console.error('Failed to fetch church info:', response.status, response.statusText);
          setChurchInfo(null);
        }
      } catch (error) {
        console.error('Error fetching church info:', error);
        setChurchInfo(null);
      }
    };

    fetchChurchInfo();
  }, [mounted, user?.churchId, currentChurchId]);

  // ── Page / search config ───────────────────────────────────────────────────
  const isServicePage = pathname?.startsWith('/dashboard/services/');
  const isBelieversPage = pathname === '/dashboard/services/believers';
  const isOfferingsPage = pathname === '/dashboard/services/offerings';

  const prayerOrChurchSearch = getPrayerOrChurchServiceSearchConfig(pathname);
  const managementAttendanceSearch = getManagementAttendanceSearchConfig(pathname);

  const searchPageConfig = (() => {
    // New Believers page HAS tables — search + filter active
    if (pathname === '/dashboard/new-believers') return { enabled: true,  hidden: false, placeholder: 'Search new believers…' };
    // Stocks page HAS tables — search + filter active
    if (pathname === '/dashboard/stocks')      return { enabled: true,  hidden: false, placeholder: 'Search stocks…' };
    // Believers page HAS tables — search + filter active
    if (isBelieversPage)                     return { enabled: true,  hidden: false, placeholder: 'Search believers…' };
    // Offerings page HAS tables — search + filter active
    if (isOfferingsPage)                     return { enabled: true,  hidden: false, placeholder: 'Search offerings…' };
    // Prayer / church service record pages — search + filter in header
    if (prayerOrChurchSearch)                return prayerOrChurchSearch;
    // Management + attendance — search + filter in header
    if (managementAttendanceSearch)          return managementAttendanceSearch;
    // Other service pages WITHOUT tables — hide the strip entirely
    if (isServicePage)                        return { enabled: false, hidden: true, placeholder: 'Search…' };
    // Pages WITH tables — search + filter fully active
    if (pathname === '/dashboard/families')   return { enabled: true,  hidden: false, placeholder: 'Search families…' };
    if (pathname === '/dashboard/members')    return { enabled: true,  hidden: false, placeholder: 'Search members…' };
    if (pathname === '/dashboard/audit')      return { enabled: true,  hidden: false, placeholder: 'Search audit logs…' };
    // Churches page
    if (pathname?.startsWith('/dashboard/churches')) {
      return { enabled: true, hidden: false, placeholder: 'Search churches…' };
    }
    // Admin page - hide search/filter
    if (pathname?.startsWith('/dashboard/admin')) {
      return { enabled: false, hidden: true, placeholder: 'Search admins…' };
    }
    // Pages WITHOUT tables — hide the strip entirely for a clean header
    if (
      pathname === '/dashboard' ||
      pathname === '/dashboard/system-admin' ||
      pathname === '/dashboard/service-config' ||
      pathname?.startsWith('/dashboard/settings') ||
      pathname?.startsWith('/dashboard/service-options') ||
      pathname?.startsWith('/dashboard/reports')
    ) return { enabled: false, hidden: true, placeholder: 'Search…' };

    // Unknown / future pages — strip visible but greyed out (graceful fallback)
    return { enabled: false, hidden: false, placeholder: 'Search…' };
  })();

  const isSearchEnabled = searchPageConfig.enabled;
  const isFilterEnabled = searchPageConfig.filterEnabled !== false;
  const isSearchHidden  = searchPageConfig.hidden;

  // Reset search/filters when navigating away from relevant pages
  useEffect(() => {
    if (!mounted) return;
    if (!isSearchEnabled) {
      setPageSearchQuery('');
      setServiceShowFilters(false);
    }
  }, [mounted, isSearchEnabled, pathname]);

  // ── Sync search state FROM pages ──────────────────────────────────────────
  useEffect(() => {
    if (!mounted) return;
    const handleSync = (e) => {
      const detail = e?.detail || {};
      if (typeof detail.searchQuery === 'string') setPageSearchQuery(detail.searchQuery);
      if (typeof detail.showFilters === 'boolean') setServiceShowFilters(detail.showFilters);
    };
    window.addEventListener('servicePageHeaderSync', handleSync);
    window.addEventListener('pageHeaderSearchSync', handleSync);
    return () => {
      window.removeEventListener('servicePageHeaderSync', handleSync);
      window.removeEventListener('pageHeaderSearchSync', handleSync);
    };
  }, [mounted]);

  // ── Education notifications ────────────────────────────────────────────────
  useEffect(() => {
    if (!mounted) return;
    if (user?.churchId && user?.role !== 'SYSTEM_ADMIN') {
      fetchEducationNotifications();
      fetchPendingMembers();
    }
  }, [mounted, user?.churchId, user?.role]);

  const fetchEducationNotifications = async () => {
    setNotifLoading(true);
    setNotifError(null);
    try {
      const token = Cookies.get('token');
      if (!token) return;

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const resp = await fetch(
        `${baseUrl}/members/education/notifications?churchId=${encodeURIComponent(user.churchId)}`,
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      if (!resp.ok) throw new Error(`Failed to fetch notifications (${resp.status})`);
      const data = await resp.json();
      setEduNotifications(Array.isArray(data) ? data : []);
    } catch (e) {
      setNotifError(e.message || 'Failed to fetch notifications');
      setEduNotifications([]);
    }
    setNotifLoading(false);
  };

  const fetchPendingMembers = async () => {
    setPendingMembersLoading(true);
    try {
      const token = Cookies.get('token');
      if (!token) return;

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const resp = await fetch(
        `${baseUrl}/members/pending-members/list?churchId=${encodeURIComponent(user.churchId)}`,
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      if (!resp.ok) throw new Error(`Failed to fetch pending members (${resp.status})`);
      const data = await resp.json();
      setPendingMembers(data?.members || []);
    } catch (e) {
      console.error('Failed to fetch pending members:', e);
      setPendingMembers([]);
    }
    setPendingMembersLoading(false);
  };

  const handleEducationAction = async (n, action) => {
    try {
      const token = Cookies.get('token');
      if (!token) return;

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const body = { action };
      if (action === 'Pass' || action === 'NextStep') {
        const chosen = nextStepValue[n.id];
        if (chosen) body.nextStep = chosen;
      }
      const resp = await fetch(
        `${baseUrl}/members/${n.memberDbId || n.memberId}/education/milestone/${n.milestoneId}?churchId=${encodeURIComponent(user.churchId)}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );
      if (!resp.ok) throw new Error(`Action failed (${resp.status})`);
      const result = await resp.json();
      if (result.navigateTo?.page === 'edit-member' && result.navigateTo?.tab === 'education') {
        router.push(`/dashboard/members?memberId=${result.navigateTo.memberId}&tab=education`);
        return;
      }
      await fetchEducationNotifications();
    } catch (e) {
      setNotifError(e.message || 'Action failed');
    }
  };

  const fetchMemberForOccupation = async (memberId, notifId) => {
    setOccupationLoadingFor(notifId);
    setNotifError(null);
    try {
      const token = Cookies.get('token');
      if (!token) return;

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const resp = await fetch(
        `${baseUrl}/members/${encodeURIComponent(memberId)}?churchId=${encodeURIComponent(user.churchId)}`,
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      if (!resp.ok) throw new Error(`Failed to load member (${resp.status})`);
      const m = await resp.json();
      setOccupationDraft((p) => ({
        ...p,
        [notifId]: {
          occupation: p[notifId]?.occupation || m?.occupation || '',
          businessProfession: m?.businessProfession || '',
          jobTitle: m?.jobTitle || '',
          companyName: m?.companyName || '',
          officeAddress: m?.officeAddress || '',
          workStatus: m?.workStatus || '',
        },
      }));
    } catch (e) {
      setNotifError(e.message || 'Failed to load member');
    }
    setOccupationLoadingFor(null);
  };

  const saveOccupation = async (n) => {
    setOccupationSavingFor(n.id);
    setNotifError(null);
    try {
      const token = Cookies.get('token');
      if (!token) return;

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const draft = occupationDraft[n.id] || {};
      const resp = await fetch(
        `${baseUrl}/members/${encodeURIComponent(n.memberId)}?churchId=${encodeURIComponent(user.churchId)}`,
        {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            occupation: draft.occupation,
            businessProfession: draft.businessProfession,
            jobTitle: draft.jobTitle,
            companyName: draft.companyName,
            officeAddress: draft.officeAddress,
            workStatus: draft.workStatus,
            nextStep: nextStepValue[n.id] || undefined,
          }),
        }
      );
      if (!resp.ok) throw new Error(`Failed to save occupation (${resp.status})`);
      await handleEducationAction(n, 'NextStep');
    } catch (e) {
      setNotifError(e.message || 'Failed to save occupation');
    }
    setOccupationSavingFor(null);
  };

  const handlePendingMemberApprove = async (memberId) => {
    try {
      const token = Cookies.get('token');
      if (!token) return;

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const resp = await fetch(
        `${baseUrl}/members/pending-members/${memberId}/approve?churchId=${encodeURIComponent(user.churchId)}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        }
      );
      if (!resp.ok) throw new Error(`Failed to approve member (${resp.status})`);
      await fetchPendingMembers();
    } catch (e) {
      setNotifError(e.message || 'Failed to approve member');
    }
  };

  const handlePendingMemberDecline = async (memberId) => {
    try {
      const token = Cookies.get('token');
      if (!token) return;

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const resp = await fetch(
        `${baseUrl}/members/pending-members/${memberId}/decline?churchId=${encodeURIComponent(user.churchId)}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        }
      );
      if (!resp.ok) throw new Error(`Failed to decline member (${resp.status})`);
      await fetchPendingMembers();
    } catch (e) {
      setNotifError(e.message || 'Failed to decline member');
    }
  };

  // ── Helpers ────────────────────────────────────────────────────────────────
  const pendingCount = (eduNotifications || []).filter((n) => n && n.status === 'pending').length + (pendingMembers?.length || 0);

  const getRoleLabel = (role) => {
    switch (role) {
      case 'SYSTEM_ADMIN': return 'System Admin';
      case 'SUPER_ADMIN':  return 'Super Admin';
      case 'ADMIN':        return 'Admin';
      default:             return 'User';
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'SYSTEM_ADMIN': return 'bg-purple-100 text-purple-800';
      case 'SUPER_ADMIN':  return 'bg-blue-100 text-blue-800';
      case 'ADMIN':        return 'bg-green-100 text-green-800';
      default:             return 'bg-gray-100 text-gray-800';
    }
  };

  const getInitials = (name, email) => {
    if (name?.trim()) return name.trim().split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
    if (email?.trim()) return email.trim().split('@')[0].slice(0, 2).toUpperCase();
    return 'U';
  };

  const defaultAvatarSvg =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%231e3a5f'/%3E%3Ccircle cx='50' cy='35' r='15' fill='%23fff'/%3E%3Cpath d='M25 75 Q50 55 75 75 L75 85 Q50 95 25 85 Z' fill='%23fff'/%3E%3C/svg%3E";

  const { displayUrl: headerPhotoUrl } = useProfilePhotoUrl(user?.photo);

  const handleProfilePhotoUpdated = (updatedUser) => {
    if (!updatedUser) return;
    setUser((prev) => {
      const next = { ...(prev || {}), ...updatedUser };
      Cookies.set('user', JSON.stringify(next), { expires: 7 });
      return next;
    });
  };

  // ── Logout ─────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    setShowUserMenu(false);
    confirmLogout(() => logout());
  };

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (!mounted) {
    return null;
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <header className="header">
      <div className="header-content">

        {/* ── Left: church branding ── */}
        <div className="header-left">
          <div className="church-branding">
            <div className="church-logo">
              {user?.role === 'SYSTEM_ADMIN' ? (
                <img
                  src="/images/mess.png"
                  alt="Messiah"
                  style={{
                    width: '2.5rem',
                    height: '2.5rem',
                    borderRadius: '50%',
                    objectFit: 'contain',
                    border: '2px solid #3b82f6',
                  }}
                />
              ) : churchInfo?.logo ? (
                <img
                  src={churchInfo.logo}
                  alt={churchInfo.name || 'Church Logo'}
                  style={{
                    width: '2.5rem',
                    height: '2.5rem',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2px solid #3b82f6',
                  }}
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="logo-circle">
                  <div className="logo-inner"></div>
                </div>
              )}
            </div>
            <div className="church-name" style={{ fontFamily: user?.role === 'SYSTEM_ADMIN' ? 'Public Sans, sans-serif' : 'inherit' }}>
              {user?.role === 'SYSTEM_ADMIN' ? 'Messiah Enterprises' : (churchInfo?.name || 'Messiah Enterprises')}
            </div>
          </div>
        </div>

        {/* ── Center: search + filter ── */}
        <div className="header-center">
          {!isSearchHidden && (
            <div className="search-filter-container">
              <div className="search-container">
                <div className={`search-bar${!isSearchEnabled ? ' search-bar--disabled' : ''}`}>
                  <svg
                    className="search-icon"
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M9 17A8 8 0 1 0 9 1a8 8 0 0 0 0 16zM19 19l-4.35-4.35"
                      stroke={isSearchEnabled ? '#9CA3AF' : '#D1D5DB'}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <input
                    type="text"
                    value={isSearchEnabled ? pageSearchQuery : ''}
                    onChange={(e) => {
                      if (!isSearchEnabled) return;
                      const next = e.target.value;
                      setPageSearchQuery(next);
                      window.dispatchEvent(new CustomEvent('pageSearchQueryChange', { detail: { value: next } }));
                      window.dispatchEvent(new CustomEvent('serviceSearchQueryChange', { detail: { value: next } }));
                    }}
                    placeholder={isSearchEnabled ? searchPageConfig.placeholder : 'Not available on this page'}
                    className="search-input"
                    disabled={!isSearchEnabled}
                  />
                </div>
              </div>

              <button
                type="button"
                className={`filter-btn${!isSearchEnabled || !isFilterEnabled ? ' filter-btn--disabled' : ''}${serviceShowFilters ? ' filter-btn--active' : ''}`}
                onClick={() => {
                  if (!isSearchEnabled || !isFilterEnabled) return;
                  const next = !serviceShowFilters;
                  setServiceShowFilters(next);
                  window.dispatchEvent(new CustomEvent('serviceToggleFilters', { detail: { open: next } }));
                  window.dispatchEvent(new CustomEvent('triggerHeaderFilterClick', { detail: { pathname } }));
                }}
                disabled={!isSearchEnabled || !isFilterEnabled}
                aria-label="Filters"
                title={
                  !isSearchEnabled
                    ? 'Filters not available on this page'
                    : !isFilterEnabled
                      ? 'Filters not available on this page'
                      : 'Filters'
                }
              >
                <Image
                  src="/images/filter.png"
                  alt="Filter"
                  width={30}
                  height={35}
                  className="filter-icon"
                  style={{ opacity: isSearchEnabled && isFilterEnabled ? 1 : 0.3 }}
                />
              </button>
            </div>
          )}
        </div>

        {/* ── Right: bell + user ── */}
        <div className="header-right">

          {/* Notification Bell */}
          {user?.role !== 'SYSTEM_ADMIN' && (
            <div className="notification-container">
              <button
                className="notification-bell"
                aria-label="Notifications"
                onClick={() => {
                  setShowEduNotifications((p) => !p);
                  if (!showEduNotifications) {
                    fetchEducationNotifications();
                    fetchPendingMembers();
                  }
                }}
              >
                <i className="bi bi-bell" style={{ fontSize: '24px' }}></i>
                {pendingCount > 0 && (
                  <span className="notification-badge">{pendingCount > 9 ? '9+' : pendingCount}</span>
                )}
              </button>

              {showEduNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <div className="notification-title">Notifications</div>
                    <button
                      className="notification-close-btn"
                      onClick={() => {
                        setShowEduNotifications(false);
                        setNotifError(null);
                      }}
                    >
                      ✕
                    </button>
                  </div>

                  {/* Tabs */}
                  <div className="notification-tabs">
                    <button
                      className={`notification-tab ${activeNotifTab === 'education' ? 'active' : ''}`}
                      onClick={() => setActiveNotifTab('education')}
                    >
                      Education ({(eduNotifications || []).filter((n) => n && n.status === 'pending').length})
                    </button>
                    <button
                      className={`notification-tab ${activeNotifTab === 'pending' ? 'active' : ''}`}
                      onClick={() => setActiveNotifTab('pending')}
                    >
                      Pending Members ({pendingMembers?.length || 0})
                    </button>
                  </div>

                  {notifError && <div className="notification-error">{notifError}</div>}

                  {activeNotifTab === 'education' ? (
                    <div key="education-tab">
                      {notifLoading ? (
                        <div className="notification-loading">Loading…</div>
                      ) : (eduNotifications || []).filter((n) => n).length === 0 ? (
                        <div className="notification-empty">No education notifications</div>
                      ) : (
                        <div className="notification-list">
                          {(eduNotifications || [])
                            .filter((n) => n && n.status === 'pending')
                            .map((n, idx) => (
                              <div key={`${n.id}-${n.memberId}-${n.milestoneId}-${idx}`} className="notification-item">
                                <div className="notification-item-left">
                                  <div className="notification-member-name">{n.memberName || 'Member'}</div>
                                  <div className="notification-member-id">{n.memberId || ''}</div>
                                </div>
                                <div className="notification-item-middle">
                                  <div className="notification-message-top">New Update for this profile</div>
                                  <div className="notification-message-bottom">{n.message || n.milestone}</div>
                                </div>
                                <button
                                  className="notification-update-btn"
                                  onClick={() => {
                                    router.push(`/dashboard/members?memberId=${n.memberDbId || n.memberId}&tab=education`);
                                  }}
                                >
                                  Update now
                                </button>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div key="pending-tab">
                      {pendingMembersLoading ? (
                        <div className="notification-loading">Loading…</div>
                      ) : (pendingMembers || []).length === 0 ? (
                        <div className="notification-empty">No pending member registrations</div>
                      ) : (
                        <div className="notification-list">
                          {(pendingMembers || []).map((member) => (
                            <div key={member.id} className="notification-item">
                              <div className="notification-item-left">
                                <div className="notification-member-name">{member.firstName} {member.lastName}</div>
                                <div className="notification-member-id">{member.relationship}</div>
                              </div>
                              <div className="notification-item-middle">
                                <div className="notification-message-top">Pending Registration</div>
                                <div className="notification-message-bottom">
                                  Submitted {new Date(member.submittedAt).toLocaleDateString()}
                                </div>
                              </div>
                              <div className="notification-item-actions">
                                <button
                                  className="notification-action-btn"
                                  onClick={() => router.push(`/dashboard/members?pendingMemberId=${member.id}`)}
                                  title="View Full Form"
                                  style={{ background: '#17a2b8', padding: '0.4rem 0.6rem' }}
                                >
                                  <i className="bi bi-eye"></i>
                                </button>
                                <button
                                  className="notification-action-btn approve"
                                  onClick={() => handlePendingMemberApprove(member.id)}
                                >
                                  Approve
                                </button>
                                <button
                                  className="notification-action-btn decline"
                                  onClick={() => handlePendingMemberDecline(member.id)}
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* User Info */}
          <div className="user-info-section">
            <div className="user-details" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {user?.role === 'SYSTEM_ADMIN' ? (
                  <div className="church-name-display" style={{ fontFamily: 'Public Sans, sans-serif' }}>Messiah Enterprises</div>
                ) : churchInfo?.name ? (
                  <div className="church-name-display">{churchInfo.name}</div>
                ) : (
                  <div className="church-name-display">Messiah Enterprises</div>
                )}
              </div>
              <div className="user-role-display">{getRoleLabel(user?.role)}</div>
            </div>

            <div
              className="user-profile-avatar"
              onClick={() => {
                setShowUserMenu(false);
                setShowProfileModal(true);
              }}
              style={{ cursor: 'pointer' }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setShowUserMenu(false);
                  setShowProfileModal(true);
                }
              }}
              aria-label="Open profile"
            >
              <img
                key={headerPhotoUrl || user?.photo || 'avatar-default'}
                src={headerPhotoUrl || defaultAvatarSvg}
                alt="Profile"
                className="profile-image"
                onError={(e) => { e.currentTarget.src = defaultAvatarSvg; }}
              />
            </div>

            {showUserMenu && (
              <div className="user-menu">
                <div className="user-menu-header">
                  <div className="user-menu-avatar">
                    {getInitials(user?.name, user?.email)}
                  </div>
                  <div className="user-menu-info">
                    <div className="user-menu-name">{user?.name || 'Unknown User'}</div>
                    <div className="user-menu-email">{user?.email || 'No email'}</div>
                    <div className={`user-menu-role ${getRoleColor(user?.role)}`}>
                      {getRoleLabel(user?.role)}
                    </div>
                  </div>
                </div>

                <div className="user-menu-divider"></div>

                <div className="user-menu-actions">
                  {user?.role === 'SYSTEM_ADMIN' && (
                    <a href="/dashboard/churches" className="user-menu-item">
                      <span className="menu-icon">🏢</span>
                      Manage Churches
                    </a>
                  )}
                  {user?.role === 'SUPER_ADMIN' && (
                    <a href="/dashboard/admin" className="user-menu-item">
                      <span className="menu-icon">👑</span>
                      Admin Management
                    </a>
                  )}
                  {['SYSTEM_ADMIN', 'SUPER_ADMIN', 'ADMIN'].includes(user?.role) && (
                    <a href="/dashboard/reports" className="user-menu-item">
                      <span className="menu-icon">📊</span>
                      Reports
                    </a>
                  )}
                  <a href="/dashboard/settings" className="user-menu-item">
                    <span className="menu-icon">⚙️</span>
                    Settings
                  </a>

                  <div className="user-menu-divider"></div>

                  <button
                    onClick={handleLogout}
                    className="user-menu-item user-menu-logout"
                  >
                    <span className="menu-icon">🚪</span>
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Click-outside overlay for user menu */}
      {showUserMenu && (
        <div className="user-menu-overlay" onClick={() => setShowUserMenu(false)} />
      )}

      <ProfileModal
        open={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        user={user}
        onUserUpdate={handleProfilePhotoUpdated}
      />

      <style jsx>{`
        .header {
          background: white;
          border-bottom: 1px solid #e5e7eb;
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 200;
          height: 4rem;
        }

        .header-content {
          display: grid;
          grid-template-columns: auto 1fr auto;
          align-items: center;
          padding: 0 2rem;
          height: 4rem;
          width: 100%;
          column-gap: 2rem;
        }

        /* Hide header on mobile screens */
        @media (max-width: 768px) {
          .header {
            display: none;
          }
        }

        /* ── Church Branding ── */
        .church-branding {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .church-logo {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .logo-circle {
          width: 2.5rem;
          height: 2.5rem;
          border-radius: 50%;
          border: 2px solid #3b82f6;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          position: relative;
        }
        .logo-inner {
          width: 2rem;
          height: 2rem;
          border-radius: 50%;
          background: linear-gradient(135deg, #8b4513 0%, #a0522d 50%, #cd853f 100%);
          position: relative;
        }
        .logo-inner::before {
          content: '';
          position: absolute;
          top: 20%;
          left: 25%;
          width: 30%;
          height: 25%;
          background: #654321;
          border-radius: 50%;
        }
        .logo-inner::after {
          content: '';
          position: absolute;
          bottom: 25%;
          left: 20%;
          width: 40%;
          height: 20%;
          background: #654321;
          border-radius: 40%;
        }
        .church-name {
          font-size: 1.125rem;
          font-weight: 600;
          color: #3b82f6;
          white-space: nowrap;
        }

        /* ── Center ── */
        .header-center {
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 0;
        }
        .search-filter-container {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          width: 100%;
          max-width: 360px;
        }
        .search-container {
          flex: 1;
          min-width: 0;
        }

        /* Active search bar */
        .search-bar {
          position: relative;
          width: 100%;
          height: 2.75rem;
          background: #EFF4F7;
          border: 1px solid #e5e7eb;
          border-radius: 1.5rem;
          display: flex;
          align-items: center;
          padding: 0 0.75rem;
          gap: 0.5rem;
          transition: all 0.2s ease;
        }
        .search-bar:not(.search-bar--disabled):focus-within {
          border-color: #d1d5db;
          background: #ffffff;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }

        /* Disabled search bar — muted, no interaction cues */
        .search-bar--disabled {
          background: #f3f4f6;
          border-color: #e5e7eb;
          cursor: default;
        }
        .search-bar--disabled .search-input {
          color: #d1d5db;
          cursor: default;
        }

        .search-icon {
          flex-shrink: 0;
          width: 1.25rem;
          height: 1.25rem;
        }
        .search-input {
          flex: 1;
          border: none;
          background: none;
          outline: none;
          font-size: 0.875rem;
          color: #6B7280;
        }
        .search-input::placeholder {
          color: #9ca3af;
        }
        .search-bar--disabled .search-input::placeholder {
          color: #d1d5db;
        }

        /* Active filter button */
        .filter-btn {
          background: none;
          border: none;
          padding: 0.625rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: opacity 0.2s;
          border-radius: 0.5rem;
        }
        .filter-btn:focus {
          outline: none;
        }
        .filter-btn--active {
          background: #eff6ff;
        }

        /* Disabled filter button — pointer-events off, no cursor change */
        .filter-btn--disabled {
          cursor: default;
          pointer-events: none;
        }

        /* ── Right ── */
        .header-right {
          display: flex;
          align-items: center;
          gap: 1rem;
          justify-content: flex-end;
        }
        .header-loading {
          color: #6b7280;
          font-size: 0.875rem;
        }

        /* ── Notifications ── */
        .notification-container {
          position: relative;
        }
        .notification-bell {
          background: none;
          border: none;
          padding: 0.5rem;
          cursor: pointer;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #374151;
          position: relative;
        }
        .notification-bell:hover {
          background: #f3f4f6;
        }
        .notification-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          min-width: 18px;
          height: 18px;
          padding: 0 6px;
          border-radius: 999px;
          background: #ef4444;
          color: white;
          font-size: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
        }
        .notification-dropdown {
          position: absolute;
          right: 0;
          top: calc(100% + 8px);
          width: 486px;
          max-height: 400px;
          overflow-y: auto;
          background: white;
          color: #111827;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
          border: 1px solid #e5e7eb;
          z-index: 3001;
          padding: 1rem;
        }
        .notification-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .notification-title { font-weight: 600; font-size: 16px; color: #111827; }
        .notification-close-btn {
          background: transparent;
          border: none;
          cursor: pointer;
          font-size: 18px;
          color: #6b7280;
          padding: 4px;
          line-height: 1;
        }
        .notification-error { font-size: 12px; color: #b91c1c; margin-bottom: 10px; }
        .notification-loading { font-size: 13px; color: #6b7280; }
        .notification-empty { font-size: 13px; color: #6b7280; }
        .notification-list { display: grid; gap: 12px; }
        .notification-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          border-radius: 10px;
          padding: 0.625rem 0.75rem;
          background: #D9D9D9;
        }
        .notification-item-left {
          display: flex;
          flex-direction: column;
          min-width: 90px;
          max-width: 90px;
        }
        .notification-member-name {
          font-size: 12px;
          font-weight: 600;
          color: #1f2937;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .notification-member-id {
          font-size: 11px;
          color: #238449;
          font-weight: 500;
        }
        .notification-item-middle {
          flex: 1;
          min-width: 0;
        }
        .notification-message-top {
          font-size: 12px;
          font-weight: 500;
          color: #1f2937;
        }
        .notification-message-bottom {
          font-size: 11px;
          color: #238449;
        }
        .notification-update-btn {
          flex-shrink: 0;
          padding: 0.4rem 0.875rem;
          background: #15803D;
          color: white;
          border: none;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.2s;
          white-space: nowrap;
        }
        .notification-update-btn:hover {
          background: #15803d;
        }
        .notification-tabs {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 12px;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 8px;
        }
        .notification-tab {
          flex: 1;
          padding: 0.5rem 0.75rem;
          background: none;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          transition: all 0.2s;
        }
        .notification-tab:hover {
          background: #f3f4f6;
        }
        .notification-tab.active {
          background: #eff6ff;
          color: #1e40af;
          font-weight: 600;
        }
        .notification-item-actions {
          display: flex;
          gap: 0.5rem;
          flex-shrink: 0;
        }
        .notification-action-btn {
          padding: 0.4rem 0.875rem;
          border: none;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.2s;
          white-space: nowrap;
        }
        .notification-action-btn.approve {
          background: #28a745;
          color: white;
        }
        .notification-action-btn.approve:hover {
          background: #218838;
        }
        .notification-action-btn.decline {
          background: #dc3545;
          color: white;
        }
        .notification-action-btn.decline:hover {
          background: #c82333;
        }

        /* ── User Info ── */
        .user-info-section { display: flex; align-items: center; gap: 0.75rem; position: relative; }
        .user-details { display: flex; flex-direction: column; align-items: flex-end; gap: 0.125rem; }
        .church-name-display { font-size: 0.875rem; font-weight: 600; color: #000000; white-space: nowrap; }
        .user-name-display { font-size: 0.875rem; font-weight: 500; color: #111827; white-space: nowrap; }
        .user-role-display { font-size: 0.75rem; color: #6b7280; white-space: nowrap; }
        .user-profile-avatar {
          width: 2.5rem;
          height: 2.5rem;
          border-radius: 50%;
          border: 2px solid #000;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          position: relative;
        }
        .profile-image { width: 100%; height: 100%; object-fit: cover; }

        /* ── User Menu ── */
        .user-menu {
          position: absolute;
          top: calc(100% + 0.25rem);
          right: 0;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 0.5rem;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
          min-width: 14rem;
          z-index: 1000;
        }
        .user-menu-header { padding: 1rem; display: flex; align-items: center; gap: 0.75rem; }
        .user-menu-avatar {
          width: 2rem;
          height: 2rem;
          border-radius: 50%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 0.75rem;
          flex-shrink: 0;
        }
        .user-menu-info { flex: 1; min-width: 0; }
        .user-menu-name { font-weight: 600; color: #111827; font-size: 0.875rem; }
        .user-menu-email { color: #6b7280; font-size: 0.75rem; }
        .user-menu-role {
          font-size: 0.75rem;
          font-weight: 500;
          padding: 0.125rem 0.5rem;
          border-radius: 9999px;
          margin-top: 0.25rem;
          display: inline-block;
        }
        .user-menu-divider { height: 1px; background: #e5e7eb; margin: 0.5rem 0; }
        .user-menu-actions { padding: 0.5rem; }
        .user-menu-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          width: 100%;
          padding: 0.5rem 0.75rem;
          border: none;
          background: none;
          text-align: left;
          font-size: 0.875rem;
          color: #374151;
          border-radius: 0.375rem;
          cursor: pointer;
          transition: background-color 0.2s;
          text-decoration: none;
        }
        .user-menu-item:hover { background-color: #f3f4f6; }
        .user-menu-logout { color: #dc2626; }
        .user-menu-logout:hover { background-color: #fef2f2; }
        .menu-icon { font-size: 1rem; }
        .user-menu-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 999; }

        /* ── Role colour helpers ── */
        .bg-purple-100 { background-color: #f3e8ff; }
        .text-purple-800 { color: #6b21a8; }
        .bg-blue-100 { background-color: #dbeafe; }
        .text-blue-800 { color: #1e40af; }
        .bg-green-100 { background-color: #dcfce7; }
        .text-green-800 { color: #166534; }
        .bg-gray-100 { background-color: #f3f4f6; }
        .text-gray-800 { color: #1f2937; }

        /* ── Responsive ── */
        @media (max-width: 768px) {
          .header-content {
            padding: 0 1rem;
            grid-template-columns: 1fr auto;
            column-gap: 1rem;
          }
          .church-branding { display: none; }
          .search-container { display: none; }
          .user-details { display: none; }
          .notification-bell { padding: 0.375rem; }
          .user-profile-avatar { width: 2rem; height: 2rem; }
        }
      `}</style>
    </header>
  );
}