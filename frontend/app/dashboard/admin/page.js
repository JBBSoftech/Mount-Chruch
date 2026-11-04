'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../../lib/api';
import Cookies from 'js-cookie';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import adminStyles from '../../../styles/admin.module.css';
import superAdminStyles from '../../../styles/adminSuper.module.css';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { useActionModal } from '../../../context/ActionModalContext';
import { useToast } from '../../../context/ToastContext';
import { usePageSearch, normalizeSearchQuery } from '../../../hooks/usePageSearch';
import Select from 'react-select';
import tamilNaduCitiesData from '../../../data/tamilnadu-cities.json';
import NameInputWithPrefix from '../../../components/ui/NameInputWithPrefix';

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
        backgroundColor: checked ? '#33598d' : '#e2e8f0',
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

const S = {
  page: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    color: '#1a2332',
  },
  formHeader: {
    paddingBottom: '1.5rem',
    borderBottom: '1px solid #e8eaed',
    marginBottom: '2.5rem',
  },
  formTitle: {
    fontSize: '1.35rem',
    fontWeight: 700,
    color: '#1a2332',
    margin: '0 0 0.35rem 0',
    letterSpacing: '-0.02em',
  },
  formSubtitle: {
    fontSize: '0.85rem',
    color: '#6b7280',
    margin: 0,
    lineHeight: 1.6,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '2rem',
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    backgroundColor: '#1a2332',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.8rem',
    fontWeight: 700,
    flexShrink: 0,
    letterSpacing: '0.02em',
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    color: '#1a2332',
    margin: 0,
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '2.5rem',
    alignItems: 'start',
    marginBottom: '1.5rem',
  },
  dropZone: {
    border: '2px dashed #b0b8c4',
    borderRadius: '8px',
    backgroundColor: '#f7f8fa',
    padding: '2.5rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'border-color 0.2s, background 0.2s',
    minHeight: 180,
    textAlign: 'center',
  },
  dropZoneActive: {
    borderColor: '#1a2332',
    backgroundColor: '#eef0f3',
  },
  dropZoneError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  dropText: {
    fontSize: '0.9rem',
    color: '#4b5563',
    margin: '0 0 0.25rem 0',
  },
  dropHint: {
    fontSize: '0.78rem',
    color: '#9ca3af',
    margin: 0,
  },
  browseLink: {
    color: '#1a2332',
    textDecoration: 'underline',
    cursor: 'pointer',
    fontWeight: 500,
  },
  fieldGroup: {
    marginBottom: '1.75rem',
  },
  fieldLabel: {
    display: 'block',
    fontSize: '0.65rem',
    fontWeight: 700,
    letterSpacing: '0.08em',
    color: '#374151',
    marginBottom: '0.45rem',
    textTransform: 'uppercase',
  },
  required: {
    color: '#ef4444',
    marginLeft: 2,
  },
  underlineInput: {
    width: '100%',
    border: 'none',
    borderBottom: '1.5px solid #d1d5db',
    outline: 'none',
    padding: '0.4rem 0',
    fontSize: '0.85rem',
    color: '#1a2332',
    backgroundColor: 'transparent',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box',
  },
  phoneRow: {
    display: 'flex',
    alignItems: 'flex-end',
    borderBottom: '1.5px solid #d1d5db',
    paddingBottom: '0.5rem',
  },
  phonePrefix: {
    backgroundColor: '#f3f4f6',
    border: '1px solid #e5e7eb',
    borderRadius: '4px',
    padding: '0.4rem 0.75rem',
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#374151',
    marginRight: '0.75rem',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  phoneInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    fontSize: '0.85rem',
    color: '#1a2332',
    backgroundColor: 'transparent',
    padding: '0.3rem 0',
  },
  passwordRow: {
    position: 'relative',
    borderBottom: '1.5px solid #d1d5db',
  },
  passwordInput: {
    width: '100%',
    border: 'none',
    outline: 'none',
    padding: '0.4rem 2rem 0.4rem 0',
    fontSize: '0.85rem',
    color: '#1a2332',
    backgroundColor: 'transparent',
    boxSizing: 'border-box',
  },
  eyeBtn: {
    position: 'absolute',
    right: 0,
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#6b7280',
    padding: '0.25rem',
    display: 'flex',
    alignItems: 'center',
  },
  passwordHint: {
    fontSize: '0.75rem',
    color: '#9ca3af',
    marginTop: '0.4rem',
  },
  divider: {
    border: 'none',
    borderTop: '1px solid #e8eaed',
    margin: '2.5rem 0',
  },
  submitBtn: {
    backgroundColor: '#1a2332',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '0.85rem 2.5rem',
    fontSize: '0.95rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background 0.2s',
    letterSpacing: '0.01em',
  },
  submitBtnDisabled: {
    backgroundColor: '#9ca3af',
    cursor: 'not-allowed',
  },
  logoPreview: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    maxHeight: 140,
    borderRadius: 4,
  },
};

// ─── Image validation constants ───
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGE_SIZE_LABEL = '5MB';

// ─── Service category key lists (used only for grouping display, NOT for hardcoding assignment) ───
const PRAYER_SERVICE_KEYS = [
  'morning-devotion', 'cry-for-revival', 'rounds-prayer', 'ministers-prayer',
  'blessing-prayer', 'watchman-prayer', 'womens-prayer', 'discipleship-prayer',
  'breaking-prayer', 'gospel-ministry', 'bible-study', 'fasting-prayer',
  'healing-prayer', 'preparation-prayer',
];
const CHURCH_SERVICE_KEYS = [
  'sunday-mount',  'promise', 'baby-dedication', 'baptism', 'marriage', 'funeral',
  'special-meeting', 'vision-fasting', 'fasting-40days', 'revival-prayer', 'event-prep',
  'village-service',
];
const ATTENDANCE_SERVICE_KEYS = [
  'attendance', 'MainChurchMinisterAttendance', 'PrayerRoomMinisterAttendance',
];
const MANAGEMENT_SERVICE_KEYS = [
  'MainChurchMinister', 'PrayerRoomMinister', 'missionary-monthly-report',
];
const VISITING_SERVICE_KEYS = ['care-cell', 'house-visiting', 'hospital-visiting'];
const STOCKS_SERVICE_KEYS = ['stock-details', 'vehicle-maintained', 'genset-maintained', 'ac-maintained'];
const CORE_FEATURE_KEYS = ['families', 'members', 'offerings', 'new-believers'];
const CORE_CATEGORY = 'core';

export default function AdminManagement() {
  const router = useRouter();
  const { confirmDelete, showSuccess } = useActionModal();
  const { showToast } = useToast();
  const [user, setUser] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [churches, setChurches] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    namePrefix: '',
    email: '',
    password: '',
    role: 'SUPER_ADMIN',
    responsibility: '',
    churchId: '',
  });
  const [formErrors, setFormErrors] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    responsibility: '',
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [availableServices, setAvailableServices] = useState([]);
  const [selectedServiceKeys, setSelectedServiceKeys] = useState([]);
  const [selectAllServices, setSelectAllServices] = useState(false);
  const [selectAllItems, setSelectAllItems] = useState(false);
  const [coreFeatures, setCoreFeatures] = useState({
    families: false,
    members: false,
    offerings: false,
    newBelievers: false,
    attendance: false,
    MainChurchMinisterAttendance: false,
    PrayerRoomMinisterAttendance: false,
  });
  const [loading, setLoading] = useState(false);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);
  const [message, setMessage] = useState('');
  const [currentSuperAdmin, setCurrentSuperAdmin] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState({});

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const styles = user?.role === 'ADMIN' ? adminStyles : superAdminStyles;

  const [churchFormData, setChurchFormData] = useState({
    name: '',
    address: '',
    city: '',
    phone: '',
    email: '',
    pincode: '',
  });
  const [churchFormErrors, setChurchFormErrors] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
  });
  const [churchLogo, setChurchLogo] = useState(null);
  const [churchLogoPreview, setChurchLogoPreview] = useState(null);
  const [churchLogoError, setChurchLogoError] = useState(''); // ← NEW: logo validation error
  const [churchLoading, setChurchLoading] = useState(false);
  const [churchMessage, setChurchMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  
  // Refs for form fields to enable scroll to error
  const churchNameRef = useRef(null);
  const churchEmailRef = useRef(null);
  const churchPhoneRef = useRef(null);
  const churchAddressRef = useRef(null);
  const churchCityRef = useRef(null);
  const churchPincodeRef = useRef(null);
  const churchLogoRef = useRef(null);
  const superAdminEmailRef = useRef(null);
  const superAdminPasswordRef = useRef(null);
  const superAdminConfirmPasswordRef = useRef(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [changePassword, setChangePassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [tamilNaduCities, setTamilNaduCities] = useState([]);

  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [passwordChangeMessage, setPasswordChangeMessage] = useState('');

  const [statusLoading, setStatusLoading] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAdminForView, setSelectedAdminForView] = useState(null);
  const [selectedAdminViewServiceKeys, setSelectedAdminViewServiceKeys] = useState([]);
  const [viewServicesLoading, setViewServicesLoading] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAdminForEdit, setSelectedAdminForEdit] = useState(null);
  const [editSelectedServiceKeys, setEditSelectedServiceKeys] = useState([]);
  const [editSelectAllServices, setEditSelectAllServices] = useState(false);
  const [editSelectAllItems, setEditSelectAllItems] = useState(false);
  const [editCoreFeatures, setEditCoreFeatures] = useState({
    families: false,
    members: false,
    offerings: false,
    newBelievers: false,
    attendance: false,
    MainChurchMinisterAttendance: false,
    PrayerRoomMinisterAttendance: false,
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editPrefillLoading, setEditPrefillLoading] = useState(false);
  const [editMessage, setEditMessage] = useState('');
  const [editName, setEditName] = useState('');
  const [editResponsibility, setEditResponsibility] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editShowPassword, setEditShowPassword] = useState(false);

  const [adminServiceKeysById, setAdminServiceKeysById] = useState({});
  const searchQuery = usePageSearch();

  /* ── Auth ── */
  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) { router.push('/'); return; }
    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (data?.token) Cookies.set('token', data.token, { expires: 7 });
        if (data?.user) { Cookies.set('user', JSON.stringify(data.user), { expires: 7 }); setUser(data.user); }
        else setUser({});
      } catch { setUser({}); router.push('/'); }
    })();
    // Add minimum delay to ensure loading overlay is visible
    setTimeout(() => {
      setShowLoadingOverlay(false);
    }, 500);
  }, []);

  const isAllowed = !!user && ['SUPER_ADMIN', 'SYSTEM_ADMIN'].includes(user.role);

  /* ── Data fetching ── */
  const fetchAdmins = async () => {
    try {
      const res = await api.get('/admin/list-admins');
      setAdmins(res.data);
      if (user.role === 'SUPER_ADMIN') {
        setCurrentSuperAdmin(res.data.find(a => a.role === 'SUPER_ADMIN'));
      }
    } catch (err) { console.error(err); }
  };

  const fetchAdminServicesForTable = async () => {
    try {
      if (user?.role !== 'SUPER_ADMIN') return;
      const res = await api.get('/admin/admin-services');
      // Add backward compatibility for old keys
      const byAdminId = res.data?.byAdminId && typeof res.data.byAdminId === 'object' ? res.data.byAdminId : {};
      const mappedByAdminId = {};
      for (const [adminId, keys] of Object.entries(byAdminId)) {
        mappedByAdminId[adminId] = keys.map(k => {
          if (k === 'PrayeRoomMinister') return 'PrayerRoomMinister';
          if (k === 'sundayAttendance') return 'attendance';
          return k;
        });
      }
      setAdminServiceKeysById(mappedByAdminId);
    } catch { setAdminServiceKeysById({}); }
  };

  // Fetch all services enabled for this church — this is the single source of truth
  const fetchEnabledServicesForSuperAdmin = async () => {
    try {
      if (user?.role !== 'SUPER_ADMIN' || !user?.churchId) return;
      const res = await api.get(`/church-config/${user.churchId}/enabled`);
      setAvailableServices(Array.isArray(res.data) ? res.data : []);
    } catch { setAvailableServices([]); }
  };

  const fetchChurches = async () => {
    if (user.role === 'SYSTEM_ADMIN') {
      try { const res = await api.get('/admin/churches'); setChurches(res.data); }
      catch (err) { console.error(err); }
    }
  };

  useEffect(() => {
    if (user) { fetchAdmins(); fetchChurches(); fetchEnabledServicesForSuperAdmin(); fetchAdminServicesForTable(); }
  }, [user]);

  useEffect(() => {
    // Load Tamil Nadu cities from JSON dataset
    try {
      const cityOptions = tamilNaduCitiesData.map(item => ({
        value: item.city,
        label: item.city,
        pincode: item.pincode,
      })).sort((a, b) => a.label.localeCompare(b.label));
      setTamilNaduCities(cityOptions);
    } catch (err) {
      console.error('Failed to load Tamil Nadu cities:', err);
    }
  }, []);

  /* ── Logo drag/drop ── */

  /**
   * Validates and sets a logo file.
   * Rules:
   *   1. Must be PNG or JPG/JPEG
   *   2. Must not exceed 2 MB
   * Returns true if the file was accepted, false otherwise.
   */
  const handleLogoFile = (file) => {
    if (!file) return false;

    // 1. Type check — only PNG and JPG/JPEG
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setChurchLogoError('Only PNG and JPG files are allowed.');
      setChurchLogo(null);
      setChurchLogoPreview(null);
      return false;
    }

    // 2. Size check — max 5 MB
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setChurchLogoError(`File size must be under ${MAX_IMAGE_SIZE_LABEL}. Your file is ${(file.size / (1024 * 1024)).toFixed(2)} MB.`);
      setChurchLogo(null);
      setChurchLogoPreview(null);
      return false;
    }

    // All checks passed — clear any previous error and load the preview
    setChurchLogoError('');
    setChurchLogo(file);
    const reader = new FileReader();
    reader.onload = (e) => setChurchLogoPreview(e.target.result);
    reader.readAsDataURL(file);
    return true;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleLogoFile(file);
  };

  /* ── Service label helper ── */
  const serviceKeyToLabel = (key) => {
    const k = key === 'PrayeRoomMinister' ? 'PrayerRoomMinister' : key;
    const coreMap = {
      dashboard: 'Dashboard',
      families: 'Families',
      members: 'Members',
      attendance: 'Sunday Attendance',
      offerings: 'Offerings',
      audit: 'Audit',
      sunday: 'Sunday Service',
      'sunday-mount': 'Sunday Service',
      village: 'Village Ministry',
      'village-service': 'Village Ministry',
      MainChurchMinister: 'Main Church Minister',
      PrayerRoomMinister: 'Prayer Room Minister',
      MainChurchMinisterAttendance: 'Main Church Minister Attendance',
      PrayerRoomMinisterAttendance: 'Prayer Room Minister Attendance',
      'missionary-monthly-report': 'Missionaries',
      'cry-for-revival': 'A cry for revival',
    };
    if (coreMap[k]) return coreMap[k];
    const fromAvailable = Array.isArray(availableServices) ? availableServices.find(s => s?.key === key) : null;
    return fromAvailable?.label || key;
  };

  const getResponsibilityLabel = (serviceKeys) => {
    if (!Array.isArray(serviceKeys) || serviceKeys.length === 0) return '—';
    if (serviceKeys.length <= 4) return serviceKeys.map((k) => serviceKeyToLabel(k)).join(', ');
    if (serviceKeys.some((k) => PRAYER_SERVICE_KEYS.includes(k))) return 'Prayer Services';
    if (serviceKeys.some((k) => CHURCH_SERVICE_KEYS.includes(k))) return 'Church Services';
    if (serviceKeys.includes('offerings')) return 'Offering';
    if (serviceKeys.some((k) => MANAGEMENT_SERVICE_KEYS.includes(k))) return 'Management';
    if (serviceKeys.some((k) => VISITING_SERVICE_KEYS.includes(k))) return 'Visiting';
    if (serviceKeys.some((k) => ATTENDANCE_SERVICE_KEYS.includes(k))) return 'Attendance';
    if (serviceKeys.some((k) => CORE_FEATURE_KEYS.includes(k))) return 'Core Features';
    return serviceKeyToLabel(serviceKeys[0]);
  };

  /* ── Get all services available for a given category from availableServices only ── */
  const getServicesForCategory = (categoryKeys) =>
    availableServices.filter(s => s?.enabled && categoryKeys.includes(s.key));

  // All selectable service keys (derived entirely from availableServices, no hardcoding)
  const getAllSelectableKeys = () =>
    availableServices.filter(s => s?.enabled).map(s => s.key);

  /* ── Select All toggle ── */
  const handleSelectAllServices = (keys, setKeys, setSelectAll) => {
    const all = getAllSelectableKeys();
    const currentSet = new Set(keys);
    const allSelected = all.every(k => currentSet.has(k));
    if (allSelected) {
      // Deselect all
      setKeys([]);
      setSelectAll(false);
    } else {
      // Select all
      setKeys(all);
      setSelectAll(true);
    }
  };

  const handleSelectAllItems = (keys, setKeys, setSelectAll, coreFeatures, setCoreFeatures) => {
    const all = getAllSelectableKeys();
    const currentSet = new Set(keys);
    const allServicesSelected = all.every(k => currentSet.has(k));
    const allCoreFeaturesSelected = Object.values(coreFeatures).every(v => v === true);

    if (allServicesSelected && allCoreFeaturesSelected) {
      // Deselect all
      setKeys([]);
      setCoreFeatures({
        families: false,
        members: false,
        offerings: false,
        newBelievers: false,
        attendance: false,
        MainChurchMinisterAttendance: false,
        PrayerRoomMinisterAttendance: false,
      });
      setSelectAll(false);
    } else {
      // Select all
      setKeys(all);
      setCoreFeatures({
        families: true,
        members: true,
        offerings: true,
        newBelievers: true,
        attendance: true,
        MainChurchMinisterAttendance: true,
        PrayerRoomMinisterAttendance: true,
      });
      setSelectAll(true);
    }
  };

  // Keep selectAll in sync
  useEffect(() => {
    const all = getAllSelectableKeys();
    if (all.length === 0) { setSelectAllServices(false); return; }
    setSelectAllServices(all.every(k => selectedServiceKeys.includes(k)));
  }, [selectedServiceKeys, availableServices]);

  useEffect(() => {
    const all = getAllSelectableKeys();
    const allServicesSelected = all.every(k => selectedServiceKeys.includes(k));
    const allCoreFeaturesSelected = Object.values(coreFeatures).every(v => v === true);
    setSelectAllItems(allServicesSelected && allCoreFeaturesSelected);
  }, [selectedServiceKeys, coreFeatures, availableServices]);

  useEffect(() => {
    const all = getAllSelectableKeys();
    if (all.length === 0) { setEditSelectAllServices(false); return; }
    setEditSelectAllServices(all.every(k => editSelectedServiceKeys.includes(k)));
  }, [editSelectedServiceKeys, availableServices]);

  useEffect(() => {
    const all = getAllSelectableKeys();
    const allServicesSelected = all.every(k => editSelectedServiceKeys.includes(k));
    const allCoreFeaturesSelected = Object.values(editCoreFeatures).every(v => v === true);
    setEditSelectAllItems(allServicesSelected && allCoreFeaturesSelected);
  }, [editSelectedServiceKeys, editCoreFeatures, availableServices]);

  /* ── Export helpers ── */
  const exportAdminsExcel = () => {
    const list = user?.role === 'SUPER_ADMIN'
      ? admins.filter((a) => a.role === 'ADMIN')
      : admins;
    if (!list.length) return;

    const cols = user?.role === 'SYSTEM_ADMIN'
      ? ['Name', 'Email', 'Church', 'Role', 'Status', 'Responsibility', 'Selected Services']
      : ['Name', 'Email', 'Role', 'Responsibility', 'Selected Services'];

    const data = list.map((admin) => {
      const keys = adminServiceKeysById?.[admin.id] || [];
      const responsibilityText = admin.responsibility || '—';
      const servicesLabel = Array.isArray(keys) && keys.length > 0
        ? keys.map(k => serviceKeyToLabel(k)).join(', ')
        : '—';
      return user?.role === 'SYSTEM_ADMIN'
        ? [admin.name, admin.email, admin.church?.name || '—', admin.role, admin.isActive ? 'Enabled' : 'Disabled', responsibilityText, servicesLabel]
        : [admin.name, admin.email, admin.role, responsibilityText, servicesLabel];
    });

    const ws = XLSX.utils.aoa_to_sheet([cols, ...data]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Admin List');
    XLSX.writeFile(wb, `admins_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const fetchAsDataUrl = async (url) => {
    if (!url) return '';
    if (String(url).startsWith('data:')) {
      return url;
    }

    // Use backend proxy endpoint for S3 URLs to avoid CORS issues
    if (String(url).includes('s3') || String(url).includes('amazonaws')) {
      try {
        const churchId = church?.id;
        if (!churchId) {
          throw new Error('Church ID not available');
        }
        const proxyResp = await api.get(`/churches/${churchId}/logo-dataurl`);
        return proxyResp.data.dataUrl;
      } catch (err) {
        console.error('Backend logo proxy error:', err);
        throw err;
      }
    }

    // Fetch other URLs directly
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch: ${response.status}`);
      }
      const blob = await response.blob();
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.error('fetchAsDataUrl error:', err);
      throw err;
    }
  };

  const downloadAdminPdf = async (admin) => {
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      // Add logo if available
      if (admin.church?.logo) {
        try {
          const dataUrl = await fetchAsDataUrl(admin.church.logo);
          const isPng = String(dataUrl).startsWith('data:image/png');
          doc.addImage(dataUrl, isPng ? 'PNG' : 'JPEG', pageWidth - 140, y, 100, 100);
          y += 110;
        } catch (err) {
          console.error('Failed to load logo for PDF:', err);
        }
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('Admin Report', 40, y);
      y += 28;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Generated ${new Date().toLocaleString()}`, 40, y);
      y += 24;

      doc.setDrawColor(200);
      doc.line(40, y, pageWidth - 40, y);
      y += 20;

      const keys = adminServiceKeysById?.[admin.id] || [];
      const rows = [
        ['Name', admin.name || '—'],
        ['Email', admin.email || '—'],
        ['Role', admin.role || '—'],
        ['Status', admin.isActive ? 'Enabled' : 'Disabled'],
        ['Church', admin.church?.name || '—'],
        ['Church Email', admin.church?.email || '—'],
        ['Church Phone', admin.church?.phone || '—'],
        ['Church Address', admin.church?.address || '—'],
        ['Church City', admin.church?.city || '—'],
        ['Responsibility', getResponsibilityLabel(keys)],
      ];

      const labelX = 40;
      const valueX = 180;
      const maxValueWidth = pageWidth - 40 - valueX;

      doc.setFontSize(11);
      for (const [label, value] of rows) {
        const valueText = String(value ?? '—');
        doc.setFont('helvetica', 'bold');
        doc.text(`${label}:`, labelX, y);
        doc.setFont('helvetica', 'normal');
        const wrapped = doc.splitTextToSize(valueText, maxValueWidth);
        doc.text(wrapped, valueX, y);
        y += Math.max(18, wrapped.length * 14);
        if (y > 760) { doc.addPage(); y = 60; }
      }

      const safeName = String(admin.name || 'admin').trim().replace(/\s+/g, '_') || 'admin';
      doc.save(`Admin_Report_${safeName}.pdf`);
      showToast(`Download Successful ${safeName}.pdf`);
    } catch (err) {
      console.error('Admin PDF generation failed:', err);
      alert('Failed to generate PDF report');
    }
  };

  const restrictSpecialChars = (value) => value.replace(/[^a-zA-Z0-9\s.,'-]/g, '');

  const restrictToLettersOnly = (value) => value.replace(/[^a-zA-Z\s]/g, '');

  const restrictToNumbersOnly = (value) => value.replace(/[^0-9]/g, '');

  const validateChurchForm = () => {
    const errors = {
      name: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      pincode: '',
    };
    let isValid = true;
    let firstErrorField = null;

    if (!churchFormData.name.trim()) {
      errors.name = 'Church name is required';
      isValid = false;
      if (!firstErrorField) firstErrorField = churchNameRef;
    }
    if (!churchFormData.email.trim()) {
      errors.email = 'Email is required';
      isValid = false;
      if (!firstErrorField) firstErrorField = churchEmailRef;
    } else if (!/\S+@\S+\.\S+/.test(churchFormData.email)) {
      errors.email = 'Please enter a valid email';
      isValid = false;
      if (!firstErrorField) firstErrorField = churchEmailRef;
    }
    if (!churchFormData.phone.trim()) {
      errors.phone = 'Phone number is required';
      isValid = false;
      if (!firstErrorField) firstErrorField = churchPhoneRef;
    } else if (churchFormData.phone.length < 10) {
      errors.phone = `Phone number must be 10 digits (${churchFormData.phone.length}/10 entered)`;
      isValid = false;
      if (!firstErrorField) firstErrorField = churchPhoneRef;
    }
    if (!churchFormData.address.trim()) {
      errors.address = 'Address is required';
      isValid = false;
      if (!firstErrorField) firstErrorField = churchAddressRef;
    }
    if (!churchFormData.city.trim()) {
      errors.city = 'City is required';
      isValid = false;
      if (!firstErrorField) firstErrorField = churchCityRef;
    }
    if (!churchFormData.pincode.trim()) {
      errors.pincode = 'Pincode is required';
      isValid = false;
      if (!firstErrorField) firstErrorField = churchPincodeRef;
    } else if (churchFormData.pincode.length !== 6) {
      errors.pincode = 'Pincode must be exactly 6 digits';
      isValid = false;
      if (!firstErrorField) firstErrorField = churchPincodeRef;
    }

    setChurchFormErrors(errors);
    
    // Scroll to first error field
    if (!isValid && firstErrorField) {
      firstErrorField.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstErrorField.current?.focus();
    }
    
    return isValid;
  };

  const validateSuperAdminForm = () => {
    const errors = {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      responsibility: '',
    };
    let isValid = true;
    let firstErrorField = null;

    if (!formData.email.trim()) {
      errors.email = 'Email is required';
      isValid = false;
      if (!firstErrorField) firstErrorField = superAdminEmailRef;
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Please enter a valid email';
      isValid = false;
      if (!firstErrorField) firstErrorField = superAdminEmailRef;
    }
    
    // Use changePassword if provided, otherwise use password
    const finalPassword = changePassword.trim() || formData.password.trim();
    
    if (!finalPassword) {
      errors.password = 'Password is required';
      isValid = false;
      if (!firstErrorField) firstErrorField = superAdminPasswordRef;
    } else if (finalPassword.length < 6) {
      errors.password = 'Password must be at least 6 characters';
      isValid = false;
      if (!firstErrorField) firstErrorField = superAdminPasswordRef;
    }
    
    // Validate confirm password against the final password
    if (finalPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
      isValid = false;
      if (!firstErrorField) firstErrorField = superAdminConfirmPasswordRef;
    }

    setFormErrors(errors);
    
    // Scroll to first error field
    if (!isValid && firstErrorField) {
      firstErrorField.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstErrorField.current?.focus();
    }
    
    return isValid;
  };

  const handleInputChange = (field, value) => {
    if (field === 'name') {
      setFormData((prev) => ({ ...prev, [field]: restrictToLettersOnly(value) }));
    } else if (field === 'responsibility') {
      setFormData((prev) => ({ ...prev, [field]: restrictToLettersOnly(value) }));
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }
  };

  const openCreateModal = () => {
    setMessage('');
    setFormData((prev) => ({ ...prev, name: '', namePrefix: '', email: '', password: '', responsibility: '' }));
    setConfirmPassword('');
    setFormErrors({ name: '', email: '', password: '', confirmPassword: '', responsibility: '' });
    setSelectedServiceKeys([]);
    setShowCreateModal(true);
  };

  const clearChurchFormErrors = () => {
    setChurchFormErrors({
      name: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      pincode: '',
    });
  };

  const handleCitySelect = (selectedOption) => {
    if (!selectedOption) {
      setChurchFormData({ ...churchFormData, city: '', pincode: '' });
      return;
    }
    const city = selectedOption.value;
    const pincode = selectedOption.pincode;
    setChurchFormData({ ...churchFormData, city, pincode });
    if (churchFormErrors.city) setChurchFormErrors({ ...churchFormErrors, city: '' });
    if (churchFormErrors.pincode) setChurchFormErrors({ ...churchFormErrors, pincode: '' });
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setMessage('');
    setSelectAllItems(false);
    setCoreFeatures({
      families: false,
      members: false,
      offerings: false,
      newBelievers: false,
      attendance: false,
      mainChurchMinisterAttendance: false,
      prayerRoomMinisterAttendance: false,
    });
  };

  /* ── Handlers ── */
  const handleSubmit = async (e, resetLoading = true, payloadOverride = null) => {
    e.preventDefault();
    let dataToSend = payloadOverride || formData;
    if (user?.role === 'SUPER_ADMIN' && !payloadOverride) dataToSend = { ...formData, role: 'ADMIN' };
    if (resetLoading) setLoading(true);
    setMessage('');
    if (dataToSend.role === 'SUPER_ADMIN' && currentSuperAdmin) {
      setMessage('This church already has a super admin.');
      if (resetLoading) setLoading(false);
      return;
    }
    if (user?.role === 'SUPER_ADMIN') {
      const hasEnabledService = selectedServiceKeys.length > 0;
      const hasEnabledCoreFeature = Object.values(coreFeatures).some(value => value === true);
      if (!hasEnabledService && !hasEnabledCoreFeature) {
        setMessage('Please select at least one service.');
        if (resetLoading) setLoading(false);
        return;
      }
    }
    try {
      // Merge core features and attendance into serviceKeys
      const allServiceKeys = [...selectedServiceKeys];
      if (coreFeatures.families) allServiceKeys.push('families');
      if (coreFeatures.members) allServiceKeys.push('members');
      if (coreFeatures.offerings) allServiceKeys.push('offerings');
      if (coreFeatures.newBelievers) allServiceKeys.push('new-believers');
      if (coreFeatures.attendance) allServiceKeys.push('attendance');
      if (coreFeatures.MainChurchMinisterAttendance) allServiceKeys.push('MainChurchMinisterAttendance');
      if (coreFeatures.PrayerRoomMinisterAttendance) allServiceKeys.push('PrayerRoomMinisterAttendance');
      const payload = {
        ...dataToSend,
        ...(user?.role === 'SUPER_ADMIN' ? { serviceKeys: allServiceKeys } : {}),
      };

      const nameParts = extractNamePrefix(payload.name);
      payload.name = [payload.namePrefix, nameParts.name].filter(Boolean).join(' ');
      delete payload.namePrefix;

      await api.post('/admin/create-admin', payload);
      setMessage('Admin created successfully');
      showSuccess({ message: 'Your changes have been submitted successfully.' });
      setTimeout(() => setMessage(''), 3000);
      setChurchMessage('');
      setFormData({ name: '', namePrefix: '', email: '', password: '', role: 'SUPER_ADMIN', responsibility: '', churchId: dataToSend.churchId });
      setConfirmPassword('');
      setChangePassword('');
      setSelectedServiceKeys([]);
      setCoreFeatures({
        families: false,
        members: false,
        offerings: false,
        newBelievers: false,
        attendance: false,
        MainChurchMinisterAttendance: false,
        PrayerRoomMinisterAttendance: false,
      });
      setShowCreateModal(false);
      await fetchAdmins();
      await fetchAdminServicesForTable();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to create admin');
    } finally {
      if (resetLoading) setLoading(false);
    }
  };

  const handlePasswordChange = (admin) => {
    setSelectedAdmin(admin); setShowPasswordChange(true);
    setNewPassword(''); setPasswordChangeMessage('');
  };

  const submitPasswordChange = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) { setPasswordChangeMessage('Password must be at least 6 characters'); return; }
    setPasswordChangeLoading(true); setPasswordChangeMessage('');
    try {
      let endpoint, payload;
      if (user.role === 'SYSTEM_ADMIN') { endpoint = '/admin/change-super-admin-password'; payload = { superAdminId: selectedAdmin.id, newPassword }; }
      else { endpoint = '/admin/change-admin-password'; payload = { adminId: selectedAdmin.id, newPassword }; }
      await api.put(endpoint, payload);
      setPasswordChangeMessage('Password changed successfully!');
      setShowPasswordChange(false); setSelectedAdmin(null); setNewPassword('');
      setTimeout(() => setPasswordChangeMessage(''), 3000);
    } catch (err) { setPasswordChangeMessage(err.response?.data?.message || 'Failed to change password'); }
    finally { setPasswordChangeLoading(false); }
  };

  const handleToggleStatus = async (admin) => {
    const newStatus = !admin.isActive;
    const msg = user.role === 'SYSTEM_ADMIN' && !newStatus
      ? `Disable ${admin.name}? This will also disable all Admins under their church.`
      : `${newStatus ? 'Enable' : 'Disable'} ${admin.name}?`;
    if (!window.confirm(msg)) return;
    setStatusLoading(prev => ({ ...prev, [admin.id]: true }));
    try {
      let endpoint, payload;
      if (user.role === 'SYSTEM_ADMIN') { endpoint = '/admin/super-admin/status'; payload = { superAdminId: admin.id, isActive: newStatus }; }
      else { endpoint = '/admin/admin-status'; payload = { adminId: admin.id, isActive: newStatus }; }
      const res = await api.put(endpoint, payload);
      setStatusMessage(res.data.message);
      setAdmins(prev => prev.map(a => a.id === admin.id ? { ...a, isActive: newStatus } : a));
      setTimeout(() => setStatusMessage(''), 5000);
    } catch (err) { setStatusMessage(err.response?.data?.message || 'Failed to update status'); }
    finally { setStatusLoading(prev => ({ ...prev, [admin.id]: false })); }
  };

  const handleViewAdmin = (admin) => {
    setSelectedAdminForView(admin);
    setShowViewModal(true);
    const pre = adminServiceKeysById?.[admin?.id];
    if (Array.isArray(pre) && pre.length > 0) {
      setSelectedAdminViewServiceKeys(pre.map((k) => (k === 'PrayeRoomMinister' ? 'PrayerRoomMinister' : k)));
      setViewServicesLoading(false);
      return;
    }
    setSelectedAdminViewServiceKeys([]);
    fetchAdminServicesForView(admin);
  };

  const fetchAdminServicesForView = async (admin) => {
    if (user?.role !== 'SUPER_ADMIN' || !admin?.id) return;
    setViewServicesLoading(true);
    try {
      const res = await api.get(`/admin/${admin.id}/services`);
      setSelectedAdminViewServiceKeys((Array.isArray(res.data?.serviceKeys) ? res.data.serviceKeys : []).map(k => k === 'PrayeRoomMinister' ? 'PrayerRoomMinister' : k));
    } catch { setSelectedAdminViewServiceKeys([]); }
    finally { setViewServicesLoading(false); }
  };

  const handleEditAdmin = async (admin) => {
    setSelectedAdminForEdit(admin); setShowEditModal(true);
    setEditMessage(''); setEditSelectedServiceKeys([]); setEditPrefillLoading(true);
    setEditName(admin.name || '');
    setEditResponsibility(admin.responsibility || '');
    setEditPassword(''); // Reset password field on edit
    setEditCoreFeatures({
      families: false,
      members: false,
      offerings: false,
      newBelievers: false,
      attendance: false,
      mainChurchMinisterAttendance: false,
      prayerRoomMinisterAttendance: false,
    });
    if (user?.role !== 'SUPER_ADMIN' || !admin?.id) { setEditPrefillLoading(false); return; }
    try {
      const res = await api.get(`/admin/${admin.id}/services`);
      const allKeys = (Array.isArray(res.data?.serviceKeys) ? res.data.serviceKeys : []).map(k => {
        // Backward compatibility: map old keys to new keys
        if (k === 'PrayeRoomMinister') return 'PrayerRoomMinister';
        if (k === 'sundayAttendance') return 'attendance';
        return k;
      });
      
      // Separate core features and attendance from regular services
      const coreFeatureKeys = ['families', 'members', 'offerings', 'new-believers', 'attendance', 'MainChurchMinisterAttendance', 'PrayerRoomMinisterAttendance'];
      const regularServiceKeys = allKeys.filter(k => !coreFeatureKeys.includes(k));

      setEditSelectedServiceKeys(regularServiceKeys);
      setEditCoreFeatures({
        families: allKeys.includes('families'),
        members: allKeys.includes('members'),
        offerings: allKeys.includes('offerings'),
        newBelievers: allKeys.includes('new-believers'),
        attendance: allKeys.includes('attendance'),
        MainChurchMinisterAttendance: allKeys.includes('MainChurchMinisterAttendance'),
        PrayerRoomMinisterAttendance: allKeys.includes('PrayerRoomMinisterAttendance'),
      });
    } catch { setEditSelectedServiceKeys([]); }
    finally { setEditPrefillLoading(false); }
  };

  const submitEditAdminServices = async (e) => {
    e.preventDefault();
    if (!selectedAdminForEdit?.id) return;
    
    // Validate at least one service is selected
    const hasEnabledService = editSelectedServiceKeys.length > 0;
    const hasEnabledCoreFeature = Object.values(editCoreFeatures).some(value => value === true);
    if (!hasEnabledService && !hasEnabledCoreFeature) {
      setEditMessage('Please select at least one service.');
      return;
    }
    
    setEditLoading(true); setEditMessage('');
    try {
      // Merge core features and attendance into serviceKeys
      const allServiceKeys = [...editSelectedServiceKeys];
      if (editCoreFeatures.families) allServiceKeys.push('families');
      if (editCoreFeatures.members) allServiceKeys.push('members');
      if (editCoreFeatures.offerings) allServiceKeys.push('offerings');
      if (editCoreFeatures.newBelievers) allServiceKeys.push('new-believers');
      if (editCoreFeatures.attendance) allServiceKeys.push('attendance');
      if (editCoreFeatures.MainChurchMinisterAttendance) allServiceKeys.push('MainChurchMinisterAttendance');
      if (editCoreFeatures.PrayerRoomMinisterAttendance) allServiceKeys.push('PrayerRoomMinisterAttendance');
      const payload = {
        serviceKeys: allServiceKeys,
        name: editName,
        responsibility: editResponsibility,
      };
      // Only include password if it's not empty
      if (editPassword && editPassword.trim() !== '') {
        payload.password = editPassword;
      }
      await api.put(`/admin/${selectedAdminForEdit.id}/services`, payload);
      setEditMessage('Updated successfully');
      showSuccess({ message: 'Your changes have been updated successfully.' });
      await fetchAdminServicesForTable();
      await fetchAdmins();
      setShowEditModal(false); setSelectedAdminForEdit(null);
      setEditPassword('');
      setEditCoreFeatures({
        families: false,
        members: false,
        offerings: false,
        newBelievers: false,
        attendance: false,
        MainChurchMinisterAttendance: false,
        PrayerRoomMinisterAttendance: false,
      });
    } catch (err) { setEditMessage(err.response?.data?.message || 'Failed to update'); }
    finally { setEditLoading(false); }
  };

  const handleDeleteAdmin = async (admin) => {
    if (!admin?.id) return;
    const isSuperAdminDelete = user?.role === 'SYSTEM_ADMIN' && admin.role === 'SUPER_ADMIN';
    const ok = await confirmDelete({
      message: isSuperAdminDelete
        ? `Delete ${admin.name || admin.email}? This will permanently remove their church and all associated admin accounts.`
        : 'Are you Sure you want to Delete?',
    });
    if (!ok) return;
    setDeleteLoading(prev => ({ ...prev, [admin.id]: true }));
    try {
      const endpoint = isSuperAdminDelete ? `/admin/super-admin/${admin.id}` : `/admin/${admin.id}`;
      const res = await api.delete(endpoint);
      if (res?.data?.message) alert(res.data.message);
      await fetchAdmins(); fetchAdminServicesForTable();
    } catch (err) {
      alert(`${err?.response?.status ? `(${err.response.status}) ` : ''}${err?.response?.data?.message || err?.message || 'Failed to delete'}`);
    } finally {
      setDeleteLoading(prev => { const n = { ...prev }; delete n[admin.id]; return n; });
    }
  };

  const toggleServiceKey = (key, setKeys, disabled) => {
    if (disabled) return;
    setKeys((prev) => {
      const set = new Set(prev);
      if (set.has(key)) set.delete(key);
      else set.add(key);
      return Array.from(set);
    });
  };

  /* ────────────────────────────────────────────────────────────
     Service toggle row (reusable)
  ──────────────────────────────────────────────────────────── */
  const ServiceToggleRow = ({ sk, keys, setKeys, disabled, useToggle = true }) => {
    const label = sk.label || serviceKeyToLabel(sk.key);
    const checked = keys.includes(sk.key);
    if (useToggle) {
      return (
        <div className={styles.toggleRow}>
          <span>{label}</span>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              disabled={disabled}
              checked={checked}
              onChange={() => toggleServiceKey(sk.key, setKeys, disabled)}
            />
            <span className={styles.toggleSlider} />
          </label>
        </div>
      );
    }
    return (
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <input
          type="checkbox"
          disabled={disabled}
          checked={checked}
          onChange={() => toggleServiceKey(sk.key, setKeys, disabled)}
        />
        <span>{label}</span>
      </label>
    );
  };

  const ServiceCheckbox = ({ sk, keys, setKeys, disabled }) => (
    <ServiceToggleRow sk={sk} keys={keys} setKeys={setKeys} disabled={disabled} useToggle={false} />
  );

  /* ────────────────────────────────────────────────────────────
     renderServicesAssignment
     All services come from availableServices — zero hardcoding
  ──────────────────────────────────────────────────────────── */
  const renderServicesAssignment = (keys, setKeys, disabled = false, prayerUseToggle = false, onSelectAll, isAllSelected, categories = ['prayer', 'church', 'attendance', 'management', 'visiting', 'stocks']) => {
    const Item = ({ sk }) => (prayerUseToggle || sk.key === 'offerings')
      ? <ServiceToggleRow sk={sk} keys={keys} setKeys={setKeys} disabled={disabled} useToggle />
      : <ServiceCheckbox sk={sk} keys={keys} setKeys={setKeys} disabled={disabled} />;

    const enabledServices = availableServices.filter(s => s?.enabled);

    const prayerServices = enabledServices.filter(s => PRAYER_SERVICE_KEYS.includes(s.key));
    const churchServices = enabledServices.filter(s => CHURCH_SERVICE_KEYS.includes(s.key));
    const attendanceServices = enabledServices.filter(s => ATTENDANCE_SERVICE_KEYS.includes(s.key));
    const managementServices = enabledServices.filter(s => MANAGEMENT_SERVICE_KEYS.includes(s.key));
    const visitingServices = enabledServices.filter(s => VISITING_SERVICE_KEYS.includes(s.key));
    const stocksServices = enabledServices.filter(s => STOCKS_SERVICE_KEYS.includes(s.key));
    const coreServices = enabledServices.filter(s => CORE_FEATURE_KEYS.includes(s.key));

    return (
      <>
        {onSelectAll && (
          <div className={styles.selectAllRow}>
            <button
              type="button"
              className={styles.btnSelectAll}
              onClick={onSelectAll}
              disabled={disabled}
            >
              {isAllSelected ? 'Deselect All' : 'Select All'}
            </button>
          </div>
        )}

        {/* Core Features */}
        {categories.includes('core') && coreServices.length > 0 && (
          <div className={styles.serviceSection}>
            <div className={styles.serviceSectionHeader}>
              <i className="bi bi-stars" aria-hidden /> Main
            </div>
            <div className={styles.serviceSectionBody}>
              {coreServices.map(s => <Item key={s.key} sk={s} />)}
            </div>
          </div>
        )}

        {/* Prayer Services */}
        {categories.includes('prayer') && prayerServices.length > 0 && (
          <div className={styles.serviceSection}>
            <div className={styles.serviceSectionHeader}>
              <i className="bi bi-stars" aria-hidden /> Prayer Services
            </div>
            <div className={styles.serviceSectionBody}>
              {prayerServices.map(s => <Item key={s.key} sk={s} />)}
            </div>
          </div>
        )}

        {/* Church Services */}
        {categories.includes('church') && churchServices.length > 0 && (
          <div className={styles.serviceSection}>
            <div className={styles.serviceSectionHeader}>
              <i className="bi bi-stars" aria-hidden /> Church Services
            </div>
            <div className={styles.serviceSectionBody}>
              {churchServices.map(s => <Item key={s.key} sk={s} />)}
            </div>
          </div>
        )}

        {/* Attendance */}
        {categories.includes('attendance') && attendanceServices.length > 0 && (
          <div className={styles.serviceSection}>
            <div className={styles.serviceSectionHeader}>
              <i className="bi bi-stars" aria-hidden /> Attendance
            </div>
            <div className={styles.serviceSectionBody}>
              {attendanceServices.map(s => <Item key={s.key} sk={s} />)}
            </div>
          </div>
        )}

        {/* Management */}
        {categories.includes('management') && managementServices.length > 0 && (
          <div className={styles.serviceSection}>
            <div className={styles.serviceSectionHeader}>
              <i className="bi bi-stars" aria-hidden /> Management
            </div>
            <div className={styles.serviceSectionBody}>
              {managementServices.map(s => <Item key={s.key} sk={s} />)}
            </div>
          </div>
        )}

        {/* Visiting */}
        {categories.includes('visiting') && visitingServices.length > 0 && (
          <div className={styles.serviceSection}>
            <div className={styles.serviceSectionHeader}>
              <i className="bi bi-stars" aria-hidden /> Visiting
            </div>
            <div className={styles.serviceSectionBody}>
              {visitingServices.map(s => <Item key={s.key} sk={s} />)}
            </div>
          </div>
        )}

        {/* Stocks */}
        {categories.includes('stocks') && stocksServices.length > 0 && (
          <div className={styles.serviceSection}>
            <div className={styles.serviceSectionHeader}>
              <i className="bi bi-stars" aria-hidden /> Stocks
            </div>
            <div className={styles.serviceSectionBody}>
              {stocksServices.map(s => <Item key={s.key} sk={s} />)}
            </div>
          </div>
        )}

        {enabledServices.length === 0 && (
          <p style={{ color: '#718096', fontSize: 13, margin: '1rem 0' }}>
            No services are enabled for this church yet.
          </p>
        )}
      </>
    );
  };

  const submitCreateAdmin = async (e) => {
    e.preventDefault();
    if (!formData.name) { setMessage('Name is required'); return; }
    if (!formData.email) { setMessage('Email is required'); return; }
    if (!formData.responsibility) { setMessage('Responsibility is required'); return; }
    if (!formData.password) { setMessage('Password is required'); return; }
    if (formData.password !== confirmPassword) { setMessage('Passwords do not match'); return; }
    const hasEnabledService = selectedServiceKeys.length > 0;
    const hasEnabledCoreFeature = Object.values(coreFeatures).some(value => value === true);
    if (!hasEnabledService && !hasEnabledCoreFeature) { setMessage('Please select at least one service'); return; }
    await handleSubmit(e);
  };

  const extractNamePrefix = (name) => {
    const match = /^((Mr|Mrs|Ms))\.?\s+(.+)$/i.exec(String(name || ''));
    return {
      prefix: match ? match[1] : '',
      name: match ? match[3] : String(name || ''),
    };
  };

  const superAdminRows = admins.filter((a) => a.role === 'ADMIN').filter((admin) => {
    const searchLower = normalizeSearchQuery(searchQuery);
    return !searchLower ||
      normalizeSearchQuery(admin.name).includes(searchLower) ||
      normalizeSearchQuery(admin.email).includes(searchLower);
  });

  useEffect(() => { setCurrentPage(1); }, [searchQuery]);

  const totalPages = Math.max(1, Math.ceil(superAdminRows.length / rowsPerPage));
  const paginatedSuperAdminRows = superAdminRows.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  const getPageNumbers = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 4) return [1, 2, 3, 4, 5, '...', totalPages];
    if (currentPage >= totalPages - 3)
      return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
  };

  const EyeIcon = ({ open }) => open
    ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></svg>;

  const CloudUpIcon = () => (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" style={{ marginBottom: 8 }}>
      <polyline points="16 16 12 12 8 16" />
      <line x1="12" y1="12" x2="12" y2="21" />
      <path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" />
    </svg>
  );

  return (
    <>
      {showLoadingOverlay && <LoadingOverlay message="Loading admin management…" />}
      
      <div className="page-content" style={S.page}>
        {!user ? (
          <LoadingOverlay message="Loading admin management…" />
        ) : !isAllowed ? (
          <><h1>Access Denied</h1><p>Only Super Admin or System Admin can access this page.</p></>
        ) : (
        <>
          {/* ═══════════════════ SYSTEM ADMIN ═══════════════════ */}
          {user.role === 'SYSTEM_ADMIN' && (
            <div style={{ maxWidth: 900, margin: '0 auto' }}>
              <div style={S.formHeader}>
                <h1 style={S.formTitle}>Church Setup &amp; Super Admin Registration</h1>
                <p style={S.formSubtitle}>
                  Create a new church and establish the primary administrative credentials for that church.
                </p>
              </div>

              {(message || churchMessage || statusMessage) && (
                <div style={{ marginBottom: '1.5rem' }}>
                  {message && <p style={{ color: message.includes('success') ? '#16a34a' : '#dc2626', margin: '0 0 4px' }}>{message}</p>}
                  {churchMessage && <p style={{ color: '#d97706', margin: '0 0 4px' }}>{churchMessage}</p>}
                  {statusMessage && <p style={{ color: '#16a34a', margin: 0 }}>{statusMessage}</p>}
                </div>
              )}

              <form onSubmit={async (e) => {
                e.preventDefault();
                // Use changePassword if provided, otherwise use password
                const finalPassword = changePassword.trim() || formData.password;
                if (churchFormData.name || churchFormData.address || churchFormData.city || churchFormData.phone || churchFormData.email) {
                  if (!validateChurchForm()) return;
                  if (!validateSuperAdminForm()) return;
                  // Block submission if logo has a validation error
                  if (churchLogoError) return;
                  setChurchLoading(true); setChurchMessage('');
                  const fd = new FormData();
                  Object.keys(churchFormData).forEach(k => { if (churchFormData[k]) fd.append(k, churchFormData[k]); });
                  if (churchLogo) fd.append('logo', churchLogo);
                  try {
                    const churchRes = await api.post('/admin/create-church-with-logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                    setFormData(prev => ({ ...prev, churchId: churchRes.data.church.id }));
                    setChurchFormData({ name: '', address: '', city: '', phone: '', email: '', pincode: '' });
                    clearChurchFormErrors();
                    setChurchLogo(null); setChurchLogoPreview(null); setChurchLogoError('');
                    setChurchMessage('Church created! Now creating Super Admin…');
                    await handleSubmit(e, false, { ...formData, role: 'SUPER_ADMIN', churchId: churchRes.data.church.id, password: finalPassword });
                    setChurchLoading(false); setChurchMessage('');
                    router.push(`/dashboard/service-config?churchId=${churchRes.data.church.id}&from=create`);
                  } catch (err) {
                    setChurchMessage(err.response?.data?.message || 'Failed to create church');
                    setChurchLoading(false);
                  }
                } else {
                  if (!validateSuperAdminForm()) return;
                  await handleSubmit(e, false, { ...formData, password: finalPassword });
                }
              }}>
                <div style={S.sectionHeader}>
                  <div style={S.badge}>01</div>
                  <h2 style={S.sectionTitle}>Church Details</h2>
                </div>

                <div style={S.twoCol}>
                  <div>
                    <div style={S.fieldLabel}>CHURCH LOGO</div>
                    <div
                      style={{
                        ...S.dropZone,
                        ...(isDragging ? S.dropZoneActive : {}),
                        ...(churchLogoError ? S.dropZoneError : {}),
                      }}
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {churchLogoPreview
                        ? <img src={churchLogoPreview} alt="logo preview" style={S.logoPreview} />
                        : (<><CloudUpIcon /><p style={S.dropText}>Drag and drop or <span style={S.browseLink}>browse</span></p><p style={S.dropHint}>PNG, JPG only · Max {MAX_IMAGE_SIZE_LABEL}</p></>)
                      }
                    </div>
                    {/* Logo validation error message */}
                    {churchLogoError && (
                      <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '6px', margin: '6px 0 0 0' }}>
                        {churchLogoError}
                      </p>
                    )}
                    {/* Show remove button when a valid logo is selected */}
                    {churchLogoPreview && !churchLogoError && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setChurchLogo(null);
                          setChurchLogoPreview(null);
                          setChurchLogoError('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        style={{
                          marginTop: '6px',
                          background: 'none',
                          border: 'none',
                          color: '#ef4444',
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          padding: 0,
                          textDecoration: 'underline',
                        }}
                      >
                        Remove logo
                      </button>
                    )}
                    {/* ── Hidden file input: accept only PNG and JPG ── */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        handleLogoFile(e.target.files?.[0]);
                        // Reset input value so the same file can be re-selected after removal
                        e.target.value = '';
                      }}
                    />
                  </div>
                  <div>
                    <div style={S.fieldGroup}>
                      <label style={S.fieldLabel}>CHURCH NAME <span style={S.required}>*</span></label>
                      <input ref={churchNameRef} style={S.underlineInput} type="text" placeholder="Enter church name" value={churchFormData.name}
                        onChange={(e) => {
                          setChurchFormData({ ...churchFormData, name: restrictToLettersOnly(e.target.value).slice(0, 100) });
                          if (churchFormErrors.name) setChurchFormErrors({ ...churchFormErrors, name: '' });
                        }}
                        onFocus={e => (e.target.style.borderBottomColor = '#1a2332')}
                        onBlur={e => (e.target.style.borderBottomColor = '#d1d5db')} />
                      {churchFormErrors.name && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{churchFormErrors.name}</p>}
                    </div>
                    <div style={S.fieldGroup}>
                      <label style={S.fieldLabel}>EMAIL ADDRESS <span style={S.required}>*</span></label>
                      <input ref={churchEmailRef} style={S.underlineInput} type="email" placeholder="Enter email address" value={churchFormData.email}
                        onChange={(e) => {
                          setChurchFormData({ ...churchFormData, email: e.target.value.toLowerCase() });
                          if (churchFormErrors.email) setChurchFormErrors({ ...churchFormErrors, email: '' });
                        }}
                        onFocus={e => (e.target.style.borderBottomColor = '#1a2332')}
                        onBlur={e => (e.target.style.borderBottomColor = '#d1d5db')} />
                      {churchFormErrors.email && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{churchFormErrors.email}</p>}
                    </div>
                  </div>
                </div>

                <div style={S.fieldGroup}>
                  <label style={S.fieldLabel}>PHONE NUMBER <span style={S.required}>*</span></label>
                  <div style={{
                    ...S.phoneRow,
                    borderBottomColor: churchFormErrors.phone ? '#ef4444' : undefined,
                  }}>
                    <span style={S.phonePrefix}>+91</span>
                    <input
                      ref={churchPhoneRef}
                      style={S.phoneInput}
                      type="tel"
                      placeholder="Enter 10-digit number"
                      value={churchFormData.phone}
                      maxLength={10}
                      inputMode="numeric"
                      onChange={(e) => {
                        const digits = restrictToNumbersOnly(e.target.value).slice(0, 10);
                        setChurchFormData({ ...churchFormData, phone: digits });
                        // Clear error once the user reaches 10 digits
                        if (digits.length === 10 && churchFormErrors.phone) {
                          setChurchFormErrors({ ...churchFormErrors, phone: '' });
                        }
                      }}
                      onBlur={() => {
                        if (churchFormData.phone && churchFormData.phone.length < 10) {
                          setChurchFormErrors({ ...churchFormErrors, phone: `Phone number must be 10 digits (${churchFormData.phone.length}/10 entered)` });
                        }
                      }}
                      pattern="[0-9]{10}"
                    />
                    {/* Live digit counter — turns green at 10, red below */}
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      marginLeft: '0.5rem',
                      color: churchFormData.phone.length === 10 ? '#16a34a' : churchFormData.phone.length > 0 ? '#ef4444' : '#9ca3af',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}>
                      {churchFormData.phone.length}/10
                    </span>
                  </div>
                  {churchFormErrors.phone && (
                    <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>
                      {churchFormErrors.phone}
                    </p>
                  )}
                </div>

                <div style={S.fieldGroup}>
                  <label style={S.fieldLabel}>CHURCH ADDRESS <span style={S.required}>*</span></label>
                  <input ref={churchAddressRef} style={S.underlineInput} type="text" placeholder="Street address, state, ZIP code" value={churchFormData.address}
                    onChange={(e) => {
                      setChurchFormData({ ...churchFormData, address: restrictSpecialChars(e.target.value).slice(0, 100) });
                      if (churchFormErrors.address) setChurchFormErrors({ ...churchFormErrors, address: '' });
                    }}
                    onFocus={e => (e.target.style.borderBottomColor = '#1a2332')}
                    onBlur={e => (e.target.style.borderBottomColor = '#d1d5db')} />
                  {churchFormErrors.address && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{churchFormErrors.address}</p>}
                </div>

                <div style={S.fieldGroup}>
                  <label style={S.fieldLabel}>CITY <span style={S.required}>*</span></label>
                  <Select
                    ref={churchCityRef}
                    value={churchFormData.city ? tamilNaduCities.find(c => c.value === churchFormData.city) : null}
                    onChange={handleCitySelect}
                    options={tamilNaduCities}
                    placeholder="Select city..."
                    isSearchable
                    isClearable
                    styles={{
                      control: (provided) => ({
                        ...provided,
                        minHeight: '40px',
                        border: '1px solid #d1d5db',
                        borderRadius: '4px',
                        fontSize: '14px',
                      }),
                      menu: (provided) => ({
                        ...provided,
                        zIndex: 1000,
                      }),
                    }}
                  />
                  {churchFormErrors.city && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{churchFormErrors.city}</p>}
                </div>

                <div style={S.fieldGroup}>
                  <label style={S.fieldLabel}>PINCODE <span style={S.required}>*</span></label>
                  <input ref={churchPincodeRef} style={S.underlineInput} type="text" placeholder="Enter 6 digit pincode" value={churchFormData.pincode}
                    onChange={(e) => {
                      const pincode = restrictToNumbersOnly(e.target.value).slice(0, 6);
                      setChurchFormData({ ...churchFormData, pincode });
                      if (churchFormErrors.pincode) setChurchFormErrors({ ...churchFormErrors, pincode: '' });
                    }}
                    onFocus={e => (e.target.style.borderBottomColor = '#1a2332')}
                    onBlur={e => {
                      e.target.style.borderBottomColor = '#d1d5db';
                      // Validate pincode on blur
                      if (churchFormData.pincode && churchFormData.pincode.length !== 6) {
                        setChurchFormErrors({ ...churchFormErrors, pincode: 'Pincode must be exactly 6 digits' });
                      }
                    }} />
                  {churchFormErrors.pincode && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{churchFormErrors.pincode}</p>}
                </div>

                <hr style={S.divider} />

                <div style={S.sectionHeader}>
                  <div style={S.badge}>02</div>
                  <h2 style={S.sectionTitle}>Super Admin Account Creation</h2>
                </div>

                <div style={S.fieldGroup}>
                  <label style={S.fieldLabel}>SUPER ADMIN EMAIL <span style={S.required}>*</span></label>
                  <input ref={superAdminEmailRef} style={S.underlineInput} type="email" placeholder="admin@churchname.com" value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value.toLowerCase() });
                      if (formErrors.email) setFormErrors({ ...formErrors, email: '' });
                    }} required
                    onFocus={e => (e.target.style.borderBottomColor = '#1a2332')}
                    onBlur={e => (e.target.style.borderBottomColor = '#d1d5db')} />
                  {formErrors.email && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{formErrors.email}</p>}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5rem', marginBottom: '1.75rem' }}>
                  <div>
                    <label style={S.fieldLabel}>PASSWORD <span style={S.required}>*</span></label>
                    <div style={S.passwordRow}>
                      <input ref={superAdminPasswordRef} style={S.passwordInput} type={showPassword ? 'text' : 'password'} value={formData.password}
                        onChange={(e) => {
                          const value = e.target.value;
                          setFormData({ ...formData, password: value });
                          if (formErrors.password) setFormErrors({ ...formErrors, password: '' });
                          // Real-time validation: check if confirm password matches new password
                          if (confirmPassword && value && confirmPassword !== value) {
                            setFormErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
                          } else {
                            setFormErrors(prev => ({ ...prev, confirmPassword: '' }));
                          }
                        }} required placeholder="Enter password" />
                      <button type="button" style={S.eyeBtn} onClick={() => setShowPassword(p => !p)} tabIndex={-1}><EyeIcon open={showPassword} /></button>
                    </div>
                    <p style={S.passwordHint}>Must be at least 6 characters.</p>
                    {formErrors.password && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{formErrors.password}</p>}
                  </div>
                  <div>
                    <label style={S.fieldLabel}>CONFIRM PASSWORD <span style={S.required}>*</span></label>
                    <div style={S.passwordRow}>
                      <input ref={superAdminConfirmPasswordRef} style={S.passwordInput} type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword}
                        onChange={(e) => {
                          const value = e.target.value;
                          setConfirmPassword(value);
                          // Real-time validation: check if passwords match
                          const finalPassword = changePassword || formData.password;
                          if (value && finalPassword && value !== finalPassword) {
                            setFormErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
                          } else {
                            setFormErrors(prev => ({ ...prev, confirmPassword: '' }));
                          }
                        }} required placeholder="Confirm password" />
                      <button type="button" style={S.eyeBtn} onClick={() => setShowConfirmPassword(p => !p)} tabIndex={-1}><EyeIcon open={showConfirmPassword} /></button>
                    </div>
                    {formErrors.confirmPassword && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{formErrors.confirmPassword}</p>}
                  </div>
                </div>


                <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem', alignItems: 'center', justifyContent: 'end' }}>
                  {(churchFormData.name || churchFormData.address || churchFormData.city || churchFormData.phone || churchFormData.email) && (
                    <button type="button" style={{ ...S.submitBtn, backgroundColor: 'transparent', color: '#000000' }}
                      onClick={() => {
                        setChurchFormData({ name: '', address: '', city: '', phone: '', email: '' });
                        setChurchLogo(null);
                        setChurchLogoPreview(null);
                        setChurchLogoError('');
                      }}>
                      Clear Form
                    </button>
                  )}
                  <button type="submit"
                    style={{ ...S.submitBtn, ...((loading || churchLoading || !formData.email || !formData.password || !!churchLogoError) ? S.submitBtnDisabled : {}) }}
                    disabled={loading || churchLoading || !formData.email || !formData.password || !!churchLogoError}>
                    {churchLoading ? 'Creating Church…' : loading ? 'Creating Super Admin…' : 'Create Super Admin'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ═══════════════════ SUPER ADMIN ═══════════════════ */}
          {user.role === 'SUPER_ADMIN' && (
            <div className={styles.wrapper}>
              <div className={styles.header} style={{alignItems: 'center', padding: '20px'}}>
                <div>
                  <h1 className={styles.title}>Admin</h1>
                  <p className={styles.subtitle}>Create an Admin</p>
                </div>
                <div className={styles.headerActions}>
                    <button type="button" className={styles.btnAdd} onClick={openCreateModal}>
                    <i className="bi bi-person-plus" aria-hidden /> Add New
                  </button>
                  <button type="button" className={styles.btnExport} onClick={exportAdminsExcel} disabled={superAdminRows.length === 0}>
                    <i className="bi bi-printer" aria-hidden /> Export Excel
                  </button>
                
                </div>
              </div>

              {currentSuperAdmin && (
                <div className={styles.superAdminBanner}>
                  Current Super Admin: <strong>{currentSuperAdmin.name}</strong> ({currentSuperAdmin.email})
                </div>
              )}

              {message && (
                <div className={`${styles.alert} ${message.includes('success') ? styles.alertSuccess : styles.alertDanger}`}>
                  {message}
                </div>
              )}

              <div className={styles.card}>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email ID</th>
                        <th>Responsibility</th>
                        <th>View</th>
                        <th style={{ textAlign: 'start' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {superAdminRows.length === 0 ? (
                        <tr><td colSpan={5} className={styles.empty}>No admins found. Click Add New to create one.</td></tr>
                      ) : (
                        paginatedSuperAdminRows.map((admin) => (
                          <tr key={admin.id}>
                            <td>{admin.name}</td>
                            <td>{admin.email}</td>
                            <td><span className={styles.responsibility}>{admin.responsibility || '—'}</span></td>
                            <td className={styles.colCenter} style={{ textAlign: 'start' }}>
                              <button type="button" className={styles.btnView} title="View" onClick={() => handleViewAdmin(admin)}>
                                <img src='\images\view.png' alt="view" />
                              </button>
                            </td>
                            <td className={styles.colCenter} style={{ textAlign: 'start' }}>
                              <div className={styles.actionGroup}>
                                <button type="button" className={styles.btnIconKey} title="Change password" onClick={() => handlePasswordChange(admin)}>
                                  <i className="bi bi-key" aria-hidden />
                                </button>
                                <button type="button" className={styles.btnIconEdit} title="Edit" onClick={() => handleEditAdmin(admin)}>
                                  <img src='\images\edit.png' alt="edit" />
                                </button>
                                <button type="button" className={styles.btnIconDelete} title="Delete"
                                  onClick={() => handleDeleteAdmin(admin)} disabled={!!deleteLoading?.[admin.id]} style={{ padding: '0' }}>
                                  <img src='\images\delete.png' alt="delete" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {superAdminRows.length > 0 && (
                  <div className={styles.paginationWrap}>
                    <div className={styles.rowsSelect}>
                      <span>Show</span>
                      <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}>
                        {[1, 5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                      <span>per page</span>
                    </div>
                    <div className={styles.pagination}>
                      <button className={styles.pageBtn} disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}>‹</button>
                      {getPageNumbers().map((p, idx) =>
                        p === '...'
                          ? <span key={idx} className={styles.pageEllipsis}>...</span>
                          : <button key={p} className={`${styles.pageBtn} ${currentPage === p ? styles.active : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
                      )}
                      <button className={styles.pageBtn} disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)}>›</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═══════════════════ MODALS ═══════════════════ */}

          {/* Create Admin Modal */}
          {showCreateModal && user?.role === 'SUPER_ADMIN' && (
            <div className="modal-overlay">
              <div className={`modal ${styles.createModal}`}>
                <div className="modal-header">
                  <h3>Create Admin</h3>
                  <button type="button" className="modal-close" onClick={closeCreateModal} aria-label="Close">&times;</button>
                </div>
                <form onSubmit={submitCreateAdmin}>
                  <div className="modal-body">
                    {message && <p style={{ color: message.includes('success') ? '#16a34a' : '#dc2626', fontSize: 14, marginBottom: 16 }}>{message}</p>}
                    <div className={styles.formGrid}>
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>ID No</label>
                        <input className={styles.formInput} disabled placeholder="Assigned automatically" />
                      </div>
                      <NameInputWithPrefix
                        label="Name"
                        nameValue={formData.name}
                        prefixValue={formData.namePrefix}
                        onNameChange={(val) => handleInputChange('name', val)}
                        onPrefixChange={(val) => setFormData({ ...formData, namePrefix: val })}
                        required
                        placeholderText="Enter admin name"
                        restrictFn={(val) => val.replace(/[^a-zA-Z\s]/g, '')}
                      />
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>User ID</label>
                        <input className={styles.formInput} type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value.toLowerCase() })} required placeholder="Enter user id" />
                      </div>
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Responsibility</label>
                        <input className={styles.formInput} value={formData.responsibility} onChange={(e) => setFormData({ ...formData, responsibility: e.target.value })} required placeholder="Enter the Responsibility" />
                      </div>
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Password</label>
                        <div className={styles.passwordWrap}>
                          <input className={styles.formInput} type={showPassword ? 'text' : 'password'} value={formData.password} onChange={(e) => {
                            const value = e.target.value;
                            setFormData({ ...formData, password: value });
                            // Real-time validation: check if confirm password matches new password
                            if (confirmPassword && value && confirmPassword !== value) {
                              setFormErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
                            } else if (confirmPassword && value && confirmPassword === value) {
                              setFormErrors(prev => ({ ...prev, confirmPassword: '' }));
                            }
                          }} required placeholder="Enter the Password" />
                          <button type="button" className={styles.eyeBtn} onClick={() => setShowPassword((p) => !p)} tabIndex={-1}><EyeIcon open={showPassword} /></button>
                        </div>
                      </div>
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Confirm Password</label>
                        <div className={styles.passwordWrap}>
                          <input className={styles.formInput} type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => {
                            const value = e.target.value;
                            setConfirmPassword(value);
                            // Real-time validation: check if passwords match
                            if (value && formData.password && value !== formData.password) {
                              setFormErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
                            } else {
                              setFormErrors(prev => ({ ...prev, confirmPassword: '' }));
                            }
                          }} required placeholder="Confirm password" />
                          <button type="button" className={styles.eyeBtn} onClick={() => setShowConfirmPassword((p) => !p)} tabIndex={-1}><EyeIcon open={showConfirmPassword} /></button>
                        </div>
                        {formErrors.confirmPassword && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>{formErrors.confirmPassword}</p>}
                      </div>
                    </div>
                    <div className={styles.selectAllRow}>
                      <button
                        type="button"
                        className={styles.btnSelectAll}
                        onClick={() => handleSelectAllItems(selectedServiceKeys, setSelectedServiceKeys, setSelectAllItems, coreFeatures, setCoreFeatures)}
                        disabled={loading}
                      >
                        {selectAllItems ? 'Deselect All' : 'Select All'}
                      </button>
                    </div>
                    {renderServicesAssignment(
                      selectedServiceKeys,
                      setSelectedServiceKeys,
                      loading,
                      true,
                      null,
                      null,
                      ['prayer']
                    )}
                    <div className={styles.serviceSection}>
                      <div className={styles.serviceSectionHeader}>
                        <i className="bi bi-stars" aria-hidden /> Core Features
                      </div>
                      <div className={styles.serviceSectionBody}>
                        {[
                          { key: 'families', label: 'Families' },
                          { key: 'offerings', label: 'Offerings' },
                          { key: 'members', label: 'Members' },
                          { key: 'newBelievers', label: 'New Believers' },
                        ].map((feature) => (
                          <div key={feature.key} className={styles.toggleRow}>
                            <span>{feature.label}</span>
                            <Toggle checked={coreFeatures[feature.key]} onChange={(val) => setCoreFeatures(prev => ({ ...prev, [feature.key]: val }))} disabled={loading} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className={styles.serviceSection}>
                      <div className={styles.serviceSectionHeader}>
                        <i className="bi bi-calendar-check" aria-hidden /> Attendance
                      </div>
                      <div className={styles.serviceSectionBody}>
                        {ATTENDANCE_SERVICE_KEYS
                        .filter(key => availableServices.some(s => s.key === key && s.enabled))
                        .map((key) => {
                          const label = key === 'attendance' ? 'Sunday Attendance' 
                            : key === 'MainChurchMinisterAttendance' ? 'Main Church Minister Attendance'
                            : 'Prayer Room Minister Attendance';
                          return (
                            <div key={key} className={styles.toggleRow}>
                              <span>{label}</span>
                              <Toggle checked={coreFeatures[key]} onChange={(val) => setCoreFeatures(prev => ({ ...prev, [key]: val }))} disabled={loading} />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {renderServicesAssignment(
                      selectedServiceKeys,
                      setSelectedServiceKeys,
                      loading,
                      true,
                      null,
                      null,
                      ['church', 'management', 'visiting', 'stocks']
                    )}
                    {message && <p style={{ color: message.includes('success') ? '#16a34a' : '#dc2626', fontSize: 14, marginTop: 12 }}>{message}</p>}
                  </div>
                  <div className="modal-footer">
                    <button type="button" className={styles.btnCancel} onClick={closeCreateModal}>Cancel</button>
                    <button
                      type="submit"
                      className={styles.btnSubmit}
                      disabled={loading || !formData.password || !confirmPassword || !!formErrors.confirmPassword}
                    >
                      {loading ? 'Creating...' : 'Create Admin'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Password Change Modal */}
          {showPasswordChange && selectedAdmin && (
            <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
              <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: 8, maxWidth: 400, width: '90%', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                <h3 style={{ marginBottom: '1rem', color: '#333' }}>Change Password for {selectedAdmin.name}</h3>
                <p style={{ color: '#666', fontSize: 14, marginBottom: '1rem' }}>Email: {selectedAdmin.email}</p>
                <form onSubmit={submitPasswordChange}>
                  <div className="form-group">
                    <label>New Password *</label>
                    <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required placeholder="Enter new password (min 6 characters)"
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 4, fontSize: 14 }} />
                  </div>
                  {passwordChangeMessage && (
                    <p style={{ color: passwordChangeMessage.includes('success') ? 'green' : 'red', fontSize: 14, marginBottom: '1rem' }}>{passwordChangeMessage}</p>
                  )}
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                    <button type="submit" className="btn btn-primary" disabled={passwordChangeLoading || !newPassword} style={{ flex: 1 }}>
                      {passwordChangeLoading ? 'Changing...' : 'Change Password'}
                    </button>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1 }}
                      onClick={() => { setShowPasswordChange(false); setSelectedAdmin(null); setNewPassword(''); setPasswordChangeMessage(''); }}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* View Modal */}
          {showViewModal && selectedAdminForView && (
            <div className="modal-overlay" onClick={() => { setShowViewModal(false); setSelectedAdminForView(null); }}>
              <div className={`modal ${styles.createModal}`} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header" style={{ background: '#2c3e50', color: '#fff', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Admin Details</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button type="button" onClick={() => downloadAdminPdf(selectedAdminForView)} title="generate pdf report"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '22px', color: '#fff', padding: '4px 6px', display: 'inline-flex', alignItems: 'center' }}>
                      <i className="bi bi-filetype-pdf" aria-hidden />
                    </button>
                    <button type="button" onClick={() => { setShowViewModal(false); setSelectedAdminForView(null); }} aria-label="Close"
                      style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: '2px 6px' }}>×</button>
                  </div>
                </div>
                <div className="modal-body">
                  <div className={styles.formGrid}>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Name</label>
                      <input className={styles.formInput} disabled value={selectedAdminForView.name || 'N/A'} />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Email</label>
                      <input className={styles.formInput} disabled value={selectedAdminForView.email || 'N/A'} />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Role</label>
                      <input className={styles.formInput} disabled value={selectedAdminForView.responsibility || 'N/A'} />
                    </div>
                    {selectedAdminForView.church && (
                      <div className={styles.formGroup}>
                        <label className={styles.formLabel}>Church</label>
                        <input className={styles.formInput} disabled value={selectedAdminForView.church.name || 'N/A'} />
                      </div>
                    )}
                    {user.role === 'SUPER_ADMIN' && selectedAdminForView.role === 'ADMIN' && (
                      <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                        <label className={styles.formLabel}>Enabled Services</label>
                        <div style={{ marginTop: 6 }}>
                          {viewServicesLoading
                            ? <p style={{ margin: 0, color: '#6b7280', fontSize: 13 }}>Loading…</p>
                            : selectedAdminViewServiceKeys.length === 0
                              ? <p style={{ margin: 0, color: '#6b7280', fontSize: 13 }}>No services enabled</p>
                              : <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                {selectedAdminViewServiceKeys.map(k => (
                                  <span key={k} className="badge badge-primary" style={{ fontSize: 12, padding: '4px 8px' }}>{serviceKeyToLabel(k)}</span>
                                ))}
                              </div>
                          }
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className={styles.btnCancel} onClick={() => { setShowViewModal(false); setSelectedAdminForView(null); }}>Close</button>
                </div>
              </div>
            </div>
          )}

          {/* Edit Modal */}
          {showEditModal && selectedAdminForEdit && (
            <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
              <div style={{ backgroundColor: 'white', borderRadius: 8, maxWidth: 650, width: '90%', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', scrollbarWidth: 'none' }}>
                <div style={{ background: '#2D3E50', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTopLeftRadius: 8, borderTopRightRadius: 8 }}>
                  <h3 style={{ margin: 0, color: '#FFFFFF', fontSize: 18, fontWeight: 600 }}>Edit Admin</h3>
                  <button type="button" onClick={() => { setShowEditModal(false); setSelectedAdminForEdit(null); setEditMessage(''); setEditSelectedServiceKeys([]); setEditSelectAllItems(false); setEditName(''); setEditResponsibility(''); setEditPassword(''); }} style={{ background: 'none', border: 'none', color: '#FFFFFF', fontSize: 24, cursor: 'pointer', padding: 0, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 4, transition: 'background 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseLeave={(e) => e.currentTarget.style.background = 'none'}>×</button>
                </div>
                <div style={{ padding: '2rem' }}>
                <p style={{ color: '#666', fontSize: 14, marginBottom: '1rem' }}>Email: {selectedAdminForEdit.email}</p>
                <form onSubmit={submitEditAdminServices}>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: '#333' }}>Name</label>
                    <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} required placeholder="Enter the Name"
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 4, fontSize: 14 }} />
                  </div>
                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: '#333' }}>Responsibility</label>
                    <input type="text" value={editResponsibility} onChange={(e) => setEditResponsibility(e.target.value)} required placeholder="Enter responsibility"
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 4, fontSize: 14 }} />
                  </div>
                  <div className={styles.selectAllRow}>
                    <button
                      type="button"
                      className={styles.btnSelectAll}
                      onClick={() => handleSelectAllItems(editSelectedServiceKeys, setEditSelectedServiceKeys, setEditSelectAllItems, editCoreFeatures, setEditCoreFeatures)}
                      disabled={editLoading || editPrefillLoading}
                    >
                      {editSelectAllItems ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>
                  {renderServicesAssignment(
                    editSelectedServiceKeys,
                    setEditSelectedServiceKeys,
                    editPrefillLoading || editLoading,
                    true,
                    null,
                    null,
                    ['prayer']
                  )}
                  <div className={styles.serviceSection}>
                    <div className={styles.serviceSectionHeader}>
                      <i className="bi bi-stars" aria-hidden /> Core Features
                    </div>
                    <div className={styles.serviceSectionBody}>
                      {[
                        { key: 'families', label: 'Families' },
                        { key: 'offerings', label: 'Offerings' },
                        { key: 'members', label: 'Members' },
                        { key: 'newBelievers', label: 'New Believers' },
                      ].map((feature) => (
                        <div key={feature.key} className={styles.toggleRow}>
                          <span>{feature.label}</span>
                          <Toggle checked={editCoreFeatures[feature.key]} onChange={(val) => setEditCoreFeatures(prev => ({ ...prev, [feature.key]: val }))} disabled={editLoading || editPrefillLoading} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={styles.serviceSection}>
                    <div className={styles.serviceSectionHeader}>
                      <i className="bi bi-calendar-check" aria-hidden /> Attendance
                    </div>
                    <div className={styles.serviceSectionBody}>
                      {ATTENDANCE_SERVICE_KEYS.map((key) => {
                        const label = key === 'attendance' ? 'Sunday Attendance' 
                          : key === 'MainChurchMinisterAttendance' ? 'Main Church Minister Attendance'
                          : 'Prayer Room Minister Attendance';
                        return (
                          <div key={key} className={styles.toggleRow}>
                            <span>{label}</span>
                            <Toggle checked={editCoreFeatures[key]} onChange={(val) => setEditCoreFeatures(prev => ({ ...prev, [key]: val }))} disabled={editLoading || editPrefillLoading} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="form-group">
                
                    {renderServicesAssignment(
                      editSelectedServiceKeys,
                      setEditSelectedServiceKeys,
                      editPrefillLoading || editLoading,
                      true,
                      null,
                      null,
                      ['church', 'management', 'visiting', 'stocks']
                    )}
                  </div>
                  {editMessage && (
                    <p style={{ color: editMessage.includes('success') || editMessage.includes('Updated') ? 'green' : 'red', fontSize: 14, marginBottom: '1rem' }}>{editMessage}</p>
                  )}
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                    <button type="submit" className="btn btn-primary" disabled={editLoading || editPrefillLoading} style={{ flex: 1 }}>
                      {editLoading ? 'Updating...' : editPrefillLoading ? 'Loading…' : 'Update'}
                    </button>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1 }}
                      onClick={() => { setShowEditModal(false); setSelectedAdminForEdit(null); setEditMessage(''); setEditSelectedServiceKeys([]); setEditSelectAllItems(false); setEditName(''); setEditResponsibility(''); setEditPassword(''); setEditCoreFeatures({ families: false, members: false, offerings: false, newBelievers: false, attendance: false, MainChurchMinisterAttendance: false, PrayerRoomMinisterAttendance: false }); }}>
                      Cancel
                    </button>
                  </div>
                </form>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
    </>
  );
}