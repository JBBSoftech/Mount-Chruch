'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import api from '../../../lib/api';
import Cookies from 'js-cookie';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { PERMISSION_STRUCTURE } from '../../../lib/permissionConfig';

function Toggle({ checked, onChange, disabled }) {
  return (
    <div
      onClick={() => !disabled && onChange(!checked)}
      role="switch"
      aria-checked={checked}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        width: 48,
        height: 26,
        borderRadius: 999,
        cursor: disabled ? 'not-allowed' : 'pointer',
        backgroundColor: checked ? '#15803D' : '#e2e8f0',
        transition: 'background-color 0.25s ease',
        flexShrink: 0,
        opacity: disabled ? 0.5 : 1,
        boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.12)',
      }}
    >
      <span
        style={{
          position: 'absolute',
          left: checked ? 24 : 2,
          width: 22,
          height: 22,
          borderRadius: '50%',
          backgroundColor: '#fff',
          transition: 'left 0.25s ease',
          boxShadow: '0 1px 4px rgba(0,0,0,0.22)',
        }}
      />
    </div>
  );
}

function ServiceConfigPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const churchIdFromQuery = searchParams.get('churchId');

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedChurch, setSelectedChurch] = useState('');
  const [churches, setChurches] = useState([]);
  const [coreFeatures, setCoreFeatures] = useState({
    dashboard: false,
    families: false,
    members: false,
    attendance: false,
    offerings: false,
    audit: false,
    newBelievers: false,
  });
  const [headingEnabled, setHeadingEnabled] = useState({
    coreFeatures: false,
    prayers: false,
    church: false,
    attendance: false,   // ← new attendance section heading
    ministries: false,
    visiting: false,
    stocks: false,
  });
  const [previousServiceStates, setPreviousServiceStates] = useState({});
  const [selectAll, setSelectAll] = useState(false);
  const [mounted, setMounted] = useState(false);

  const user = typeof window !== 'undefined' ? JSON.parse(Cookies.get('user') || '{}') : {};

  useEffect(() => { setMounted(true); }, []);

  // ─── Category key lists ───
  const PRAYER_SERVICE_KEYS = [
    'morning-devotion', 'cry-for-revival', 
 'rounds-prayer', 'ministers-prayer', 'blessing-prayer',
    'watchman-prayer', 'womens-prayer', 'discipleship-prayer', 'breaking-prayer',
    'gospel-ministry', 'bible-study', 'fasting-prayer', 'healing-prayer', 'preparation-prayer',
  ];

  const CHURCH_SERVICE_KEYS = [
    'sunday-mount', 'village-service',
    'service', 'promise', 'baby-dedication', 'baptism', 'marriage', 'funeral',
    'special-meeting', 'vision-fasting', 'fasting-40days', 'revival-prayer', 'event-prep',
  ];

  // Attendance section: Sunday attendance + minister attendances
  const ATTENDANCE_SERVICE_KEYS = [
    'attendance',
    'MainChurchMinisterAttendance',
    'PrayerRoomMinisterAttendance',
  ];

  const MANAGEMENT_SERVICE_KEYS = [
    'MainChurchMinister',
    'PrayerRoomMinister',
    'missionary-monthly-report',
  ];

  const VISITING_SERVICE_KEYS = ['care-cell', 'house-visiting', 'hospital-visiting'];

  const STOCKS_SERVICE_KEYS = ['stock-details', 'vehicle-maintained', 'genset-maintained', 'ac-maintained'];

  const ALLOWED_SERVICE_KEYS = new Set([
    ...PRAYER_SERVICE_KEYS,
    ...CHURCH_SERVICE_KEYS,
    ...ATTENDANCE_SERVICE_KEYS,
    ...MANAGEMENT_SERVICE_KEYS,
    ...VISITING_SERVICE_KEYS,
    ...STOCKS_SERVICE_KEYS,
  ]);

  const getCategoryByServiceKey = (key) => {
    // Map attendance keys to our new 'attendance' heading
    if (ATTENDANCE_SERVICE_KEYS.includes(key)) return { categoryId: 'attendance', category: { services: {} } };
    for (const [catId, category] of Object.entries(PERMISSION_STRUCTURE)) {
      if (category.services[key]) return { categoryId: catId, category };
    }
    return null;
  };

  const serviceKeyToLabel = (key, fallback) => {
    const map = {
      'cry-for-revival': 'A Cry for Revival',
      PrayerRoomMinister: 'Prayer Room Minister',
      MainChurchMinister: 'Main Church Minister',
      'missionary-monthly-report': 'Missionaries',
      'sunday-mount': 'Sunday Service',
      sunday: 'Sunday Service',
      village: 'Village Ministry Service',
      kids: "Kids' Ministry",
      'youth-boys': "Youth Boys' Ministry",
      'youth-girls': "Youth Girls' Ministry",
      'vision-fasting': 'Vision Fasting Prayer',
      'revival-prayer': 'Revival Prayer Meeting',
      'fasting-40days': '40 Days Fasting Prayer',
      'village-sunday-school': 'Village Sunday School',
      'village-prayer-cell': 'Village Prayer Cell',
      'village-service': 'Village Service',
      promise: 'Promise Service',
      baptism: 'Baptism Service',
      marriage: 'Marriage Service',
      funeral: 'Funeral Service',
      'event-prep': 'Event Preparations',
      'morning-devotion': 'Morning Devotion',
      'rounds-prayer': 'Rounds Prayer',
      'ministers-prayer': 'Ministers Prayer',
      'blessing-prayer': 'Blessing Prayer',
      'watchman-prayer': 'Watchman Prayer',
      'womens-prayer': "Women's Prayer",
      'discipleship-prayer': 'Discipleship Prayer',
      'breaking-prayer': 'Breaking Prayer',
      'gospel-ministry': 'Gospel Ministry',
      'bible-study': 'Bible Study',
      'fasting-prayer': 'Fasting Prayer',
      'healing-prayer': 'Healing Prayer',
      'preparation-prayer': 'Preparation Prayer',
      // Attendance keys
      attendance: 'Sunday Attendance',
      MainChurchMinisterAttendance: 'Main Church Minister Attendance',
      PrayerRoomMinisterAttendance: 'Prayer Room Minister Attendance',
      // Stocks keys
      'stock-details': 'Stock Details',
      'vehicle-maintained': 'Vehicle Maintained',
      'genset-maintained': 'Genset Maintained',
      'ac-maintained': 'AC Maintained',
    };
    return map[key] || fallback || key;
  };

  // Init
  useEffect(() => {
    if (!mounted) return;
    if (!['SYSTEM_ADMIN', 'SUPER_ADMIN'].includes(user?.role)) return;
    if (user?.role === 'SYSTEM_ADMIN') { fetchChurches(); return; }
    if (user?.role === 'SUPER_ADMIN') {
      const churchId = user?.churchId || '';
      if (churchId) setSelectedChurch(churchId);
    }

    // Add minimum delay to ensure loading overlay is visible
    const timeout = setTimeout(() => {
      setShowLoadingOverlay(false);
    }, 500);

    return () => clearTimeout(timeout);
  }, [mounted]);

  useEffect(() => {
    if (!mounted || user?.role !== 'SYSTEM_ADMIN') return;
    if (churchIdFromQuery) setSelectedChurch(churchIdFromQuery);
  }, [mounted, churchIdFromQuery, user?.role]);

  useEffect(() => {
    if (!mounted) return;
    if (!['SYSTEM_ADMIN', 'SUPER_ADMIN'].includes(user?.role)) return;
    if (selectedChurch) fetchServiceConfig();
  }, [mounted, selectedChurch]);

  // Sync "Select All"
  useEffect(() => {
    if (!mounted) return;
    if (!['SYSTEM_ADMIN', 'SUPER_ADMIN'].includes(user?.role)) return;
    const allCoreSelected = Object.values(coreFeatures).every(v => v === true);
    const allServicesSelected = services.length > 0 && services.every(s => s.enabled === true);
    setSelectAll(allCoreSelected && allServicesSelected);
  }, [mounted, coreFeatures, services]);

  if (!mounted || !['SYSTEM_ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    if (!mounted) return <div className="page-content"><h1>Loading...</h1></div>;
    return <div className="page-content"><h1>Access Denied</h1><p>Only System Admin or Super Admin can access this page.</p></div>;
  }

  const fetchChurches = async () => {
    try {
      const res = await api.get('/admin/churches');
      const list = Array.isArray(res.data) ? res.data : [];
      setChurches(list);
      const preferred =
        churchIdFromQuery && list.some((c) => c.id === churchIdFromQuery)
          ? churchIdFromQuery
          : list[0]?.id;
      if (preferred) setSelectedChurch(preferred);
    } catch (err) { console.error('Churches fetch failed:', err.message); }
  };

  const fetchServiceConfig = async (retryCount = 0) => {
    setLoading(true);
    try {
      const res = await api.get(`/church-config/${selectedChurch}`);
      const all = Array.isArray(res.data.services) ? res.data.services : [];

      // Build heading states from services - default all to false
      const headingStates = {
        coreFeatures: res.data.settings?.coreFeatures?.dashboard ?? false,
        prayers: false,
        church: false,
        attendance: false,
        ministries: false,
        visiting: false,
        stocks: false,
      };

      all.forEach(service => {
        if (!service.enabled) return;
        if (ATTENDANCE_SERVICE_KEYS.includes(service.key)) {
          headingStates.attendance = true;
          return;
        }
        const category = getCategoryByServiceKey(service.key);
        if (category) headingStates[category.categoryId] = true;
      });

      setHeadingEnabled(headingStates);

      const filtered = all
        .filter(s => {
          if (!s || !ALLOWED_SERVICE_KEYS.has(s.key)) return false;
          // Show all services for both SYSTEM_ADMIN and SUPER_ADMIN
          return true;
        })
        .map(s => ({
          ...s,
          enabled: !!s.enabled,
          label: serviceKeyToLabel(s.key, s.label),
        }));

      setServices(filtered);

      // Only set coreFeatures if they exist in the database, otherwise default all to false
      if (res.data.settings?.coreFeatures) {
        setCoreFeatures(res.data.settings.coreFeatures);
      } else {
        setCoreFeatures({
          dashboard: false,
          families: false,
          members: false,
          attendance: false,
          offerings: false,
          audit: false,
          newBelievers: false,
        });
      }
    } catch (err) {
      console.error('Service config fetch failed:', err.message);
      if (err.response?.status === 429 && retryCount < 3) {
        const delay = Math.pow(2, retryCount) * 1000;
        setMessage(`⏳ Too many requests. Retrying in ${delay / 1000}s...`);
        setTimeout(() => fetchServiceConfig(retryCount + 1), delay);
        return;
      }
      setMessage(
        err.response?.status === 429
          ? '❌ Too many requests. Please wait a moment and try again.'
          : `❌ Failed to load configuration: ${err.response?.data?.message || err.message}`
      );
    } finally {
      if (retryCount === 0) {
        setLoading(false);
        setShowLoadingOverlay(false);
      }
    }
  };

  const handleServiceToggle = (serviceKey, field, value) => {
    setServices(prev => prev.map(s => s.key === serviceKey ? { ...s, [field]: value } : s));
  };

  const handleSelectAll = () => {
    const next = !selectAll;
    setSelectAll(next);
    setCoreFeatures({
      dashboard: next, families: next, members: next,
      attendance: next, offerings: next, audit: next,
      newBelievers: next,
    });
    setHeadingEnabled({
      coreFeatures: next, prayers: next, church: next,
      attendance: next, ministries: next, visiting: next, stocks: next,
    });
    setServices(prev => prev.map(s => ({ ...s, enabled: next })));
  };

  const handleHeadingToggle = (headingId) => {
    const newState = !headingEnabled[headingId];
    setHeadingEnabled(prev => ({ ...prev, [headingId]: newState }));

    if (!newState) {
      // Save current service states before disabling
      let serviceKeysToDisable = [];
      if (headingId === 'attendance') {
        serviceKeysToDisable = ATTENDANCE_SERVICE_KEYS;
        setCoreFeatures(prev => ({ ...prev, attendance: false }));
      } else if (headingId === 'stocks') {
        serviceKeysToDisable = STOCKS_SERVICE_KEYS;
      } else {
        const category = PERMISSION_STRUCTURE[headingId];
        if (category) {
          serviceKeysToDisable = Object.keys(category.services);
        }
      }

      // Save the current enabled states for these services
      const currentStates = {};
      services.forEach(s => {
        if (serviceKeysToDisable.includes(s.key)) {
          currentStates[s.key] = s.enabled;
        }
      });
      setPreviousServiceStates(prev => ({ ...prev, [headingId]: currentStates }));

      // Disable the services
      setServices(prev =>
        prev.map(s => serviceKeysToDisable.includes(s.key) ? { ...s, enabled: false } : s)
      );
    } else {
      // Restore previous service states when re-enabling
      const savedStates = previousServiceStates[headingId] || {};
      setServices(prev =>
        prev.map(s => (savedStates.hasOwnProperty(s.key) ? { ...s, enabled: savedStates[s.key] } : s))
      );
    }
  };

  const handleSave = async () => {
    if (user.role === 'SUPER_ADMIN') return;

    // Enforce heading state before saving
    const finalServices = services.map(service => {
      if (ATTENDANCE_SERVICE_KEYS.includes(service.key) && headingEnabled['attendance'] === false) {
        return { ...service, enabled: false };
      }
      const categoryInfo = getCategoryByServiceKey(service.key);
      if (categoryInfo && headingEnabled[categoryInfo.categoryId] === false) {
        return { ...service, enabled: false };
      }
      return service;
    });

    // Check if at least one service is enabled
    const hasEnabledService = finalServices.some(s => s.enabled);
    const hasEnabledCoreFeature = Object.values(coreFeatures).some(v => v === true);
    
    if (!hasEnabledService && !hasEnabledCoreFeature) {
      setMessage('❌ Please select at least one service or core feature before saving');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      const servicesData = {};
      finalServices.forEach(({ key, enabled, frequency, customSettings }) => {
        servicesData[key] = {
          enabled,
          frequency: frequency || null,
          customSettings: customSettings || {},
        };
      });

      const auditLog = {
        modifiedBy: user.id,
        modifiedByRole: user.role,
        modifiedAt: new Date().toISOString(),
        changes: { services: servicesData, coreFeatures, headingEnabled },
      };

      // Dashboard is always mandatory for super admin
      const coreFeaturesForBackend = {
        ...coreFeatures,
        dashboard: true,
      };

      await api.put(`/church-config/${selectedChurch}`, {
        services: servicesData,
        settings: { coreFeatures: coreFeaturesForBackend, headingEnabled },
        auditLog,
      });
      setMessage('✅ Service configuration saved successfully!');
      setTimeout(() => { router.push('/dashboard/churches'); }, 1500);
    } catch (err) {
      setMessage(err.response?.data?.message || '❌ Failed to save configuration');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const groupedServices = services.reduce((acc, service) => {
    // Route attendance services to their own group
    if (ATTENDANCE_SERVICE_KEYS.includes(service.key)) {
      if (!acc['attendance']) acc['attendance'] = [];
      acc['attendance'].push(service);
    } else if (STOCKS_SERVICE_KEYS.includes(service.key)) {
      // Route stocks services to their own group
      if (!acc['stocks']) acc['stocks'] = [];
      acc['stocks'].push(service);
    } else {
      if (!acc[service.category]) acc[service.category] = [];
      acc[service.category].push(service);
    }
    return acc;
  }, {});

  const categoryIcons = {
    prayers: '✦',
    church: '⛪',
    attendance: '📋',
    ministries: '👥',
    visiting: '🏠',
    stocks: '📦',
  };

  const categoryLabels = {
    prayers: 'Prayer Services',
    church: 'Church Services',
    attendance: 'Attendance',
    ministries: 'Management',
    visiting: 'Visiting in Believers',
    stocks: 'Stocks',
  };

  // attendance comes after church, before ministries
  const categoryOrder = ['prayers', 'church', 'attendance', 'ministries', 'visiting', 'stocks'];

  const sortByKeyOrder = (items, keyOrder) => {
    const idx = new Map(keyOrder.map((k, i) => [k, i]));
    return [...items].sort((a, b) => {
      const ai = idx.has(a.key) ? idx.get(a.key) : 9999;
      const bi = idx.has(b.key) ? idx.get(b.key) : 9999;
      return ai - bi;
    });
  };

  const getOrderedServicesForCategory = (category, items) => {
    if (category === 'prayers') return sortByKeyOrder(items, PRAYER_SERVICE_KEYS);
    if (category === 'church') return sortByKeyOrder(items, CHURCH_SERVICE_KEYS);
    if (category === 'attendance') return sortByKeyOrder(items, ATTENDANCE_SERVICE_KEYS);
    if (category === 'ministries') return sortByKeyOrder(items, MANAGEMENT_SERVICE_KEYS);
    if (category === 'visiting') return sortByKeyOrder(items, VISITING_SERVICE_KEYS);
    if (category === 'stocks') return sortByKeyOrder(items, STOCKS_SERVICE_KEYS);
    return items;
  };

  if (loading) {
    return (
      <>
        {showLoadingOverlay && <LoadingOverlay message="Loading service configuration…" />}
        <div className="page-content"><h1>Service Configuration</h1><p>Loading service configuration...</p></div>
      </>
    );
  }

  const styles = {
    page: {
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      backgroundColor: '#f1f5f9',
      minHeight: '100vh',
      padding: '32px',
    },
    outerCard: {
      backgroundColor: '#fff',
      overflow: 'hidden',
      margin: '0 auto',
    },
    headerRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '18px 24px',
      borderBottom: '1px solid #eef0f3',
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: 600,
      color: '#0f172a',
      margin: 0,
    },
    selectAllBtn: {
      display: 'flex',
      alignItems: 'center',
      gap: 7,
      padding: '7px 14px',
      borderRadius: 8,
      border: '1px solid #cbd5e1',
      backgroundColor: '#fff',
      color: '#334155',
      fontSize: 13,
      fontWeight: 500,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    },
    selectAllIcon: {
      width: 16,
      height: 16,
      borderRadius: 3,
      border: '1.5px solid #94a3b8',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: selectAll ? '#1e293b' : '#fff',
    },
    body: { padding: 0 },
    categorySection: { marginTop: 0 },
    categoryHeader: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '16px 20px 12px',
      backgroundColor: '#f8fafc',
      borderTop: '1px solid #eef0f3',
      borderBottom: '1px solid #eef0f3',
    },
    categoryIcon: { fontSize: 13, color: '#64748b' },
    categoryLabel: {
      fontSize: 13,
      fontWeight: 600,
      color: '#374151',
      margin: 0,
      letterSpacing: '0.01em',
    },
    serviceGrid: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      borderTop: '1px solid #eef0f3',
    },
    serviceRow: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '15px 20px',
      borderBottom: '1px solid #eef0f3',
      minHeight: 54,
    },
    serviceLabel: {
      fontSize: 14,
      color: '#1e293b',
      fontWeight: 400,
      flex: 1,
      paddingRight: 12,
    },
    serviceRowLeft: { borderRight: '1px solid #eef0f3' },
    saveRow: {
      display: 'flex',
      justifyContent: 'flex-end',
      padding: '20px 24px',
      borderTop: '1px solid #eef0f3',
    },
    saveBtn: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '11px 24px',
      borderRadius: 8,
      border: 'none',
      backgroundColor: '#1e293b',
      color: '#fff',
      fontSize: 14,
      fontWeight: 500,
      cursor: 'pointer',
    },
    saveBtnDisabled: { opacity: 0.6, cursor: 'not-allowed' },
    churchSelect: {
      padding: '8px 12px',
      borderRadius: 8,
      border: '1px solid #cbd5e1',
      fontSize: 14,
      color: '#1e293b',
      width: 280,
    },
    churchSelectWrap: {
      padding: '16px 24px',
      borderBottom: '1px solid #eef0f3',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    },
    msg: (isSuccess) => ({
      padding: '10px 16px',
      margin: '16px 24px 0',
      borderRadius: 8,
      fontSize: 13,
      backgroundColor: isSuccess ? '#dcfce7' : '#fee2e2',
      color: isSuccess ? '#166534' : '#991b1b',
    }),
  };

  const fromCreate = searchParams.get('from') === 'create';

  return (
    <div style={styles.page} className="page-content">
     

      <div style={styles.outerCard}>
        {/* Header */}
        <div style={styles.headerRow}>
          <h2 style={styles.headerTitle}>Enable form option</h2>
          <button style={styles.selectAllBtn} onClick={handleSelectAll} disabled={user.role === 'SUPER_ADMIN'}>
            <span style={styles.selectAllIcon}>
              {selectAll && (
                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                  <path d="M1 4L3.5 6.5L9 1" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            Select All
          </button>
        </div>

        {/* Church selector (SYSTEM_ADMIN only) */}
        {user.role === 'SYSTEM_ADMIN' && churches.length > 0 && (
          <div style={styles.churchSelectWrap}>
            <label style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>Church:</label>
            <select value={selectedChurch} onChange={(e) => setSelectedChurch(e.target.value)} style={styles.churchSelect}>
              {churches.map(church => <option key={church.id} value={church.id}>{church.name}</option>)}
            </select>
          </div>
        )}

        {/* Message */}
        {message && <div style={styles.msg(message.startsWith('✅'))}>{message}</div>}

        {/* ─── Core Features — SYSTEM_ADMIN ─── */}
        {user.role === 'SYSTEM_ADMIN' && (
          <div style={styles.body}>
            <div style={styles.categorySection}>
              <div style={styles.categoryHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                  <span style={styles.categoryIcon}>⚙️</span>
                  <span style={styles.categoryLabel}>Core Features</span>
                </div>
                <Toggle checked={headingEnabled.coreFeatures} onChange={() => handleHeadingToggle('coreFeatures')} />
              </div>
              {headingEnabled.coreFeatures && (
                <div style={styles.serviceGrid}>
                  {[
                    { key: 'families', label: 'Families' },
                    { key: 'members', label: 'Members' },
                    { key: 'offerings', label: 'Offerings' },
                    { key: 'audit', label: 'Audit' },
                    { key: 'newBelievers', label: 'New Believers' },
                  ].map((feature, idx, arr) => (
                    <div key={feature.key} style={{
                      ...styles.serviceRow,
                      ...(idx % 2 === 0 ? styles.serviceRowLeft : {}),
                      borderBottom: idx >= arr.length - (arr.length % 2 === 0 ? 2 : 1) ? 'none' : '1px solid #eef0f3',
                    }}>
                      <span style={styles.serviceLabel}>{feature.label}</span>
                      <Toggle checked={coreFeatures[feature.key]} onChange={(val) => setCoreFeatures(prev => ({ ...prev, [feature.key]: val }))} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── Core Features — SUPER_ADMIN (read-only) ─── */}
        {user.role === 'SUPER_ADMIN' && headingEnabled.coreFeatures && (
          <div style={styles.body}>
            <div style={styles.categorySection}>
              <div style={styles.categoryHeader}>
                <span style={styles.categoryIcon}>⚙️</span>
                <span style={styles.categoryLabel}>Core Features</span>
              </div>
              <div style={styles.serviceGrid}>
                {[
                  { key: 'families', label: 'Families' },
                  { key: 'members', label: 'Members' },
                  { key: 'offerings', label: 'Offerings' },
                  { key: 'audit', label: 'Audit' },
                  { key: 'newBelievers', label: 'New Believers' },
                ]
                  .filter(f => !!coreFeatures[f.key])
                  .map((feature, idx, arr) => (
                    <div key={feature.key} style={{
                      ...styles.serviceRow,
                      ...(idx % 2 === 0 ? styles.serviceRowLeft : {}),
                      borderBottom: idx >= arr.length - (arr.length % 2 === 0 ? 2 : 1) ? 'none' : '1px solid #eef0f3',
                    }}>
                      <span style={styles.serviceLabel}>{feature.label}</span>
                      <Toggle checked={!!coreFeatures[feature.key]} onChange={() => { }} disabled={true} />
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── Service Categories (including new Attendance) ─── */}
        <div style={styles.body}>
          {categoryOrder
            .filter(cat => {
              if (user.role === 'SYSTEM_ADMIN') return true;
              return !!headingEnabled[cat];
            })
            .map((category) => {
              // For attendance category, build services differently
              let categoryServices = [];
              if (category === 'attendance') {
                if (user.role === 'SYSTEM_ADMIN') {
                  // Show all three attendance options; map to service objects
                  categoryServices = ATTENDANCE_SERVICE_KEYS.map(key => {
                    const existing = services.find(s => s.key === key);
                    return existing || { key, label: serviceKeyToLabel(key), enabled: false, category: 'attendance' };
                  });
                } else {
                  // SUPER_ADMIN: only show those that are enabled from server
                  categoryServices = getOrderedServicesForCategory(
                    category,
                    groupedServices['attendance'] || []
                  ).filter(s => !!s.enabled);
                }
              } else {
                categoryServices = getOrderedServicesForCategory(
                  category,
                  groupedServices[category] || []
                );
              }

              // For SUPER_ADMIN, skip empty categories
              if (user.role === 'SUPER_ADMIN' && categoryServices.length === 0) return null;

              const pairs = [];
              for (let i = 0; i < categoryServices.length; i += 2) {
                pairs.push([categoryServices[i], categoryServices[i + 1] || null]);
              }

              return (
                <div key={category} style={styles.categorySection}>
                  <div style={styles.categoryHeader}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                      <span style={styles.categoryIcon}>{categoryIcons[category]}</span>
                      <span style={styles.categoryLabel}>{categoryLabels[category]}</span>
                    </div>
                    {user.role === 'SYSTEM_ADMIN' && (
                      <Toggle
                        checked={!!headingEnabled[category]}
                        onChange={() => handleHeadingToggle(category)}
                      />
                    )}
                  </div>

                  {!!headingEnabled[category] && (
                    <div>
                      {pairs.map((pair, pairIdx) => (
                        <div key={pairIdx}>
                          <div style={styles.serviceGrid}>
                            {pair.map((service, colIdx) => {
                              if (!service || (user.role === 'SUPER_ADMIN' && !service.enabled)) {
                                return (
                                  <div key={service?.key || `empty-${colIdx}`} style={{
                                    ...styles.serviceRow,
                                    ...(colIdx === 0 ? styles.serviceRowLeft : {}),
                                  }} />
                                );
                              }
                              const isLast = pairIdx === pairs.length - 1;
                              return (
                                <div key={service.key} style={{
                                  ...styles.serviceRow,
                                  ...(colIdx === 0 ? styles.serviceRowLeft : {}),
                                  borderBottom: isLast ? 'none' : '1px solid #eef0f3',
                                }}>
                                  <span style={styles.serviceLabel}>{service.label}</span>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <Toggle
                                      checked={!!service.enabled}
                                      onChange={(val) => handleServiceToggle(service.key, 'enabled', val)}
                                      disabled={user.role === 'SUPER_ADMIN'}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>

        {/* Save Button */}
        <div style={styles.saveRow}>
          <button
            style={{ ...styles.saveBtn, ...(saving || user.role === 'SUPER_ADMIN' ? styles.saveBtnDisabled : {}) }}
            onClick={handleSave}
            disabled={saving || user.role === 'SUPER_ADMIN'}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M13 2H4L2 4v9a1 1 0 001 1h10a1 1 0 001-1V3a1 1 0 00-1-1z" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M5 2v4h6V2M5 9h6" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {saving ? 'Saving...' : 'Save Enabled Forms'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ServiceConfigPage() {
  return (
    <Suspense fallback={<div className="page-content"><h1>Loading...</h1></div>}>
      <ServiceConfigPageContent />
    </Suspense>
  );
}