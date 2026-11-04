'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../lib/api';
import Cookies from 'js-cookie';

// Toggle Switch Component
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

export default function ServiceConfigModal({ open, church, onClose, onSave }) {
  const router = useRouter();
  const user = typeof window !== 'undefined' ? JSON.parse(Cookies.get('user') || '{}') : {};
  const modalBodyRef = useRef(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [coreFeatures, setCoreFeatures] = useState({
    dashboard: true,
    families: true,
    members: true,
    attendance: true,
    sundayAttendance: true,
    mainChurchMinisterAttendance: true,
    prayerRoomMinisterAttendance: true,
    offerings: true,
    audit: true,
    newBelievers: true,
  });
  const [selectAll, setSelectAll] = useState(true);

  const PRAYER_SERVICE_KEYS = [
    'morning-devotion',
    'cry-for-revival',
    'vision-fasting',
    'revival-prayer',
    'fasting-40days',
    'rounds-prayer',
    'ministers-prayer',
    'blessing-prayer',
    'watchman-prayer',
    'womens-prayer',
    'discipleship-prayer',
    'breaking-prayer',
    'gospel-ministry',
    'bible-study',
    'fasting-prayer',
    'healing-prayer',
    'preparation-prayer',
  ];

  const CHURCH_SERVICE_KEYS = [
    'sunday-mount',
    'sunday',
    'village',
    'village-sunday-school',
    'village-service',
    'promise-service',
    'promise',
    'baby-dedication',
    'baptism-service',
    'baptism',
    'marriage-service',
    'marriage',
    'funeral-service',
    'funeral',
    'special-meeting',
    'vision-fasting-prayer',
    '40-days-fasting-prayer',
    'revival-prayer-meeting',
    'event-preparations',
    'event-prep',
  ];

  const MANAGEMENT_SERVICE_KEYS = ['MainChurchMinister', 'PrayerRoomMinister', 'missionary-monthly-report'];

  const VISITING_SERVICE_KEYS = ['care-cell', 'house-visiting', 'hospital-visiting'];

  const STOCKS_SERVICE_KEYS = ['stock-details', 'vehicle-maintained', 'genset-maintained', 'ac-maintained'];

  const ALLOWED_SERVICE_KEYS = new Set([
    ...PRAYER_SERVICE_KEYS,
    ...CHURCH_SERVICE_KEYS,
    ...MANAGEMENT_SERVICE_KEYS,
    ...VISITING_SERVICE_KEYS,
    ...STOCKS_SERVICE_KEYS,
  ]);

  // Stock services are direct menu items, not grouped under a category
  const STOCKS_DIRECT_ITEMS = ['stock-details', 'vehicle-maintained', 'genset-maintained', 'ac-maintained'];

  const serviceKeyToLabel = (key, fallback) => {
    if (key === 'cry-for-revival') return 'A Cry for Revival';
    if (key === 'PrayerRoomMinister') return 'Prayer Room Minister';
    if (key === 'MainChurchMinister') return 'Main Church Minister';
    if (key === 'missionary-monthly-report') return 'Missionaries';
    if (key === 'sunday-mount') return 'Sunday Service';
    if (key === 'vision-fasting') return 'Vision Fasting Prayer';
    if (key === 'revival-prayer') return 'Revival Prayer Meeting';
    if (key === 'fasting-40days') return '40 Days Fasting Prayer';
    if (key === 'village-sunday-school') return 'Village Sunday School';
    if (key === 'village-service') return 'Village Service';
    if (key === 'promise') return 'Promise Service';
    if (key === 'baptism') return 'Baptism Service';
    if (key === 'marriage') return 'Marriage Service';
    if (key === 'funeral') return 'Funeral Service';
    if (key === 'event-prep') return 'Event Preparations';
    if (key === 'morning-devotion') return 'Morning Devotion';
    if (key === 'rounds-prayer') return 'Rounds Prayer';
    if (key === 'ministers-prayer') return 'Ministers Prayer';
    if (key === 'blessing-prayer') return 'Blessing Prayer';
    if (key === 'watchman-prayer') return 'Watchman Prayer';
    if (key === 'womens-prayer') return "Women's Prayer";
    if (key === 'discipleship-prayer') return 'Discipleship Prayer';
    if (key === 'breaking-prayer') return 'Breaking Prayer';
    if (key === 'gospel-ministry') return 'Gospel Ministry';
    if (key === 'bible-study') return 'Bible Study';
    if (key === 'fasting-prayer') return 'Fasting Prayer';
    if (key === 'healing-prayer') return 'Healing Prayer';
    if (key === 'preparation-prayer') return 'Preparation Prayer';
    if (key === 'new-believers') return 'New Believers';
    return fallback;
  };

  // Load service config when modal opens
  useEffect(() => {
    if (open && church?.id) {
      fetchServiceConfig();
    }
  }, [open, church]);

  // Sync "Select All" checkbox with current state
  useEffect(() => {
    const allCoreFeaturesSelected = Object.values(coreFeatures).every(value => value === true);
    const allServicesSelected = services.length > 0 && services.every(service => service.enabled === true);
    setSelectAll(allCoreFeaturesSelected && allServicesSelected);
  }, [coreFeatures, services]);

  const fetchServiceConfig = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/church-config/${church.id}`);
      const all = Array.isArray(res.data.services) ? res.data.services : [];
      // For SUPER_ADMIN, only show enabled services
      const filtered = all
        .filter((s) => {
          if (!s || !ALLOWED_SERVICE_KEYS.has(s.key)) return false;
          return true;
        })
        .map((s) => ({ ...s, label: serviceKeyToLabel(s.key, s.label) }));
      setServices(filtered);
      if (res.data.settings && res.data.settings.coreFeatures) {
        const loadedFeatures = res.data.settings.coreFeatures;
        // Read attendance states from services array, not from coreFeatures
        const attendanceService = all.find(s => s.key === 'attendance');
        const mainChurchAttendanceService = all.find(s => s.key === 'MainChurchMinisterAttendance');
        const prayerRoomAttendanceService = all.find(s => s.key === 'PrayerRoomMinisterAttendance');
        
        setCoreFeatures({
          ...loadedFeatures,
          sundayAttendance: attendanceService?.enabled ?? false,
          mainChurchMinisterAttendance: mainChurchAttendanceService?.enabled ?? false,
          prayerRoomMinisterAttendance: prayerRoomAttendanceService?.enabled ?? false,
        });
      }
      setMessage('');
    } catch (err) {
      console.error('❌ Failed to fetch service config:', err);
      setMessage(`❌ Failed to load configuration: ${err.response?.data?.message || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleServiceToggle = (serviceKey, field, value) => {
    setServices(prev =>
      prev.map(service =>
        service.key === serviceKey ? { ...service, [field]: value } : service
      )
    );
  };

  const handleSelectAll = () => {
    const newSelectAllState = !selectAll;
    setSelectAll(newSelectAllState);
    setCoreFeatures({
      dashboard: newSelectAllState,
      families: newSelectAllState,
      members: newSelectAllState,
      attendance: newSelectAllState,
      sundayAttendance: newSelectAllState,
      mainChurchMinisterAttendance: newSelectAllState,
      prayerRoomMinisterAttendance: newSelectAllState,
      offerings: newSelectAllState,
      audit: newSelectAllState,
      newBelievers: newSelectAllState,
    });
    setServices(prev => prev.map(service => ({ ...service, enabled: newSelectAllState })));
  };

  const handleSave = async () => {
    // Check if at least one service is enabled
    const hasEnabledService = services.some(s => s.enabled);
    if (!hasEnabledService) {
      setMessage('❌ Please select any one of the service');
      if (modalBodyRef.current) {
        modalBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      const servicesData = {};
      services.forEach(({ key, enabled, frequency, customSettings }) => {
        servicesData[key] = { enabled, frequency: frequency || null, customSettings: customSettings || {} };
      });

      // Always explicitly set attendance service states so the backend
      // receives the correct enabled flag even when toggled OFF.
      // These keys are not in ALLOWED_SERVICE_KEYS so they never appear in
      // the services[] state — we must inject them here unconditionally.
      servicesData['attendance'] = {
        ...(servicesData['attendance'] || {}),
        enabled: !!coreFeatures.sundayAttendance,
        frequency: servicesData['attendance']?.frequency ?? null,
        customSettings: servicesData['attendance']?.customSettings ?? {},
      };

      servicesData['MainChurchMinisterAttendance'] = {
        ...(servicesData['MainChurchMinisterAttendance'] || {}),
        enabled: !!coreFeatures.mainChurchMinisterAttendance,
        frequency: servicesData['MainChurchMinisterAttendance']?.frequency ?? null,
        customSettings: servicesData['MainChurchMinisterAttendance']?.customSettings ?? {},
      };

      servicesData['PrayerRoomMinisterAttendance'] = {
        ...(servicesData['PrayerRoomMinisterAttendance'] || {}),
        enabled: !!coreFeatures.prayerRoomMinisterAttendance,
        frequency: servicesData['PrayerRoomMinisterAttendance']?.frequency ?? null,
        customSettings: servicesData['PrayerRoomMinisterAttendance']?.customSettings ?? {},
      };

      // Prepare coreFeatures for backend
      // Set the top-level `attendance` flag based on any of the three attendance toggles being on
      const coreFeaturesForBackend = {
        ...coreFeatures,
        dashboard: true, // Dashboard is always mandatory
        attendance:
          coreFeatures.sundayAttendance ||
          coreFeatures.mainChurchMinisterAttendance ||
          coreFeatures.prayerRoomMinisterAttendance,
      };

      // Remove the UI-only granular attendance fields before sending to backend
      delete coreFeaturesForBackend.sundayAttendance;
      delete coreFeaturesForBackend.mainChurchMinisterAttendance;
      delete coreFeaturesForBackend.prayerRoomMinisterAttendance;

      await api.put(`/church-config/${church.id}`, {
        services: servicesData,
        settings: { coreFeatures: coreFeaturesForBackend },
      });
      setMessage('✅ Service configuration saved successfully!');
      if (onSave) onSave();
      setTimeout(() => {
        onClose();
        router.push('/dashboard/churches');
      }, 1500);
    } catch (err) {
      setMessage(err.response?.data?.message || '❌ Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const groupedServices = services.reduce((acc, service) => {
    if (!acc[service.category]) acc[service.category] = [];
    acc[service.category].push(service);
    return acc;
  }, {});

  const categoryIcons = {
    prayers: '✦',
    church: '⛪',
    ministries: '👥',
    visiting: '🏠',
    stocks: '📦',
  };

  const categoryLabels = {
    prayers: 'Prayer Services',
    church: 'Church Services',
    ministries: 'Management',
    visiting: 'Visiting in Believers',
    stocks: 'Stocks',
  };

  const categoryOrder = ['prayers', 'church', 'ministries', 'visiting', 'stocks'];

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
    if (category === 'ministries') return sortByKeyOrder(items, MANAGEMENT_SERVICE_KEYS);
    if (category === 'visiting') return sortByKeyOrder(items, VISITING_SERVICE_KEYS);
    if (category === 'stocks') return sortByKeyOrder(items, STOCKS_SERVICE_KEYS);
    return items;
  };

  if (!open) return null;

  const styles = {
    overlay: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      animation: 'fadeIn 0.2s ease',
    },
    modal: {
      backgroundColor: '#fff',
      borderRadius: 16,
      maxWidth: 900,
      width: '95%',
      maxHeight: '90vh',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      overflow: 'hidden',
      animation: 'slideIn 0.3s ease',
    },
    header: {
      padding: '24px 28px',
      borderBottom: '1px solid #e5e7eb',
      backgroundColor: '#f9fafb',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: 700,
      color: '#111827',
      margin: 0,
    },
    closeButton: {
      background: 'none',
      border: 'none',
      fontSize: 28,
      cursor: 'pointer',
      color: '#6b7280',
      width: 36,
      height: 36,
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'all 0.2s',
    },
    body: {
      flex: 1,
      overflowY: 'auto',
      padding: '24px 28px',
    },
    churchDetails: {
      backgroundColor: '#f0f9ff',
      borderRadius: 12,
      padding: '20px',
      marginBottom: 24,
      border: '1px solid #bae6fd',
    },
    churchDetailsTitle: {
      fontSize: 14,
      fontWeight: 600,
      color: '#0369a1',
      margin: '0 0 12px 0',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
    },
    churchDetailRow: {
      display: 'flex',
      marginBottom: 8,
      fontSize: 14,
    },
    churchDetailLabel: {
      fontWeight: 600,
      color: '#475569',
      width: 120,
      flexShrink: 0,
    },
    churchDetailValue: {
      color: '#1e293b',
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: 700,
      color: '#111827',
      margin: '0 0 16px 0',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
    },
    selectAllBtn: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '8px 16px',
      borderRadius: 8,
      border: '1px solid #d1d5db',
      backgroundColor: '#fff',
      color: '#374151',
      fontSize: 13,
      fontWeight: 500,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      transition: 'all 0.2s',
    },
    selectAllIcon: {
      width: 18,
      height: 18,
      borderRadius: 4,
      border: '1.5px solid #9ca3af',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: selectAll ? '#1f2937' : '#fff',
    },
    categoryHeader: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '16px 20px',
      backgroundColor: '#f8fafc',
      borderTop: '1px solid #e5e7eb',
      borderBottom: '1px solid #e5e7eb',
      marginTop: 0,
    },
    categoryIcon: {
      fontSize: 16,
      color: '#64748b',
    },
    categoryLabel: {
      fontSize: 14,
      fontWeight: 600,
      color: '#374151',
      margin: 0,
      letterSpacing: '0.01em',
    },
    serviceGrid: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      borderTop: '1px solid #e5e7eb',
    },
    serviceRow: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '14px 20px',
      borderBottom: '1px solid #e5e7eb',
      minHeight: 52,
    },
    serviceLabel: {
      fontSize: 14,
      color: '#1e293b',
      fontWeight: 400,
      flex: 1,
      paddingRight: 12,
    },
    serviceRowLeft: {
      borderRight: '1px solid #e5e7eb',
    },
    footer: {
      padding: '20px 28px',
      borderTop: '1px solid #e5e7eb',
      backgroundColor: '#f9fafb',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    cancelButton: {
      padding: '12px 24px',
      borderRadius: 8,
      border: '1px solid #d1d5db',
      backgroundColor: '#fff',
      color: '#374151',
      fontSize: 14,
      fontWeight: 500,
      cursor: 'pointer',
      transition: 'all 0.2s',
    },
    saveButton: {
      padding: '12px 24px',
      borderRadius: 8,
      border: 'none',
      backgroundColor: '#1f2937',
      color: '#fff',
      fontSize: 14,
      fontWeight: 500,
      cursor: 'pointer',
      transition: 'all 0.2s',
      opacity: saving ? 0.6 : 1,
    },
    message: (isSuccess) => ({
      padding: '12px 16px',
      marginBottom: 16,
      borderRadius: 8,
      fontSize: 13,
      backgroundColor: isSuccess ? '#dcfce7' : '#fee2e2',
      color: isSuccess ? '#166534' : '#991b1b',
    }),
  };

  return (
    <div style={styles.overlay} onClick={() => !saving && onClose()}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <h2 style={styles.headerTitle}>
            Service Configuration - {church?.name || 'Church'}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              style={styles.selectAllBtn}
              onClick={handleSelectAll}
              disabled={saving || loading}
            >
              <span style={styles.selectAllIcon}>
                {selectAll && (
                  <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
                    <path d="M1 5L4 8L11 1" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              Select All
            </button>
            <button
              style={styles.closeButton}
              onClick={() => !saving && onClose()}
              disabled={saving}
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={styles.body} ref={modalBodyRef}>
          {/* Church Details */}
          <div style={styles.churchDetails}>
            <h3 style={styles.churchDetailsTitle}>Church Details</h3>
            <div style={styles.churchDetailRow}>
              <span style={styles.churchDetailLabel}>Name:</span>
              <span style={styles.churchDetailValue}>{church?.name || '—'}</span>
            </div>
            <div style={styles.churchDetailRow}>
              <span style={styles.churchDetailLabel}>Email:</span>
              <span style={styles.churchDetailValue}>{church?.email || '—'}</span>
            </div>
            <div style={styles.churchDetailRow}>
              <span style={styles.churchDetailLabel}>Phone:</span>
              <span style={styles.churchDetailValue}>{church?.phone || '—'}</span>
            </div>
            <div style={styles.churchDetailRow}>
              <span style={styles.churchDetailLabel}>Address:</span>
              <span style={styles.churchDetailValue}>{church?.address || '—'}, {church?.city || '—'}</span>
            </div>
          </div>

          {/* Message */}
          {message && (
            <div style={styles.message(message.startsWith('✅'))}>{message}</div>
          )}

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
              Loading service configuration...
            </div>
          ) : (
            <>
              {/* Service Configuration Section */}
              <h4 style={styles.sectionTitle}>
                <span>⚙️</span>
                Service Configuration
              </h4>

              {/* Core Features */}
              {user.role === 'SYSTEM_ADMIN' && (
                <div style={{ marginBottom: 24 }}>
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
                    ].map((feature, idx, arr) => (
                      <div
                        key={feature.key}
                        style={{
                          ...styles.serviceRow,
                          ...(idx % 2 === 0 ? styles.serviceRowLeft : {}),
                          borderBottom: idx >= arr.length - (arr.length % 2 === 0 ? 2 : 1) ? 'none' : '1px solid #e5e7eb',
                        }}
                      >
                        <span style={styles.serviceLabel}>{feature.label}</span>
                        <Toggle
                          checked={coreFeatures[feature.key]}
                          onChange={(val) => setCoreFeatures(prev => ({ ...prev, [feature.key]: val }))}
                        />
                      </div>
                    ))}
                  </div>
                  {/* Attendance Section */}
                  <div style={{ marginTop: 24 }}>
                    <div style={styles.categoryHeader}>
                      <span style={styles.categoryIcon}>📊</span>
                      <span style={styles.categoryLabel}>Attendance</span>
                    </div>
                    <div style={styles.serviceGrid}>
                      {[
                        { key: 'sundayAttendance', label: 'Sunday Attendance' },
                        { key: 'mainChurchMinisterAttendance', label: 'Main Church Minister Attendance' },
                        { key: 'prayerRoomMinisterAttendance', label: 'Prayer Room Minister Attendance' },
                      ].map((feature, idx, arr) => (
                        <div
                          key={feature.key}
                          style={{
                            ...styles.serviceRow,
                            ...(idx % 2 === 0 ? styles.serviceRowLeft : {}),
                            borderBottom: idx >= arr.length - (arr.length % 2 === 0 ? 2 : 1) ? 'none' : '1px solid #e5e7eb',
                          }}
                        >
                          <span style={styles.serviceLabel}>{feature.label}</span>
                          <Toggle
                            checked={coreFeatures[feature.key]}
                            onChange={(val) => setCoreFeatures(prev => ({ ...prev, [feature.key]: val }))}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SUPER_ADMIN Core Features - only enabled */}
              {user.role === 'SUPER_ADMIN' && (
                <div style={{ marginBottom: 24 }}>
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
                    .filter(feature => coreFeatures[feature.key])
                    .map((feature, idx, arr) => (
                      <div
                        key={feature.key}
                        style={{
                          ...styles.serviceRow,
                          ...(idx % 2 === 0 ? styles.serviceRowLeft : {}),
                          borderBottom: idx >= arr.length - (arr.length % 2 === 0 ? 2 : 1) ? 'none' : '1px solid #e5e7eb',
                        }}
                      >
                        <span style={styles.serviceLabel}>{feature.label}</span>
                        <Toggle
                          checked={coreFeatures[feature.key]}
                          onChange={(val) => setCoreFeatures(prev => ({ ...prev, [feature.key]: val }))}
                          disabled={true}
                        />
                      </div>
                    ))}
                  </div>
                  {/* Attendance Section */}
                  <div style={{ marginTop: 24 }}>
                    <div style={styles.categoryHeader}>
                      <span style={styles.categoryIcon}>📊</span>
                      <span style={styles.categoryLabel}>Attendance</span>
                    </div>
                    <div style={styles.serviceGrid}>
                      {[
                        { key: 'sundayAttendance', label: 'Sunday Attendance' },
                        { key: 'mainChurchMinisterAttendance', label: 'Main Church Minister Attendance' },
                        { key: 'prayerRoomMinisterAttendance', label: 'Prayer Room Minister Attendance' },
                      ]
                      .filter(feature => coreFeatures[feature.key])
                      .map((feature, idx, arr) => (
                        <div
                          key={feature.key}
                          style={{
                            ...styles.serviceRow,
                            ...(idx % 2 === 0 ? styles.serviceRowLeft : {}),
                            borderBottom: idx >= arr.length - (arr.length % 2 === 0 ? 2 : 1) ? 'none' : '1px solid #e5e7eb',
                          }}
                        >
                          <span style={styles.serviceLabel}>{feature.label}</span>
                          <Toggle
                            checked={coreFeatures[feature.key]}
                            onChange={(val) => setCoreFeatures(prev => ({ ...prev, [feature.key]: val }))}
                            disabled={true}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Service Categories */}
              {categoryOrder
                .filter((cat) => Array.isArray(groupedServices?.[cat]) && groupedServices[cat].length > 0)
                .map((category) => {
                  const categoryServices = getOrderedServicesForCategory(category, groupedServices[category] || []);
                  const pairs = [];
                  for (let i = 0; i < categoryServices.length; i += 2) {
                    pairs.push([categoryServices[i], categoryServices[i + 1] || null]);
                  }

                  return (
                    <div key={category} style={{ marginBottom: 24 }}>
                      <div style={styles.categoryHeader}>
                        <span style={styles.categoryIcon}>{categoryIcons[category]}</span>
                        <span style={styles.categoryLabel}>{categoryLabels[category]}</span>
                      </div>

                      <div>
                        {pairs.map((pair, pairIdx) => (
                          <div key={pairIdx}>
                            <div style={styles.serviceGrid}>
                              {pair.map((service, colIdx) => {
                                if (!service) {
                                  return <div key="empty" style={{ ...styles.serviceRow, ...(colIdx === 0 ? styles.serviceRowLeft : {}) }} />;
                                }
                                const isLast = pairIdx === pairs.length - 1;
                                return (
                                  <div
                                    key={service.key}
                                    style={{
                                      ...styles.serviceRow,
                                      ...(colIdx === 0 ? styles.serviceRowLeft : {}),
                                      borderBottom: isLast ? 'none' : '1px solid #e5e7eb',
                                    }}
                                  >
                                    <span style={styles.serviceLabel}>{service.label}</span>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                      <Toggle
                                        checked={service.enabled}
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
                    </div>
                  );
                })}
            </>
          )}
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          <button
            style={styles.cancelButton}
            onClick={() => !saving && onClose()}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            style={styles.saveButton}
            onClick={handleSave}
            disabled={saving || loading}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        <style>{`
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes slideIn {
            from { transform: translateY(-20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `}</style>
      </div>
    </div>
  );
}