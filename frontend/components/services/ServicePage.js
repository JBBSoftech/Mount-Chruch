'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import api from '../../lib/api';
import ExcelJS from 'exceljs';
import { Buffer } from 'buffer';
import jsPDF from 'jspdf';
import { capitalizeWords } from '../../lib/textFormat';
import BibleApiFetcher from './BibleApiFetcher';
import DatePicker from '../DatePicker';
import NameInputWithPrefix from '../ui/NameInputWithPrefix';
import dataStyles from '../../styles/dataTable.module.css';
import adminStyles from '../../styles/adminTable.module.css';
import LoadingOverlay from '../ui/LoadingOverlay';
import Cookies from 'js-cookie';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { useActionModal } from '../../context/ActionModalContext';
import { useToast } from '../../context/ToastContext';
import ServiceLeaderEntries from './ServiceLeaderEntries'; 
// ─── Image validation constants ───
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGE_SIZE_LABEL = '5MB';

function getPageNumbers(totalPages, currentPage) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (currentPage <= 4) return [1, 2, 3, 4, 5, '...', totalPages];
  if (currentPage >= totalPages - 3) {
    return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
}

// To capitalize the first character of each word

const toTitleCase = (value) =>
  value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());


function formatTableDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatViewValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value !== 'string') return value;
  return capitalizeWords(value);
}

function formatTableTime(value) {
  if (!value) return '—';

  if (typeof value === 'string') {
    const match = value.match(/T(\d{2}):(\d{2})(:\d{2})?/);
    if (match) {
      const hour = parseInt(match[1], 10);
      const minute = match[2];
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour % 12 || 12;
      return `${String(hour12).padStart(2, '0')}:${minute} ${ampm}`;
    }

    if (/^\d{2}:\d{2}(:\d{2})?$/.test(value)) {
      const parts = value.split(':');
      const hour = parseInt(parts[0], 10);
      const minute = parts[1];
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour % 12 || 12;
      return `${String(hour12).padStart(2, '0')}:${minute} ${ampm}`;
    }
  }

  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) {
    const hour = d.getHours();
    const minute = String(d.getMinutes()).padStart(2, '0');
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${String(hour12).padStart(2, '0')}:${minute} ${ampm}`;
  }

  return String(value);
}

// Generic service list + form page
export default function ServicePage({
  title,
  endpoint,
  fields,
  tableColumns = null,
  embedded = false,
  hidePageHeader = false,
  externalAddTrigger = 0,
}) {
  const { confirmDelete, showSuccess } = useActionModal();
  const { showToast } = useToast();
  const [user, setUser] = useState(null);
  const [records, setRecords] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  // ── Member autocomplete state ─────────────────────────────────────────────────
  const [memberSuggestions, setMemberSuggestions] = useState([]);
  const [showMemberSuggestions, setShowMemberSuggestions] = useState(false);

  // ── Marriage groom/bride autocomplete state ───────────────────────────────────
  const [groomMemberSuggestions, setGroomMemberSuggestions] = useState([]);
  const [showGroomMemberSuggestions, setShowGroomMemberSuggestions] = useState(false);
  const [brideMemberSuggestions, setBrideMemberSuggestions] = useState([]);
  const [showBrideMemberSuggestions, setShowBrideMemberSuggestions] = useState(false);

  // ── Lead by member autocomplete state ───────────────────────────────────────
  const [leadByMemberSuggestions, setLeadByMemberSuggestions] = useState([]);
  const [showLeadByMemberSuggestions, setShowLeadByMemberSuggestions] = useState(false);
  const [activeLeadByIndex, setActiveLeadByIndex] = useState(null);

  // 40 Days Fasting Prayer autocomplete state
const [fastingMemberSuggestions, setFastingMemberSuggestions] = useState([]);
const [showFastingMemberSuggestions, setShowFastingMemberSuggestions] = useState(false);
const [activeFastingTarget, setActiveFastingTarget] = useState(null);

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [baptismRange, setBaptismRange] = useState('');
  const [baptismMonth, setBaptismMonth] = useState('');
  const [showBibleFetcher, setShowBibleFetcher] = useState(false);
  const [bibleFieldTarget, setBibleFieldTarget] = useState('');
 const [uploadingFields, setUploadingFields] = useState({}); 
  const [fileErrors, setFileErrors] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [churchName, setChurchName] = useState('');

  // Conditional styles based on user role
  const tableStyles = user?.role === 'ADMIN' ? adminStyles : dataStyles;

  useEffect(() => {
    try {
      const raw = Cookies.get('user');
      setUser(raw ? JSON.parse(raw) : {});
    } catch {
      setUser({});
    }
  }, []);

  // Fetch church name for auto-populating church place field
  useEffect(() => {
    const fetchChurchName = async () => {
      try {
        const { data } = await api.get('/churches/my-church');
        setChurchName(data?.name || '');
      } catch (err) {
        console.error('Church name fetch failed:', err.message);
      }
    };
    fetchChurchName();
  }, []);

  const fieldNames = fields.filter((f) => f.type !== 'section').map((f) => f.name);
  const hasField = (name) => fieldNames.includes(name);

  // ── Normalizers ──────────────────────────────────────────────────────────────


const normalizeLeadByList = (value) => {
  const emptyEntry = {
    name: '',
    isMember: false,
    memberId: null,
    prefix: '',
  };

  if (!value) return [{ ...emptyEntry }];

  let entries = value;

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      entries = Array.isArray(parsed) ? parsed : value.split(',');
    } catch {
      entries = value.split(',');
    }
  }

  if (!Array.isArray(entries)) {
    return [{ ...emptyEntry }];
  }

  const result = entries.map((item) => {
    if (typeof item === 'string') {
      return {
        ...emptyEntry,
        name: item.trim(),
      };
    }

    return {
      name: item?.name || '',
      isMember: item?.isMember === true,
      memberId: item?.memberId || null,
      prefix: item?.prefix || '',
    };
  });

  return result.length ? result : [{ ...emptyEntry }];
};


// Normalize Song, Worship and Song & Worship values
const normalizeNameList = (value) => {
  if (!value) return [''];

  let entries = value;

  // Handle old JSON-formatted records
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);

      if (Array.isArray(parsed)) {
        entries = parsed;
      } else {
        entries = value.split(',');
      }
    } catch {
      // Handle new comma-separated text
      entries = value.split(',');
    }
  }

  if (!Array.isArray(entries)) return [''];

  const names = entries
    .map((item) => {
      if (typeof item === 'string') return item.trim();

      return String(item?.name ?? '').trim();
    })
    .filter(Boolean);

  return names.length ? names : [''];
};

const normalizeSongList = (value) => normalizeNameList(value);

const normalizeWorshipList = (value) => normalizeNameList(value);

const normalizeSongAndWorshipList = (value) => normalizeNameList(value);

    // Normalize Song, Worship and Prayer entries for 40 Days Fasting Prayer
const normalizeFastingRoleList = (value) => {
  const emptyEntry = {
    name: '',
    isMember: false,
    memberId: null,
    prefix: '',
  };

  if (!value) return [{ ...emptyEntry }];

  let entries = value;

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);

      entries = Array.isArray(parsed)
        ? parsed
        : value.split(',');
    } catch {
      entries = value.split(',');
    }
  }

  if (!Array.isArray(entries)) {
    return [{ ...emptyEntry }];
  }

  const result = entries
    .map((item) => {
      if (typeof item === 'string') {
        return {
          ...emptyEntry,
          name: item.trim(),
        };
      }

      return {
        name: item?.name || '',
        isMember: item?.isMember === true,
        memberId: item?.memberId || null,
        prefix: item?.prefix || '',
      };
    })
    .filter((item) => item.name || item.isMember || item.memberId);

  return result.length ? result : [{ ...emptyEntry }];
};

  const normalizeAssigneeList = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      const parts = value.split(',').map((s) => s.trim()).filter(Boolean);
      return parts.length ? parts : [''];
    }
    return [''];
  };

  const normalizeActionList = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      const parts = value.split(',').map((s) => s.trim()).filter(Boolean);
      return parts.length ? parts : [''];
    }
    return [''];
  };

  const normalizeAssigneeActionPairs = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        // If not valid JSON, try to parse as legacy format
        const parts = value.split(',').map((s) => s.trim()).filter(Boolean);
        if (parts.length > 0) {
          return parts.map((p) => ({ assignee: p, action: '' }));
        }
      }
    }
    return [{ assignee: '', action: '' }];
  };

  // ── Helpers ───────────────────────────────────────────────────────────────────

  const isAttendanceField = (fieldName) => {
    return ['totalMale', 'totalFemale', 'totalChildren', 'total', 'nonBelievers'].includes(fieldName);
  };

  const getAttendanceFields = () => {
    return fields.filter(field => isAttendanceField(field.name));
  };

  const hasAttendanceFields = () => {
    return getAttendanceFields().length > 0;
  };

  const emptyForm = () => {
    const f = {};
    fields.forEach((field) => {
      if (field.type === 'section') return;
      f[field.name] = field.type === 'number' ? (field.default ?? 0) : (field.default ?? '');
    });
    return f;
  };

  const monthKeyForRecord = (rec) => {
    if (rec?.month) return rec.month;
    if (rec?.date) {
      const d = new Date(rec.date);
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      return `${d.getFullYear()}-${mm}`;
    }
    return '';
  };

  // ── Filtered display records ──────────────────────────────────────────────────

  const displayedRecords = (() => {
    if (endpoint === 'offerings' && selectedMonth) {
      return records.filter((r) => monthKeyForRecord(r) === selectedMonth);
    }
    if (endpoint === 'baptism' && baptismRange === 'month') {
      if (!baptismMonth) return records;
      return records.filter((r) => monthKeyForRecord(r) === baptismMonth);
    }
    return records;
  })();

  const normalizedSearchQuery = String(searchQuery || '').trim().toLowerCase();
  const visibleRecords = (() => {
    let result = displayedRecords;

    if (normalizedSearchQuery) {
      result = result.filter((rec) => {
        for (const [k, v] of Object.entries(rec || {})) {
          if (k === 'photo') continue;
          if (v === null || v === undefined) continue;
          if (typeof v === 'object') continue;
          if (String(v).toLowerCase().includes(normalizedSearchQuery)) return true;
        }
        return false;
      });
    }

    if (activeFilters && Object.keys(activeFilters).length > 0) {
      result = result.filter((rec) => {
        for (const [key, filterVal] of Object.entries(activeFilters)) {
          if (filterVal === '' || filterVal === null || filterVal === undefined) continue;

          if (key === 'startDate') {
            const recDate = rec.date || rec.dateOfDeath || rec.dob || rec.createdAt;
            if (!recDate) return false;
            const dStr = recDate.split('T')[0];
            if (dStr < filterVal) return false;
            continue;
          }

          if (key === 'endDate') {
            const recDate = rec.date || rec.dateOfDeath || rec.dob || rec.createdAt;
            if (!recDate) return false;
            const dStr = recDate.split('T')[0];
            if (dStr > filterVal) return false;
            continue;
          }

          // Amount range filtering for offerings
          if (key === 'minAmount' && endpoint === 'offerings') {
            const recAmount = Number(rec.amount || rec.totalAmount || 0);
            const minVal = Number(filterVal);
            if (recAmount < minVal) return false;
            continue;
          }

          if (key === 'maxAmount' && endpoint === 'offerings') {
            const recAmount = Number(rec.amount || rec.totalAmount || 0);
            const maxVal = Number(filterVal);
            if (recAmount > maxVal) return false;
            continue;
          }

          // Special handling for month field - convert month name to month number
          if (key === 'month') {
            const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
            const monthAbbreviations = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
            const filterLower = String(filterVal).toLowerCase();

            let monthNum = null;
            const nameIndex = monthNames.indexOf(filterLower);
            const abbrIndex = monthAbbreviations.indexOf(filterLower);

            if (nameIndex !== -1) {
              monthNum = String(nameIndex + 1).padStart(2, '0');
            } else if (abbrIndex !== -1) {
              monthNum = String(abbrIndex + 1).padStart(2, '0');
            } else if (!isNaN(Number(filterVal))) {
              monthNum = String(Number(filterVal)).padStart(2, '0');
            }

            if (monthNum) {
              const recVal = rec[key];
              if (!recVal) return false;
              return String(recVal).includes(monthNum);
            }
          }

          const recVal = rec[key];
          if (recVal === undefined || recVal === null) return false;

          if (typeof recVal === 'boolean') {
            const boolFilter = filterVal === 'true' || filterVal === true;
            if (recVal !== boolFilter) return false;
            continue;
          }

          if (typeof recVal === 'number' || !isNaN(Number(recVal))) {
            if (Number(recVal) !== Number(filterVal)) return false;
            continue;
          }

          if (!String(recVal).toLowerCase().includes(String(filterVal).toLowerCase())) return false;
        }
        return true;
      });
    }

    return result;
  })();

  const handleApplyFilters = () => {
    const cleaned = {};
    Object.entries(tempFilters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        cleaned[k] = v;
      }
    });
    setActiveFilters(cleaned);
    setShowFilterModal(false);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setTempFilters({});
    setActiveFilters(null);
    setShowFilterModal(false);
    setCurrentPage(1);
  };

  const offeringsMonthOptions = endpoint === 'offerings'
    ? Array.from(new Set(records.map(monthKeyForRecord).filter(Boolean))).sort().reverse()
    : [];

  const offeringsMonthTotal = endpoint === 'offerings'
    ? visibleRecords.reduce((sum, r) => sum + (Number(r.totalAmount ?? r.amount ?? 0) || 0), 0)
    : 0;

  const baptismMonthOptions = endpoint === 'baptism'
    ? Array.from(new Set(records.map(monthKeyForRecord).filter(Boolean))).sort().reverse()
    : [];

  // ── Data fetching ─────────────────────────────────────────────────────────────

  useEffect(() => { fetchRecords(); }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [endpoint, selectedMonth, baptismRange, baptismMonth, searchQuery, rowsPerPage]);

  useEffect(() => {
    const handleSearch = (e) => {
      const next = e?.detail?.value;
      if (typeof next === 'string') setSearchQuery(next);
    };
    const handleToggle = (e) => {
      const open = e?.detail?.open;
      if (typeof open === 'boolean') setShowFilters(open);
    };
    const handleHeaderFilterClick = () => {
      setShowFilterModal(prev => !prev);
    };

    window.addEventListener('serviceSearchQueryChange', handleSearch);
    window.addEventListener('serviceToggleFilters', handleToggle);
    window.addEventListener('triggerHeaderFilterClick', handleHeaderFilterClick);
    return () => {
      window.removeEventListener('serviceSearchQueryChange', handleSearch);
      window.removeEventListener('serviceToggleFilters', handleToggle);
      window.removeEventListener('triggerHeaderFilterClick', handleHeaderFilterClick);
    };
  }, []);

  useEffect(() => {
    if (showFilterModal) {
      setTempFilters(activeFilters || {});
    }
  }, [showFilterModal, activeFilters]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('servicePageHeaderSync', { detail: { searchQuery, showFilters } }));
    window.dispatchEvent(new CustomEvent('pageHeaderSearchSync', { detail: { searchQuery } }));
  }, [searchQuery, showFilters]);

  const fetchMemberSuggestions = useCallback(async ({ q = '', setter, showSetter }) => {
    try {
      const { data } = await api.get('/members/search', { params: { q, take: 15 } });
      const list = Array.isArray(data) ? data : [];
      setter(list);
      showSetter(list.length > 0);
    } catch {
      setter([]);
      showSetter(false);
    }
  }, []);

  // ── Offerings member autocomplete ─────────────────────────────────────────────
  useEffect(() => {
    if (endpoint !== 'offerings') return;

    const q = String(form.memberName || '').trim();
    const looksLikeMemberId = /^[a-z]{0,3}\d+$/i.test(q) || /^f/i.test(q);
    const minLen = looksLikeMemberId ? 1 : 2;

    if (q.length < minLen) {
      setMemberSuggestions([]);
      setShowMemberSuggestions(false);
      return;
    }

    const handle = setTimeout(async () => {
      await fetchMemberSuggestions({ q, setter: setMemberSuggestions, showSetter: setShowMemberSuggestions });
    }, 250);

    return () => clearTimeout(handle);
  }, [endpoint, form.memberName, fetchMemberSuggestions]);

  // ── Marriage groom autocomplete ───────────────────────────────────────────────
  useEffect(() => {
    if (endpoint !== 'marriage') return;

    const q = String(form.groomName || '').trim();
    const looksLikeMemberId = /^[a-z]{0,3}\d+$/i.test(q) || /^f/i.test(q);
    const minLen = looksLikeMemberId ? 1 : 2;

    if (q.length < minLen) {
      setGroomMemberSuggestions([]);
      setShowGroomMemberSuggestions(false);
      return;
    }

    const handle = setTimeout(async () => {
      await fetchMemberSuggestions({ q, setter: setGroomMemberSuggestions, showSetter: setShowGroomMemberSuggestions });
    }, 250);

    return () => clearTimeout(handle);
  }, [endpoint, form.groomName, fetchMemberSuggestions]);

  // ── Marriage bride autocomplete ───────────────────────────────────────────────
  useEffect(() => {
    if (endpoint !== 'marriage') return;

    const q = String(form.brideName || '').trim();
    const looksLikeMemberId = /^[a-z]{0,3}\d+$/i.test(q) || /^f/i.test(q);
    const minLen = looksLikeMemberId ? 1 : 2;

    if (q.length < minLen) {
      setBrideMemberSuggestions([]);
      setShowBrideMemberSuggestions(false);
      return;
    }

    const handle = setTimeout(async () => {
      await fetchMemberSuggestions({ q, setter: setBrideMemberSuggestions, showSetter: setShowBrideMemberSuggestions });
    }, 250);

    return () => clearTimeout(handle);
  }, [endpoint, form.brideName, fetchMemberSuggestions]);

  // ── Lead by member autocomplete ───────────────────────────────────────────────
  useEffect(() => {
    if (!hasField('leadBy') || !form.isMember || activeLeadByIndex === null) return;

    const leadByList = normalizeLeadByList(form.leadBy);
    const currentEntry = leadByList[activeLeadByIndex] || '';
    const q = String(currentEntry).trim();
    const looksLikeMemberId = /^[a-z]{0,3}\d+$/i.test(q) || /^f/i.test(q);
    const minLen = looksLikeMemberId ? 1 : 2;

    if (q.length < minLen) {
      setLeadByMemberSuggestions([]);
      setShowLeadByMemberSuggestions(false);
      return;
    }

    const handle = setTimeout(async () => {
      await fetchMemberSuggestions({ q, setter: setLeadByMemberSuggestions, showSetter: setShowLeadByMemberSuggestions });
    }, 250);

    return () => clearTimeout(handle);
  }, [hasField('leadBy'), form.isMember, form.leadBy, activeLeadByIndex, fetchMemberSuggestions]);

  const sortRecordsNewestFirst = (arr) => {
    const list = Array.isArray(arr) ? [...arr] : [];
    const toTime = (r) => {
      const d = r?.date ?? r?.createdAt ?? r?.updatedAt;
      if (!d) return 0;
      const t = new Date(d).getTime();
      return Number.isFinite(t) ? t : 0;
    };
    list.sort((a, b) => toTime(b) - toTime(a));
    return list;
  };

  const fetchRecords = async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => {
      setLoading(false);
      setMsg({ type: 'danger', text: 'Request timeout. Please try again.' });
    }, 15000);

    try {
      const { data } = await api.get(`/services/${endpoint}`);
      clearTimeout(timeoutId);
      setRecords(sortRecordsNewestFirst(data));
    } catch (error) {
      clearTimeout(timeoutId);
      console.error('Records load failed:', error.message);
      setMsg({ type: 'danger', text: 'Failed to load records' });
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  // ── Attendance total computation ──────────────────────────────────────────────

  const computeTotal = (draft) => {
    if (!hasField('total')) return draft;
    const usesAttendanceBreakdown =
      hasField('totalMale') || hasField('totalFemale') || hasField('totalChildren');
    if (!usesAttendanceBreakdown) return draft;

    const toInt = (v) => {
      if (v === '' || v === null || v === undefined) return 0;
      const n = Number.parseInt(String(v), 10);
      return Number.isFinite(n) ? n : 0;
    };

    const male = hasField('totalMale') ? toInt(draft.totalMale) : 0;
    const female = hasField('totalFemale') ? toInt(draft.totalFemale) : 0;
    const children = hasField('totalChildren') ? toInt(draft.totalChildren) : 0;

    return { ...draft, total: male + female + children };
  };

  // ── Ministers total computation ───────────────────────────────────────────────

  const computeMinistersTotal = (draft) => {
    if (!hasField('ministerTotal')) return draft;
    const usesMinistersBreakdown =
      hasField('ministerMale') || hasField('ministerFemale') || hasField('ministerChildren');
    if (!usesMinistersBreakdown) return draft;

    const toInt = (v) => {
      if (v === '' || v === null || v === undefined) return 0;
      const n = Number.parseInt(String(v), 10);
      return Number.isFinite(n) ? n : 0;
    };

    const male = hasField('ministerMale') ? toInt(draft.ministerMale) : 0;
    const female = hasField('ministerFemale') ? toInt(draft.ministerFemale) : 0;
    const children = hasField('ministerChildren') ? toInt(draft.ministerChildren) : 0;

    return { ...draft, ministerTotal: male + female + children };
  };

  // ── Form open / save / delete ─────────────────────────────────────────────────

  const openNew = () => {
    const newForm = computeTotal(computeMinistersTotal(emptyForm()));
    if (endpoint === 'marriage' && hasField('marriagePlace')) {
      newForm.marriagePlace = churchName || '';
    } else if (endpoint === 'baptism' && hasField('churchPlace')) {
      newForm.churchPlace = churchName || '';
    } else if (endpoint === 'baby-dedication' && hasField('churchPlace')) {
      newForm.churchPlace = churchName || '';
    } else if (endpoint === 'funeral' && hasField('churchPlace')) {
      newForm.churchPlace = churchName || '';
    }
    if (endpoint === 'offerings') {
      newForm.memberPrefix = '';
    }
    setForm(newForm);
    setFileErrors({});
    setFormErrors({});
    setEditing(null);
    setShowForm(true);
  };

  useEffect(() => {
    if (!externalAddTrigger) return;
    openNew();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalAddTrigger]);

  const openEdit = (rec) => {
    let mappedRec = { ...rec };
    if (endpoint === 'hospital-visiting') {
      mappedRec = { ...rec, name: rec.patientName, hospital: rec.hospitalName };
    }

    const normalizedDate = rec.date
  ? String(rec.date).slice(0, 10)
  : '';

const draft = computeTotal(
  computeMinistersTotal({
    ...mappedRec,
    date: normalizedDate,
  })
);

    // Handle custom offering type for offerings
    if (endpoint === 'offerings' && rec.offeringType) {
      const predefinedOptions = ['Tithe Offering', 'Missionary Offering', 'Building Fund Offering', 'Old Age Home offering', 'Village Ministry Offering', 'Thanksgiving Offering', '1st Service Offering', 'IInd Service Offering', 'Promise Service Offering', 'Family Prayer Offering', 'Special Meetings Offering', 'Special Missionary Offering', 'Box Offering'];
      if (!predefinedOptions.includes(rec.offeringType)) {
        draft.offeringType = 'Other';
        draft.customOfferingType = rec.offeringType;
      }
    }

    if (Object.prototype.hasOwnProperty.call(draft, 'leadBy')) {
      draft.leadBy = normalizeLeadByList(draft.leadBy).map((item, idx) => {
        const nameToExtract = typeof item === 'object' ? item.name : item;
        const { prefix, name } = extractNamePrefix(nameToExtract);
        if (idx === 0) {
          if (!draft.leadByPrefix) draft.leadByPrefix = prefix;
        } else if (prefix) {
          draft[`leadByPrefix_${idx}`] = prefix;
        }
        if (draft[`leadByMemberId_${idx}`]) {
          draft[`leadByMemberId_${idx}`] = draft[`leadByMemberId_${idx}`];
        }
        return typeof item === 'object' ? { ...item, name } : name;
      });
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'PrayerLeadby')) {
      draft.PrayerLeadby = normalizeLeadByList(draft.PrayerLeadby).map((item, idx) => {
        const nameToExtract = typeof item === 'object' ? item.name : item;
        const { prefix, name } = extractNamePrefix(nameToExtract);
        if (idx === 0) {
          if (!draft.PrayerLeadbyPrefix) draft.PrayerLeadbyPrefix = prefix;
        } else if (prefix) {
          draft[`PrayerLeadbyPrefix_${idx}`] = prefix;
        }
        return typeof item === 'object' ? { ...item, name } : name;
      });
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'whoConducuted')) {
      const { prefix, name } = extractNamePrefix(draft.whoConducuted);
      if (!draft.whoConducutedPrefix) draft.whoConducutedPrefix = prefix;
      draft.whoConducuted = name;
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'givenBy')) {
      const { prefix, name } = extractNamePrefix(draft.givenBy);
      if (!draft.givenByPrefix) draft.givenByPrefix = prefix;
      draft.givenBy = name;
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'prayerLead')) {
      const { prefix, name } = extractNamePrefix(draft.prayerLead);
      if (!draft.prayerLeadPrefix) draft.prayerLeadPrefix = prefix;
      draft.prayerLead = name;
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'assignee')) {
      draft.assignee = normalizeAssigneeList(draft.assignee);
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'action')) {
      draft.action = normalizeActionList(draft.action);
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'song')) {
      draft.song = normalizeSongList(draft.song);
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'worship')) {
      draft.worship = normalizeWorshipList(draft.worship);
    }
    if (Object.prototype.hasOwnProperty.call(draft, 'songAndWorship')) {
      draft.songAndWorship = normalizeSongAndWorshipList(draft.songAndWorship);
    }

    if (Object.prototype.hasOwnProperty.call(draft, 'communionService')) {
      draft.communionService = draft.communionService ? 'true' : '';
    }

    if (endpoint === 'offerings') {
      if (Object.prototype.hasOwnProperty.call(draft, 'memberNamePrefix') && draft.memberNamePrefix) {
        draft.memberPrefix = draft.memberNamePrefix;
      } else {
        const prefixMatch = /^((Mr|Mrs|Ms))\s+(.+)$/.exec(String(draft.memberName || ''));
        if (prefixMatch) {
          draft.memberPrefix = prefixMatch[1];
          draft.memberName = prefixMatch[3];
        } else {
          draft.memberPrefix = '';
        }
      }
    }
    console.log('Original record date:', rec.date);
console.log('Mapped record date:', mappedRec.date);
console.log('Final draft date:', draft.date);
    setForm(draft);
    setFileErrors({});
    setEditing(rec.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaving(true);
    try {
      const payload = { ...form };
      if (endpoint === 'offerings') {
        payload.memberNamePrefix = payload.memberPrefix || '';
        delete payload.memberPrefix;
        if (payload.offeringType === 'Other' && payload.customOfferingType) {
          payload.offeringType = payload.customOfferingType;
        }
        delete payload.customOfferingType;
      }

      if (Object.prototype.hasOwnProperty.call(payload, 'leadBy')) {
        const list = normalizeLeadByList(payload.leadBy);
        const field = fields.find(f => f.name === 'leadBy');
        
        // Check if this is a multi-input leadBy with memberOrNot
        if (field && field.multi === true && field.memberOrNot === true) {
          // Send as array of objects with name and isMember, including prefixes
          payload.leadBy = list.filter(item => {
            if (typeof item === 'object') {
              return item.name && item.name.trim();
            }
            return item && item.trim();
          }).map((item, idx) => {
            const name = typeof item === 'object' ? item.name : item;
            const prefix = String(payload[idx === 0 ? 'leadByPrefix' : `leadByPrefix_${idx}`] || '').trim();
            const finalName = prefix ? `${prefix} ${name}` : name;
            if (typeof item === 'object') {
              return { name: finalName.trim(), isMember: item.isMember };
            }
            return { name: finalName.trim(), isMember: false };
          });
          // Clean up prefix fields
          delete payload.leadByPrefix;
          Object.keys(payload).forEach((key) => {
            if (/^leadByPrefix_\d+$/.test(key)) {
              delete payload[key];
            }
          });
        } else {
          // Old format: comma-separated string with prefixes
          const normalized = list.map((value, idx) => {
            const name = String(value || '').trim();
            if (!name) return '';
            const prefix = String(payload[idx === 0 ? 'leadByPrefix' : `leadByPrefix_${idx}`] || '').trim();
            return prefix ? `${prefix} ${name}` : name;
          }).filter(Boolean);
          payload.leadBy = normalized.join(', ');
          if (payload.isMember) {
            list.forEach((_, idx) => {
              const memberIdKey = `leadByMemberId_${idx}`;
              if (payload[memberIdKey]) {
                payload[memberIdKey] = payload[memberIdKey];
              }
            });
          }
          Object.keys(payload).forEach((key) => {
            if (/^leadByPrefix_\d+$/.test(key)) {
              delete payload[key];
            }
          });
        }
      }
      if (Object.prototype.hasOwnProperty.call(payload, 'PrayerLeadby')) {
        const list = normalizeLeadByList(payload.PrayerLeadby);
        const field = fields.find(f => f.name === 'PrayerLeadby');
        
        // Check if this is a multi-input PrayerLeadby with memberOrNot
        if (field && field.multi === true && field.memberOrNot === true) {
          // Send as array of objects with name and isMember, including prefixes
          payload.PrayerLeadby = list.filter(item => {
            if (typeof item === 'object') {
              return item.name && item.name.trim();
            }
            return item && item.trim();
          }).map((item, idx) => {
            const name = typeof item === 'object' ? item.name : item;
            const prefix = String(payload[idx === 0 ? 'PrayerLeadbyPrefix' : `PrayerLeadbyPrefix_${idx}`] || '').trim();
            const finalName = prefix ? `${prefix} ${name}` : name;
            if (typeof item === 'object') {
              return { name: finalName.trim(), isMember: item.isMember };
            }
            return { name: finalName.trim(), isMember: false };
          });
          // Clean up prefix fields
          delete payload.PrayerLeadbyPrefix;
          Object.keys(payload).forEach((key) => {
            if (/^PrayerLeadbyPrefix_\d+$/.test(key)) {
              delete payload[key];
            }
          });
        } else {
          // Old format: comma-separated string with prefixes
          const normalized = list.map((value, idx) => {
            const name = String(value || '').trim();
            if (!name) return '';
            const prefix = String(payload[idx === 0 ? 'PrayerLeadbyPrefix' : `PrayerLeadbyPrefix_${idx}`] || '').trim();
            return prefix ? `${prefix} ${name}` : name;
          }).filter(Boolean);
          payload.PrayerLeadby = normalized.join(', ');
          Object.keys(payload).forEach((key) => {
            if (/^PrayerLeadbyPrefix_\d+$/.test(key)) {
              delete payload[key];
            }
          });
        }
      }
      if (Object.prototype.hasOwnProperty.call(payload, 'whoConducuted')) {
        const name = String(payload.whoConducuted || '').trim();
        const prefix = String(payload.whoConducutedPrefix || '').trim();
        payload.whoConducuted = prefix ? `${prefix} ${name}` : name;
        delete payload.whoConducutedPrefix;
      }
      if (Object.prototype.hasOwnProperty.call(payload, 'givenBy')) {
        const name = String(payload.givenBy || '').trim();
        const prefix = String(payload.givenByPrefix || '').trim();
        payload.givenBy = prefix ? `${prefix} ${name}` : name;
        delete payload.givenByPrefix;
      }
      if (Object.prototype.hasOwnProperty.call(payload, 'prayerLead')) {
        const name = String(payload.prayerLead || '').trim();
        const prefix = String(payload.prayerLeadPrefix || '').trim();
        payload.prayerLead = prefix ? `${prefix} ${name}` : name;
        delete payload.prayerLeadPrefix;
      }
      if (Object.prototype.hasOwnProperty.call(payload, 'assignee')) {
        const list = normalizeAssigneeList(payload.assignee);
        payload.assignee = list.map((s) => String(s || '').trim()).filter(Boolean).join(', ');
      }
      if (Object.prototype.hasOwnProperty.call(payload, 'action')) {
        const list = normalizeActionList(payload.action);
        payload.action = list.map((s) => String(s || '').trim()).filter(Boolean).join(', ');
      }
// vision-fasting: preserve structured member details
if (endpoint === 'vision-fasting') {
  ['song', 'worship', 'prayer'].forEach((fieldName) => {
    if (Object.prototype.hasOwnProperty.call(payload, fieldName)) {
      payload[fieldName] = normalizeFastingRoleList(payload[fieldName])
        .filter((item) => item.name.trim() !== '')
        .map((item) => ({
          name: item.name.trim(),
          isMember: item.isMember,
          memberId: item.isMember ? item.memberId : null,
          prefix: item.prefix,
        }));
    }
  });
} else {
  if (Object.prototype.hasOwnProperty.call(payload, 'song')) {
    const list = normalizeSongList(payload.song);
    payload.song = list.map((s) => String(s || '').trim()).filter(Boolean).join(', ');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'worship')) {
    const list = normalizeWorshipList(payload.worship);
    payload.worship = list.map((s) => String(s || '').trim()).filter(Boolean).join(', ');
  }
}
      if (Object.prototype.hasOwnProperty.call(payload, 'songAndWorship')) {
        const list = normalizeSongAndWorshipList(payload.songAndWorship);
        payload.songAndWorship = list.map((s) => String(s || '').trim()).filter(Boolean).join(', ');
      }

      if (Object.prototype.hasOwnProperty.call(payload, 'communionService')) {
        payload.communionService = payload.communionService === 'true' || payload.communionService === 'yes' || payload.communionService === '1';
      }

      fields
        .filter((f) => f.type === 'number')
        .forEach((f) => {
          const v = payload[f.name];
          if (v === '' || v === null || v === undefined) {
            payload[f.name] = 0;
          } else {
            payload[f.name] = Number.parseInt(String(v), 10) || 0;
          }
        });

      Object.assign(payload, computeTotal(payload));

      if (editing) {
        await api.put(`/services/${endpoint}/${editing}`, payload);
      } else {
        await api.post(`/services/${endpoint}`, payload);
      }

      setShowForm(false);
      fetchRecords();
      showSuccess({ message: 'Your changes have been updated successfully.' });
      setMsg({ type: 'success', text: `${title} saved successfully.` });
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.message || 'Save failed' });
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    const ok = await confirmDelete({ message: 'Are you Sure you want to Delete?' });
    if (!ok) return;
    try {
      await api.delete(`/services/${endpoint}/${id}`);
      fetchRecords();
    } catch {
      setMsg({ type: 'danger', text: 'Delete failed' });
    }
  };

  // ── View modal ────────────────────────────────────────────────────────────────

  const handleViewRecord = (rec) => {
    setSelectedRecord(computeTotal(computeMinistersTotal(rec)));
    setShowViewModal(true);
  };

  // ── Bible fetcher ─────────────────────────────────────────────────────────────

  const openBibleFetcher = (fieldName) => {
    setBibleFieldTarget(fieldName);
    setShowBibleFetcher(true);
  };

  const handleVerseSelect = (verseText) => {
    setForm((prev) => ({ ...prev, [bibleFieldTarget]: verseText }));
    setShowBibleFetcher(false);
    setBibleFieldTarget('');
  };

  // ── File upload / view ────────────────────────────────────────────────────────

const handleFileUpload = async (fieldName, file) => {
  if (!file) return;

  if (endpoint === 'marriage' || endpoint === 'funeral' || endpoint === 'baptism') {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFileErrors({ ...fileErrors, [fieldName]: 'Only image files (PNG, JPEG, JPG) are allowed' });
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFileErrors({ ...fileErrors, [fieldName]: 'Please upload an image within 5MB' });
      return;
    }
  } else if (ALLOWED_IMAGE_TYPES.includes(file.type) && file.size > MAX_IMAGE_SIZE_BYTES) {
    setFileErrors({ ...fileErrors, [fieldName]: 'Please upload an image within 5MB' });
    return;
  }

  setUploadingFields((prev) => ({ ...prev, [fieldName]: true }));
  const formData = new FormData();
  formData.append('file', file);
  try {
    const { data } = await api.post('/upload/single', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setForm((prev) => ({ ...prev, [fieldName]: data.url }));
  } catch {
    setMsg({ type: 'danger', text: 'File upload failed' });
  } finally {
    setUploadingFields((prev) => ({ ...prev, [fieldName]: false }));
  }
};

  const handleViewFile = async (fileUrl) => {
    if (!fileUrl) return;
    if (!fileUrl.includes('.s3.') && !fileUrl.includes('amazonaws.com')) {
      window.open(fileUrl, '_blank');
      return;
    }
    try {
      const { data } = await api.get('/upload/presigned-url', { params: { url: fileUrl } });
      window.open(data.url, '_blank');
    } catch {
      setMsg({ type: 'danger', text: 'Failed to open file' });
    }
  };

  // ── Fetch member details and auto-fill form fields (marriage service) ─────────
const handleMemberSelect = async (memberIdOrObj, prefix) => {
  try {
    const memberId = typeof memberIdOrObj === 'object' && memberIdOrObj !== null
      ? memberIdOrObj.id
      : memberIdOrObj;

    const { data: member } = await api.get(`/members/${memberId}`);

    // Compute education string based on educationType and currentLevel
    let educationValue = '';
    const type = member.educationType || '';
    const level = member.currentLevel || '';
    const detail = member.educationDetail || '';

    if (type === 'School') {
      educationValue = level || detail;
    } else if (type === 'Diploma') {
      educationValue = level || detail;
    } else if (type === 'College') {
      educationValue = level || detail;
    } else {
      educationValue = detail;
    }

    const updates = {};

    if (prefix === 'groom') {
      updates.groomName = `${member.firstName || ''} ${member.lastName || ''}`.trim();
      updates.groomNamePrefix = member.firstNamePrefix || '';
      updates.groomDob = member.dob ? member.dob.split('T')[0] : '';
      updates.groomPhone = member.contactNo || '';
      updates.groomEducation = educationValue;
      updates.groomWork = member.occupation || '';
      updates.groomFatherName = member.family?.headName || '';
      updates.groomFatherNamePrefix = member.family?.headNamePrefix || '';

      const addressParts = [member.doorNoBuilding, member.street, member.area, member.taluk, member.pincode].filter(Boolean);
      updates.groomAddress = addressParts.join(', ');
      updates.groomIsMember = true;
    } else if (prefix === 'bride') {
      updates.brideName = `${member.firstName || ''} ${member.lastName || ''}`.trim();
      updates.brideNamePrefix = member.firstNamePrefix || '';
      updates.brideDob = member.dob ? member.dob.split('T')[0] : '';
      updates.bridePhone = member.contactNo || '';
      updates.brideEducation = educationValue;
      updates.brideWork = member.occupation || '';
      updates.brideFatherName = member.family?.headName || '';
      updates.brideFatherNamePrefix = member.family?.headNamePrefix || '';

      const addressParts = [member.doorNoBuilding, member.street, member.area, member.taluk, member.pincode].filter(Boolean);
      updates.brideAddress = addressParts.join(', ');
      updates.brideIsMember = true;
    }

    setForm(prev => ({ ...prev, ...updates }));
  } catch (err) {
    console.error('Member details fetch failed:', err.message);
    setMsg({ type: 'danger', text: 'Failed to fetch member details' });
  }
};
  // ── PDF generation ─────────────────────────────────────────────────────────────

  const downloadRecordPdf = async (record) => {
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      // Get church info for header
      let churchInfo = null;
      try {
        const churchResp = await api.get('/churches/my-church');
        churchInfo = churchResp.data;
      } catch (e) {
        console.warn('Church info fetch failed:', e.message);
      }

      const churchName = churchInfo?.name || 'Church';
      const logoUrl = churchInfo?.logo;

      // Helper function to fetch as data URL using backend proxy for S3
      const fetchAsDataUrl = async (url) => {
        if (!url) return '';
        if (String(url).startsWith('data:')) {
          return url;
        }

        // Use backend proxy endpoint for S3 URLs to avoid CORS issues
        if (String(url).includes('s3') || String(url).includes('amazonaws')) {
          try {
            const proxyResp = await api.get('/upload/image-base64', { params: { url } });
            return proxyResp.data.base64;
          } catch (err) {
            console.error('File proxy failed:', err.message);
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
          console.error('Data URL conversion failed:', err.message);
          throw err;
        }
      };

      // Add church logo if available
      const headerLogoSize = 45;
      const headerLogoX = 40;
      const headerLogoY = 30;
      let headerTextX = 110;

      if (logoUrl) {
        try {
          const dataUrl = await fetchAsDataUrl(logoUrl);
          const isPng = String(dataUrl).startsWith('data:image/png');
          const imgType = isPng ? 'PNG' : 'JPEG';
          doc.addImage(dataUrl, imgType, headerLogoX, headerLogoY, headerLogoSize, headerLogoSize);
          headerTextX = headerLogoX + headerLogoSize + 12;
        } catch (e) {
          console.warn('Logo load failed for PDF:', e.message);
        }
      }

      // Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text(churchName, headerTextX, 55);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(`${title} Report`, headerTextX, 75);

      // Separator line
      doc.setDrawColor(200);
      doc.line(40, 105, pageWidth - 40, 105);
      y = 130;

      // Prepare record data
      const rows = [];
      const photoFields = [];
      fields.filter(f => f.type !== 'section').forEach(field => {
        let value = getFieldValue(record, field.name);

        if (field.type === 'date') {
          value = value ? new Date(value).toLocaleDateString('en-IN') : '—';
        } else if (field.type === 'time') {
          value = formatTableTime(value);
        } else if (field.type === 'checkbox') {
          value = value ? 'Yes' : 'No';
        } else if (field.type === 'file') {
          if ((endpoint === 'marriage' || endpoint === 'funeral' || endpoint === 'baptism') && value) {
            photoFields.push({ label: field.label, url: value });
            value = 'See photos below';
          } else {
            value = value ? 'Yes' : 'No';
          }
        } else if (field.name === 'leadBy') {
          value = formatNameWithPrefix(record, 'leadBy') || '—';
        } else if (isNameField(field.name)) {
          value = formatNameWithPrefix(record, field.name) || '—';
        } else if (field.name === 'assignee') {
          value = normalizeAssigneeList(value)
            .map((s) => String(s || '').trim()).filter(Boolean).join(', ') || '—';
        } else if (isSongMulti(field)) {
          value = normalizeSongList(value)
            .map((s) => String(s || '').trim()).filter(Boolean).join(', ') || '—';
        } else if (isWorshipMulti(field)) {
          value = normalizeWorshipList(value)
            .map((s) => String(s || '').trim()).filter(Boolean).join(', ') || '—';
        } else {
          value = value || '—';
        }

        rows.push([field.label, value]);
      });

      // Draw record details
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

        if (y > 760) {
          doc.addPage();
          y = 60;
        }
      }

      // Add photos section for marriage, funeral, and baptism services
      if ((endpoint === 'marriage' || endpoint === 'funeral' || endpoint === 'baptism') && photoFields.length > 0) {
        y += 20;
        if (y > 700) {
          doc.addPage();
          y = 60;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text('Uploaded Photos', 40, y);
        y += 20;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);

        const photoSize = 80;
        const photoGap = 15;
        const photosPerRow = 2;
        let currentRowPhotos = 0;

        for (const photo of photoFields) {
          if (currentRowPhotos === 0) {
            y += 10;
          }

          const photoX = 40 + currentRowPhotos * (photoSize + photoGap);

          try {
            const photoDataUrl = await fetchAsDataUrl(photo.url);
            const isPng = String(photoDataUrl).startsWith('data:image/png');
            const imgType = isPng ? 'PNG' : 'JPEG';
            doc.addImage(photoDataUrl, imgType, photoX, y, photoSize, photoSize);

            doc.setFontSize(9);
            const labelWrapped = doc.splitTextToSize(photo.label, photoSize);
            doc.text(labelWrapped, photoX, y + photoSize + 8);
            doc.setFontSize(11);

            currentRowPhotos++;
            if (currentRowPhotos >= photosPerRow) {
              currentRowPhotos = 0;
              y += photoSize + 25;

              if (y > 700) {
                doc.addPage();
                y = 60;
              }
            }
          } catch (e) {
            console.warn('Photo load failed for PDF:', photo.label, e.message);
            doc.setFontSize(9);
            doc.text(`${photo.label}: (Failed to load)`, photoX, y);
            doc.setFontSize(11);
            currentRowPhotos++;
            if (currentRowPhotos >= photosPerRow) {
              currentRowPhotos = 0;
              y += 25;
            }
          }
        }

        if (currentRowPhotos > 0) {
          y += photoSize + 25;
        }
      }

      // Add updated by info if available
      if (record.updatedBy) {
        if (y > 700) {
          doc.addPage();
          y = 60;
        }
        y += 10;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('Updated By:', 40, y);
        y += 20;

        if (record.updatedBy.photo) {
          try {
            const adminDataUrl = await fetchAsDataUrl(record.updatedBy.photo);
            const isPng = String(adminDataUrl).startsWith('data:image/png');
            const imgType = isPng ? 'PNG' : 'JPEG';
            doc.addImage(adminDataUrl, imgType, 40, y, 60, 60);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(11);
            doc.text(`${record.updatedBy.name}`, 110, y + 20);
            doc.text(`${record.updatedBy.email}`, 110, y + 35);
            y += 70;
          } catch (e) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(11);
            doc.text(`${record.updatedBy.name} (${record.updatedBy.email})`, 40, y);
            y += 20;
          }
        } else {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(11);
          doc.text(`${record.updatedBy.name} (${record.updatedBy.email})`, 40, y);
          y += 20;
        }
      }

      // Save PDF
      const safeTitle = title.replace(/\s+/g, '_');
      const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      doc.save(`${safeTitle}_Report_${timestamp}.pdf`);
      showToast(`Download Successful ${safeTitle}_Report_${timestamp}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err.message);
      setMsg({ type: 'danger', text: 'Failed to generate PDF report' });
      setTimeout(() => setMsg(null), 3000);
    }
  };

  // ── Excel export ──────────────────────────────────────────────────────────────

  const exportToExcel = async () => {
    try {
      const allFields = fields.filter((f) => f.type !== 'section');
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(title);

      const headerRow = worksheet.addRow(allFields.map((f) => f.label));
      headerRow.font = { bold: true };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E0E0' } };

      for (let rowIndex = 0; rowIndex < visibleRecords.length; rowIndex++) {
        const record = visibleRecords[rowIndex];
        const rowData = [];

        for (let colIndex = 0; colIndex < allFields.length; colIndex++) {
          const field = allFields[colIndex];
          let value = record[field.name];

          if (field.type === 'date' && value) value = new Date(value).toLocaleDateString('en-IN');
          if (field.type === 'time' && value) value = formatTableTime(value);
          if (field.type === 'checkbox') value = value ? 'Yes' : 'No';
          if (field.type === 'select' && value && field.options) {
            const opt = field.options.find((o) => (o.value || o) === value);
            value = opt ? (opt.label || opt) : value;
          }
          if (field.step === '0.01' && value) value = parseFloat(value).toFixed(2);
          if (field.type === 'file' && value) { rowData.push(''); continue; }

          rowData.push(value || '');
        }

        const row = worksheet.addRow(rowData);

        // Embed images
        for (let colIndex = 0; colIndex < allFields.length; colIndex++) {
          const field = allFields[colIndex];
          if (field.type === 'file' && record[field.name]) {
            try {
              const { data } = await api.get('/upload/image-base64', { params: { url: record[field.name] } });
              const base64Data = data.base64.replace(/^data:image\/\w+;base64,/, '');
              const buffer = Buffer.from(base64Data, 'base64');
              const imageType = data.mimeType === 'image/png' ? 'png' : 'jpeg';
              const imageId = workbook.addImage({ buffer, extension: imageType });

              worksheet.addImage(imageId, {
                tl: { col: colIndex, row: rowIndex + 1 },
                br: { col: colIndex + 1, row: rowIndex + 2 },
                editAs: 'oneCell',
              });
              row.height = 80;
            } catch (imgErr) {
              console.error('Image embed failed:', imgErr.message);
              worksheet.getCell(rowIndex + 2, colIndex + 1).value =
                imgErr.response?.status === 404 ? 'Image not found' : record[field.name];
            }
          }
        }
      }

      // Auto-size columns
      worksheet.columns.forEach((col) => {
        let max = 0;
        col.eachCell({ includeEmpty: true }, (cell) => {
          const len = cell.value ? String(cell.value).length : 0;
          if (len > max) max = len;
        });
        col.width = Math.min(max + 2, 50);
      });

      // Add TOTAL AMOUNT summary row for offerings
      if (endpoint === 'offerings') {
        const totalAmount = visibleRecords.reduce((sum, r) => sum + (Number(r.amount || r.totalAmount || 0) || 0), 0);

        worksheet.addRow([]);

        const summaryRow = worksheet.addRow(allFields.map((f) => {
          if (f.name === 'amount') {
            return `TOTAL AMOUNT = ${totalAmount}`;
          }
          return '';
        }));

        summaryRow.font = { bold: true };
        summaryRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE0B0' } };
      }

      const cleanTitle = title.replace(/[^a-zA-Z0-9]/g, '_');
      const fileName = `${cleanTitle}_${new Date().toISOString().split('T')[0]}.xlsx`;
      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      window.URL.revokeObjectURL(url);

      showToast(`Download Successful ${fileName}`);
      setMsg({ type: 'success', text: `Excel exported: ${fileName}` });
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      console.error('Excel export failed:', err.message);
      setMsg({ type: 'danger', text: 'Excel export failed' });
    }
  };

  // ── Form field setter ─────────────────────────────────────────────────────────

  const restrictSpecialChars = (value) => {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[^a-zA-Z0-9\s.,'-]/g, '');
  };

  const restrictToLettersOnly = (value) => {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[^a-zA-Z\s]/g, '');
  };

  const restrictToNumbersOnly = (value) => {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[^0-9]/g, '');
  };

  const nameFields = new Set([
    'name', 'babyName', 'fatherName', 'motherName', 'groomName', 'groomFatherName',
    'groomWitnessName', 'brideName', 'brideFatherName', 'brideWitnessName', 'witness',
    'believerName', 'patientName', 'memberName', 'prayerLead',
    'whoWent', 'givenBy', 'whoConducuted', 'headName', 'familyHead',
    'childName', 'spouseName', 'firstName', 'lastName',
  ]);

  const isNameField = (fieldName) => nameFields.has(fieldName);

  const isLetterOnlyField = (fieldName) => {
    const letterOnlyFields = [
      'name', 'babyName', 'fatherName', 'motherName', 'groomName', 'groomFatherName',
      'groomWitnessName', 'brideName', 'brideFatherName', 'brideWitnessName', 'witness',
      'believerName', 'patientName', 'memberName', 'PrayerLeadby', 'prayerLead', 'whoWent',
      'givenBy', 'whoConducuted', 'headName', 'familyHead', 'childName',
      'spouseName', 'firstName', 'lastName', 'village', 'area', 'whichArea', 'churchPlace',
      'marriagePlace', 'assignee', 'event',
    ];
    return letterOnlyFields.includes(fieldName);
  };

  const isNumberOnlyField = (fieldName) => {
    const numberOnlyFields = [
      'phone', 'groomPhone', 'bridePhone', 'pincode', 'amount', 'yearsOfMinistry', 'aadharNumber',
    ];
    return numberOnlyFields.includes(fieldName);
  };

  const set = (name, value) =>
    setForm((p) => {
      let processedValue = value;
      if (!Array.isArray(value)) {
        if (isNumberOnlyField(name)) {
          processedValue = restrictToNumbersOnly(value);
        } else if (isLetterOnlyField(name)) {
          processedValue = restrictToLettersOnly(value);
        } else if (isNameField(name)) {
          processedValue = restrictSpecialChars(value);
        }
      }
      const next = { ...p, [name]: processedValue };
      if (name === 'totalMale' || name === 'totalFemale' || name === 'totalChildren') {
        return computeTotal(next);
      }
      if (name === 'ministerMale' || name === 'ministerFemale' || name === 'ministerChildren') {
        return computeMinistersTotal(next);
      }
      return next;
    });

  const validateForm = () => {
    const errors = {};
    let isValid = true;
    let firstErrorField = null;

    fields.forEach((field) => {
      if (field.type === 'section') return;
      if (field.required) {
        if (field.type === 'date') {
          if (!form[field.name]) {
            errors[field.name] = `${field.label} is required`;
            isValid = false;
            if (!firstErrorField) firstErrorField = field.name;
          }
        } else if (field.name === 'leadBy' || field.name === 'PrayerLeadby') {
          const list = normalizeLeadByList(form[field.name]);
          const hasValue = list.some(item => {
            if (typeof item === 'object') {
              return item.name && item.name.trim();
            }
            return item && typeof item === 'string' && item.trim();
          });
          if (!hasValue) {
            errors[field.name] = `${field.label} is required`;
            isValid = false;
            if (!firstErrorField) firstErrorField = field.name;
          }
        } else if (!form[field.name]?.trim()) {
          errors[field.name] = `${field.label} is required`;
          isValid = false;
          if (!firstErrorField) firstErrorField = field.name;
        }
      }
      if (field.type === 'number' && field.pattern === '^[0-9]{10}$' && form[field.name] && form[field.name].length < 10) {
        errors[field.name] = `${field.label} must be 10 digits`;
        isValid = false;
        if (!firstErrorField) firstErrorField = field.name;
      }
      if (field.type === 'number' && field.maxLength && form[field.name] && form[field.name].length < field.maxLength) {
        errors[field.name] = `${field.label} must be ${field.maxLength} digits`;
        isValid = false;
        if (!firstErrorField) firstErrorField = field.name;
      }
      if (field.name === 'aadharNumber' && form[field.name] && form[field.name].length !== 12) {
        errors[field.name] = `${field.label} must be exactly 12 digits`;
        isValid = false;
        if (!firstErrorField) firstErrorField = field.name;
      }
    });

    setFormErrors(errors);

    // Scroll to first error field if validation fails
    if (!isValid && firstErrorField) {
      setTimeout(() => {
        const errorElement = document.querySelector(`[name="${firstErrorField}"]`);
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          errorElement.focus();
        }
      }, 100);
    }

    return isValid;
  };

  // ── Summary columns ───────────────────────────────────────────────────────────

  let summaryFields = fields.filter((f) => f.type !== 'section').slice(0, 4);

  if (endpoint === 'cry-for-revival') {
    summaryFields = [
      ...summaryFields.slice(0, 3),
      { name: 'bibleMeditation', label: 'Bible Meditation', type: 'textarea' },
      { name: 'totalMale', label: 'Male', type: 'number' },
      { name: 'totalFemale', label: 'Female', type: 'number' },
      { name: 'totalChildren', label: 'Children', type: 'number' },
      { name: 'total', label: 'Total', type: 'number' },
    ];
  }

  if (endpoint === 'offerings') {
    summaryFields = fields.filter((f) => f.type !== 'section' && ['date', 'memberName', 'offeringType', 'amount', 'month'].includes(f.name));
  }

  // ── Field value accessor (handles hospital-visiting alias) ────────────────────

  const getFieldValue = (rec, fieldName) => {
    if (endpoint === 'hospital-visiting') {
      if (fieldName === 'name') return rec.patientName;
      if (fieldName === 'hospital') return rec.hospitalName;
    }
    return rec[fieldName];
  };

  const extractNamePrefix = (name) => {
    const match = /^((Mr|Mrs|Ms))\.?\s+(.+)$/i.exec(String(name || ''));
    return {
      prefix: match ? match[1] : '',
      name: match ? match[3] : String(name || ''),
    };
  };

  const getNamePrefixValue = (rec, sourceName) => {
    const prefixField = `${sourceName}Prefix`;

    const explicitPrefixes = [];
    if (Object.prototype.hasOwnProperty.call(rec, prefixField) && rec[prefixField]) {
      explicitPrefixes.push(String(rec[prefixField]).trim());
    }

    let suffixIndex = 1;
    while (Object.prototype.hasOwnProperty.call(rec, `${prefixField}_${suffixIndex}`)) {
      const suffixValue = rec[`${prefixField}_${suffixIndex}`];
      if (suffixValue) explicitPrefixes.push(String(suffixValue).trim());
      suffixIndex += 1;
    }

    if (explicitPrefixes.length > 0) {
      return explicitPrefixes.join(', ');
    }

    const rawValue = getFieldValue(rec, sourceName);
    if (sourceName === 'leadBy') {
      const prefixes = normalizeLeadByList(rawValue)
        .map((item) => extractNamePrefix(item).prefix)
        .filter(Boolean);
      if (prefixes.length > 0) {
        return prefixes.join(', ');
      }
    }

    return extractNamePrefix(rawValue).prefix;
  };

  const formatNameWithPrefix = (rec, fieldName) => {
    if (fieldName === 'leadBy') {
      return normalizeLeadByList(getFieldValue(rec, 'leadBy'))
        .map((value, idx) => {
          const { prefix, name } = extractNamePrefix(value);
          const explicitPrefix = String(rec[idx === 0 ? 'leadByPrefix' : `leadByPrefix_${idx}`] || '').trim();
          const finalPrefix = explicitPrefix || prefix;
          return finalPrefix ? `${finalPrefix} ${name}` : name;
        })
        .filter(Boolean)
        .join(', ');
    }
    if (fieldName === 'PrayerLeadby') {
      return normalizeLeadByList(getFieldValue(rec, 'PrayerLeadby'))
        .map((value, idx) => {
          const { prefix, name } = extractNamePrefix(value);
          const explicitPrefix = String(rec[idx === 0 ? 'PrayerLeadbyPrefix' : `PrayerLeadbyPrefix_${idx}`] || '').trim();
          const finalPrefix = explicitPrefix || prefix;
          return finalPrefix ? `${finalPrefix} ${name}` : name;
        })
        .filter(Boolean)
        .join(', ');
    }
    if (fieldName === 'whoConducuted' || fieldName === 'givenBy' || fieldName === 'prayerLead') {
      const rawValue = getFieldValue(rec, fieldName);
      const prefix = String(rec[`${fieldName}Prefix`] || '').trim();
      const name = String(rawValue || '').trim();
      return prefix ? `${prefix} ${name}` : name;
    }

    const rawValue = getFieldValue(rec, fieldName);
    const prefix = getNamePrefixValue(rec, fieldName);
    const name = String(rawValue || '').trim();
    if (!name) return '';
    return prefix ? `${prefix} ${name}` : name;
  };

  const insertPrefixColumns = (columns) => {
    return columns.filter((col) => col.type !== 'prefix');
  };

  const listColumns = Array.isArray(tableColumns) && tableColumns.length > 0 ? tableColumns : summaryFields;
  const filteredListColumns = endpoint === 'event-prep' 
    ? listColumns.filter(col => col.name !== 'action') 
    : listColumns.filter(col => !['totalMale', 'totalFemale', 'totalChildren', 'ministerMale', 'ministerFemale', 'ministerChildren'].includes(col.name));
  const tableColumnsWithPrefix = insertPrefixColumns(filteredListColumns);

  const totalPages = Math.max(1, Math.ceil(visibleRecords.length / rowsPerPage));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return visibleRecords.slice(start, start + rowsPerPage);
  }, [visibleRecords, currentPage, rowsPerPage]);

  const pageNumbers = useMemo(() => getPageNumbers(totalPages, currentPage), [totalPages, currentPage]);

  const renderCellValue = (rec, col) => {
    const raw = getFieldValue(rec, col.name);
    if (col.type === 'date') return formatTableDate(raw);
    if (col.type === 'time') return formatTableTime(raw);
    if (col.type === 'checkbox') {
      return raw ? <span className="badge badge-green">Yes</span> : <span className="badge badge-gray">No</span>;
    }

    // Vision Fasting Prayer: Display comma-separated names
if (
  endpoint === 'vision-fasting' &&
  ['song', 'worship', 'prayer'].includes(col.name.toLowerCase())
) {
  if (!raw) return '';

  // New format: plain comma-separated text
  if (typeof raw === 'string') {
    try {
      // Support old JSON records during transition
      const data = JSON.parse(raw);

      if (Array.isArray(data)) {
        return data
          .map((item) => {
            if (typeof item === 'string') return item.trim();

            if (item && typeof item === 'object') {
              return String(item.name ?? item.Name ?? '').trim();
            }

            return '';
          })
          .filter(Boolean)
          .join(', ');
      }
    } catch {
      // Plain text is already in the required format
      return raw.trim();
    }
  }

  return '';
}



    if (col.name === 'leadBy' || col.name === 'PrayerLeadby') {
      if (!raw) return '—';
      let data = raw;
      // If it's a string, try to parse it as JSON
      if (typeof raw === 'string') {
        try {
          const parsed = JSON.parse(raw);
          data = parsed;
        } catch {
          // If not JSON, use the old format
          const formatted = formatNameWithPrefix(rec, col.name);
          return formatted || '—';
        }
      }
      // If it's an array, extract names
      if (Array.isArray(data)) {
        const names = data.map(item => typeof item === 'object' ? item.name : item).filter(Boolean);
        return names.join(', ') || '—';
      }
      // Fallback to old format
      const formatted = formatNameWithPrefix(rec, col.name);
      return formatted || '—';
    }
    if (isNameField(col.name)) {
      const formatted = formatNameWithPrefix(rec, col.name);
      return formatted || '—';
    }
    if (col.name === 'assignee') {
      if (endpoint === 'event-prep') {
        const assignees = normalizeAssigneeList(raw);
        const actions = normalizeActionList(rec.action);
        return assignees.map((assignee, idx) => {
          const action = actions[idx] || '';
          return `${assignee}: ${action}`;
        }).join('; ') || '—';
      }
      return normalizeAssigneeList(raw).map((s) => String(s || '').trim()).filter(Boolean).join(', ') || '—';
    }
    if (col.type === 'prefix') {
      const sourceName = col.source || col.name.replace(/Prefix$/, '');
      return getNamePrefixValue(rec, sourceName) || '—';
    }
    if (col.name === 'serviceNumber' && raw) {
      const s = String(raw);
      if (/^\d/.test(s)) return s.replace(/\D/g, '') || s;
      return s.replace(/\s*Service/i, '').trim() || s;
    }
    return raw ?? '—';
  };

  // ── Helpers for multi-value display in view modal ────────────────────────────

  const isSongMulti = (field) => field.name === 'song' && (endpoint === 'funeral' || endpoint === 'special-meeting' || endpoint === 'sunday-mount' || endpoint === 'service' || endpoint === 'vision-fasting');
  const isWorshipMulti = (field) => field.name === 'worship' && (endpoint === 'funeral' || endpoint === 'special-meeting' || endpoint === 'sunday-mount' || endpoint === 'vision-fasting');
  const isLeadByMulti = (field) => (field.name === 'leadBy' || field.name === 'PrayerLeadby') && field.multi === true && field.memberOrNot === true;
  const isFastingRoleMulti = (field) => endpoint === 'vision-fasting' && ['song', 'worship', 'prayer'].includes(field.name) &&  field.multi === true &&   field.memberOrNot === true;
  // ── Reusable autocomplete dropdown ───────────────────────────────────────────

  const AutocompleteDropdown = ({ suggestions, onSelect }) => (
    <div
      style={{
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        zIndex: 30,
        background: 'white',
        border: '1px solid #e2e8f0',
        borderRadius: 8,
        marginTop: 6,
        maxHeight: 240,
        overflow: 'auto',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      }}
    >
      {suggestions.map((m) => (
        <div
          key={m.id}
          onMouseDown={(e) => { e.preventDefault(); onSelect(m); }}
          style={{
            padding: '12px 14px',
            cursor: 'pointer',
            borderBottom: '1px solid #f1f5f9',
            backgroundColor: 'white',
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'white'}
        >
          <div style={{ fontWeight: 600, color: '#1e293b' }}>{m.name}</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{m.memberId}</div>
        </div>
      ))}
    </div>
  );

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div>
      {loading && <LoadingOverlay message="Loading records…" />}
      {!hidePageHeader && (
        <div className={tableStyles.header}>
          <div>
            <h1 className={tableStyles.title}>{title}</h1>
            <p className={tableStyles.subtitle}>{visibleRecords.length} records</p>
          </div>
          <div className={tableStyles.headerActions}>
            <button type="button" className={tableStyles.btnAdd} onClick={openNew}>
              + Add New
            </button>
            <button
              type="button"
              className={tableStyles.btnExport}
              onClick={exportToExcel}
              disabled={loading || visibleRecords.length === 0}
              title="Export to Excel"
            >
              <img src='\images\export.png' alt="Export" />
              Export Excel
            </button>
          </div>
        </div>
      )}

      {embedded && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12, gap: 10 }}>
          <button type="button" className={tableStyles.btnAdd} onClick={openNew}>
            + Add New
          </button>
          <button
            type="button"
            className={tableStyles.btnExport}
            onClick={exportToExcel}
            disabled={loading || visibleRecords.length === 0}
          >
            <img src='\images\export.png' alt="Export" />
            Export Excel
          </button>
        </div>
      )}

      {showFilters && (
        <div className="card" style={{ marginBottom: 16, padding: 12 }}>
          {endpoint === 'offerings' && (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'var(--text-muted)' }}>Month</label>
                <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
                  <option value="">All</option>
                  {offeringsMonthOptions.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginLeft: 'auto', fontWeight: 600 }}>
                Total Amount: {offeringsMonthTotal.toFixed(2)}
              </div>
            </div>
          )}

          {endpoint === 'baptism' && (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'var(--text-muted)' }}>Filter</label>
                <select value={baptismRange} onChange={(e) => setBaptismRange(e.target.value)}>
                  <option value="">All</option>
                  <option value="month">Monthly</option>
                </select>
              </div>

              {baptismRange === 'month' && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <label style={{ fontSize: 13, color: 'var(--text-muted)' }}>Month</label>
                  <select value={baptismMonth} onChange={(e) => setBaptismMonth(e.target.value)}>
                    <option value="">Select</option>
                    {baptismMonthOptions.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ marginLeft: 'auto', fontWeight: 600 }}>
                Total: {visibleRecords.length}
              </div>
            </div>
          )}

          {endpoint !== 'offerings' && endpoint !== 'baptism' && (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              No filters available.
            </div>
          )}
        </div>
      )}

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* ── Add / Edit form modal ── */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 760 }}>
            <div className="modal-header">
              <h3>{editing ? `Edit ${title}` : `New ${title}`}</h3>
              <button className="modal-close" onClick={() => setShowForm(false)}>×</button>
            </div>

            <div className={`modal-body modal-body--form ${!editing ? 'add-new-modal' : ''}`}>
              <div className="form-grid form-grid-2">
                {fields.map((field, i) => {
                  if (field.type === 'section') {
                    if (field.label === 'Attendance') return null;
                    return <div key={i} className="form-section-title">{field.label}</div>;
                  }

                  if (isAttendanceField(field.name)) return null;

                  if (endpoint === 'offerings' && form.offeringType === 'Box Offering' && (field.name === 'isMember' || field.name === 'memberName')) return null;

                  if (field.conditional && field.conditional.field === 'offeringType' && field.conditional.value === 'Other') {
                    if (form.offeringType !== 'Other') return null;
                  }

                  return (
                    <div
                      key={field.name}
                      className="form-group"
                      style={field.fullWidth ? { gridColumn: '1/-1' } : {}}
                    >
                      {!isNameField(field.name) && !(endpoint === 'event-prep' && (field.name === 'assignee' || field.name === 'action')) && field.type !== 'date' && <label>{field.label}{field.required && ' *'}</label>}

{isFastingRoleMulti(field) ? (
  <div style={{ display: 'grid', gap: 12 }}>
    {(normalizeFastingRoleList(form[field.name]).length > 0
      ? normalizeFastingRoleList(form[field.name])
      : [{ name: '', isMember: true, memberId: null, prefix: '' }]
    ).map((v, idx) => (
      <div
        key={idx}
        style={{
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          padding: 12,
          backgroundColor: '#f8fafc',
          display: 'grid',
          gap: 10,
        }}
      >
        {/* Member / Not Member */}
{/* Member / Not Member */}
<div
style={{
  display: 'flex',
  alignItems: 'center',
  gap: 50,
  whiteSpace: 'nowrap',
  flexShrink: 0,
}}
>      
    <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <input
              type="radio"
              className="fasting-role-radio focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
              name={`${field.name}_member_${idx}`}
              checked={v.isMember === true}
              onChange={() => {
                const next = normalizeFastingRoleList(form[field.name]).slice();
                next[idx] = { ...v, isMember: true };
                set(field.name, next);
              }}
            />
            Member
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <input
              type="radio"
              className="fasting-role-radio focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
              name={`${field.name}_member_${idx}`}
              checked={v.isMember === false}
              onChange={() => {
                const next = normalizeFastingRoleList(form[field.name]).slice();
                next[idx] = {
                  ...v,
                  isMember: false,
                  memberId: null,
                };
                set(field.name, next);
                setShowFastingMemberSuggestions(false);
              }}
            />
            Not Member
          </label>
        </div>

        {/* Title and Name */}
        <div style={{ display: 'flex', gap: 8 }}>
          <select
            value={v.prefix || ''}
            onChange={(e) => {
              const next = normalizeFastingRoleList(form[field.name]).slice();
              next[idx] = { ...v, prefix: e.target.value };
              set(field.name, next);
            }}
            style={{
              width: 100,
              padding: 8,
              border: '1px solid #ccc',
              borderRadius: 4,
            }}
          >
            <option value="">Select</option>
            <option value="Mr">Mr</option>
            <option value="Mrs">Mrs</option>
            <option value="Ms">Ms</option>
          </select>

          <div style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              value={v.name || ''}
              placeholder={`Enter ${field.label.toLowerCase()} name`}
              onChange={(e) => {
                const next = normalizeFastingRoleList(form[field.name]).slice();

                next[idx] = {
                  ...v,
                  name: e.target.value,
                  memberId: null,
                };

                set(field.name, next);

                if (v.isMember && e.target.value.trim()) {
                  setActiveFastingTarget(`${field.name}_${idx}`);

                  fetchMemberSuggestions({
                    q: e.target.value,
                    setter: setFastingMemberSuggestions,
                    showSetter: setShowFastingMemberSuggestions,
                  });
                } else {
                  setShowFastingMemberSuggestions(false);
                }
              }}
              onFocus={() => {
                if (v.isMember && v.name) {
                  setActiveFastingTarget(`${field.name}_${idx}`);
                  fetchMemberSuggestions({
                    q: v.name,
                    setter: setFastingMemberSuggestions,
                    showSetter: setShowFastingMemberSuggestions,
                  });
                }
              }}
              style={{
                width: '100%',
                padding: 8,
                border: '1px solid #ccc',
                borderRadius: 4,
              }}
            />

            {showFastingMemberSuggestions &&
              activeFastingTarget === `${field.name}_${idx}` &&
              v.isMember &&
              fastingMemberSuggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 1000,
                    background: '#fff',
                    border: '1px solid #ddd',
                    borderRadius: 4,
                    maxHeight: 180,
                    overflowY: 'auto',
                    boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
                  }}
                >
                  {fastingMemberSuggestions.map((member) => (
                    
<div
    key={member.id}
  onClick={() => {
   const next = normalizeFastingRoleList(form[field.name]).slice();

  next[idx] = {
    ...v,
    name: member.name,
    isMember: true,
    memberId: member.id,
  };

  set(field.name, next);
  setShowFastingMemberSuggestions(false);
}}
  style={{
    padding: '12px 16px',
    cursor: 'pointer',
    borderBottom: '1px solid #e5e7eb',
  }}
>
  <div
    style={{
      fontWeight: 700,
      textTransform: 'capitalize',
    }}
  >
    {member.name}
  </div>
    
  <div
    style={{
      fontSize: 13,
      color: '#64748b',
      marginTop: 3,
    }}
  >
    {member.memberId}
  </div>
</div>
                  ))}
                </div>
              )}
          </div>
        </div>

        {/* Add and Remove */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              const next = normalizeFastingRoleList(form[field.name]).slice();
              next.push({
                name: '',
                isMember: true,
                memberId: null,
                prefix: '',
              });
              set(field.name, next);
            }}
          >
            +
          </button>

          {normalizeFastingRoleList(form[field.name]).length > 1 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                const next = normalizeFastingRoleList(form[field.name]).slice();
                next.splice(idx, 1);
                set(field.name, next);
                setShowFastingMemberSuggestions(false);
              }}
            >
              −
            </button>
          )}
        </div>
      </div>
    ))}
  </div>

  
) 
: isLeadByMulti(field) ? (
  <div style={{ display: 'grid', gap: 12 }}>
    {normalizeLeadByList(form[field.name]).map((v, idx) => (
      <div
        key={idx}
        style={{
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          padding: 12,
          backgroundColor: '#f8fafc',
        }}
      >
        {/* First row: Member / Not Member */}
        <div
          style={{
            display: 'flex',
            gap: 50,
            marginBottom: 12,
            fontSize: 13,
          }}
        >
          <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <input
              type="radio"
              className="fasting-role-radio focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
              name={`${field.name}_member_${idx}`}
              checked={v.isMember === true}
              onChange={() => {
                const next = normalizeLeadByList(form[field.name]).slice();
                next[idx] = { ...v, isMember: true };
                set(field.name, next);
              }}
            />
            Member
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <input
              type="radio"
              className="fasting-role-radio focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
              name={`${field.name}_member_${idx}`}
              checked={v.isMember === false}
              onChange={() => {
                const next = normalizeLeadByList(form[field.name]).slice();
                next[idx] = {
                  ...v,
                  isMember: false,
                  memberId: null,
                };
                set(field.name, next);
              }}
            />
            Not Member
          </label>
        </div>

        {/* Second row: Title and Name */}
        <div style={{ display: 'flex', gap: 8 }}>
          <select
            value={v.prefix || ''}
            onChange={(e) => {
              const next = normalizeLeadByList(form[field.name]).slice();
              next[idx] = { ...v, prefix: e.target.value };
              set(field.name, next);
            }}
            style={{
              width: 100,
              padding: 8,
              border: '1px solid #ccc',
              borderRadius: 4,
            }}
          >
            <option value="">Select</option>
            <option value="Mr">Mr</option>
            <option value="Mrs">Mrs</option>
            <option value="Ms">Ms</option>
          </select>

          <div style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              value={v.name || ''}
              placeholder={`Enter ${field.label.toLowerCase()} name`}
              onChange={(e) => {
                const next = normalizeLeadByList(form[field.name]).slice();

                next[idx] = {
                  ...v,
                  name: e.target.value,
                  memberId: null,
                };

                set(field.name, next);

                if (v.isMember && e.target.value.trim()) {
                  setActiveLeadByIndex(idx);
                  fetchMemberSuggestions({
                    q: e.target.value,
                    setter: setLeadByMemberSuggestions,
                    showSetter: setShowLeadByMemberSuggestions,
                  });
                } else {
                  setShowLeadByMemberSuggestions(false);
                }
              }}
              onFocus={() => {
                if (v.isMember && v.name) {
                  setActiveLeadByIndex(idx);
                  fetchMemberSuggestions({
                    q: v.name,
                    setter: setLeadByMemberSuggestions,
                    showSetter: setShowLeadByMemberSuggestions,
                  });
                }
              }}
              style={{
                width: '100%',
                padding: 8,
                border: '1px solid #ccc',
                borderRadius: 4,
              }}
            />

            {showLeadByMemberSuggestions &&
              activeLeadByIndex === idx &&
              v.isMember &&
              leadByMemberSuggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 1000,
                    background: '#fff',
                    border: '1px solid #ddd',
                    borderRadius: 4,
                    maxHeight: 180,
                    overflowY: 'auto',
                  }}
                >
                  {leadByMemberSuggestions.map((member) => (
                    <div
                      key={member.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        const next = normalizeLeadByList(form[field.name]).slice();

                        next[idx] = {
                          ...v,
                          name: member.name,
                          isMember: true,
                          memberId: member.id,
                        };

                        set(field.name, next);
                        setShowLeadByMemberSuggestions(false);
                        setActiveLeadByIndex(null);
                      }}
                      style={{
                        padding: '12px 16px',
                        cursor: 'pointer',
                        borderBottom: '1px solid #e5e7eb',
                      }}
                    >
                      {member.name}
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>

        {/* Third row: Add / Remove */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            justifyContent: 'flex-end',
            marginTop: 10,
          }}
        >
          <button
            type="button"
            onClick={() => {
              const next = normalizeLeadByList(form[field.name]).slice();
              next.push({
                name: '',
                isMember: false,
                memberId: null,
                prefix: '',
              });
              set(field.name, next);
            }}
          >
            +
          </button>

          {normalizeLeadByList(form[field.name]).length > 1 && (
            <button
              type="button"
              onClick={() => {
                const next = normalizeLeadByList(form[field.name]).slice();
                next.splice(idx, 1);
                set(field.name, next);
              }}
            >
              −
            </button>
          )}
        </div>
      </div>
    ))}
  </div>
)
 : (field.name === 'prayer' || field.name === 'points') && endpoint === 'watchman-prayer' ? (
                        <div style={{ display: 'grid', gap: 200 }}>
                          {(normalizeLeadByList(form[field.name]).length > 0 ? normalizeLeadByList(form[field.name]) : ['']).map((v, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <input
                                type="text"
                                value={v || ''}
                                onChange={(e) => { const next = normalizeLeadByList(form[field.name]).slice(); next[idx] = e.target.value; set(field.name, next); }}
                                placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                                style={{ flex: 1 }}
                              />
                              <button type="button" className="btn btn-outline btn-sm"
                                onClick={() => { const next = normalizeLeadByList(form[field.name]).slice(); next.push(''); set(field.name, next); }}
                                style={{ minWidth: '40px', padding: '6px 15px' }}>+</button>
                              {normalizeLeadByList(form[field.name]).length > 1 && (
                                <button type="button" className="btn btn-outline btn-sm"
                                  onClick={() => { const next = normalizeLeadByList(form[field.name]).slice(); next.splice(idx, 1); set(field.name, next.length ? next : ['']); }}
                                  style={{ minWidth: '40px', padding: '6px 15px' }}>−</button>
                              )}
                            </div>
                          ))}
                        </div>

                      /* assignee – multi-input (event-prep) */
                      ) : field.name === 'assignee' && endpoint === 'event-prep' ? (
                        <div style={{ display: 'grid', gap: 12 }}>
                          {normalizeAssigneeList(form.assignee).map((v, idx) => (
                            <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', backgroundColor: '#f8fafc' }}>
                              <div style={{ display: 'grid', gap: 8 }}>
                                <div>
                                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', marginBottom: '4px', display: 'block' }}>
                                    Assignee {idx + 1}
                                  </label>
                                  <input
                                    type="text"
                                    value={v || ''}
                                    onChange={(e) => {
                                      const next = normalizeAssigneeList(form.assignee).slice();
                                      next[idx] = restrictToLettersOnly(e.target.value);
                                      set('assignee', next);
                                    }}
                                    placeholder="Enter assignee name"
                                    style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}
                                  />
                                </div>
                                <div>
                                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', marginBottom: '4px', display: 'block' }}>
                                    Action / Task {idx + 1}
                                  </label>
                                  <textarea
                                    value={normalizeActionList(form.action)[idx] || ''}
                                    onChange={(e) => {
                                      const next = normalizeActionList(form.action).slice();
                                      next[idx] = e.target.value;
                                      set('action', next);
                                    }}
                                    placeholder="Enter action/task"
                                    rows={2}
                                    style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', resize: 'vertical' }}
                                  />
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: 8, marginTop: '8px', justifyContent: 'flex-end' }}>
                                <button type="button" className="btn btn-outline btn-sm"
                                  onClick={() => {
                                    const nextAssignee = normalizeAssigneeList(form.assignee).slice();
                                    const nextAction = normalizeActionList(form.action).slice();
                                    nextAssignee.push('');
                                    nextAction.push('');
                                    set('assignee', nextAssignee);
                                    set('action', nextAction);
                                  }}
                                  style={{ minWidth: '40px', padding: '6px 15px' }}>+</button>
                                {normalizeAssigneeList(form.assignee).length > 1 && (
                                  <button type="button" className="btn btn-outline btn-sm"
                                    onClick={() => {
                                      const nextAssignee = normalizeAssigneeList(form.assignee).slice();
                                      const nextAction = normalizeActionList(form.action).slice();
                                      nextAssignee.splice(idx, 1);
                                      nextAction.splice(idx, 1);
                                      set('assignee', nextAssignee.length ? nextAssignee : ['']);
                                      set('action', nextAction.length ? nextAction : ['']);
                                    }}
                                    style={{ minWidth: '40px', padding: '6px 15px' }}>−</button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                      /* song – multi-input */
                      ) : isSongMulti(field) ? (
                        <div style={{ display: 'grid', gap: 8 }}>
                          {normalizeSongList(form.song).map((v, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <input
                                type="text"
                                value={v || ''}
                                onChange={(e) => { const next = normalizeSongList(form.song).slice(); next[idx] = e.target.value; set('song', next); }}
                                placeholder={field.placeholder || 'Enter song name'}
                                style={{ flex: 1 }}
                              />
                              <button type="button" className="btn btn-outline btn-sm"
                                onClick={() => { const next = normalizeSongList(form.song).slice(); next.push(''); set('song', next); }}
                                title="Add another song" style={{ minWidth: '40px', padding: '6px 15px' }}>+</button>
                              {normalizeSongList(form.song).length > 1 && (
                                <button type="button" className="btn btn-outline btn-sm"
                                  onClick={() => { const next = normalizeSongList(form.song).slice(); next.splice(idx, 1); set('song', next.length ? next : ['']); }}
                                  title="Remove" style={{ minWidth: '40px', padding: '6px 15px' }}>−</button>
                              )}
                            </div>
                          ))}
                        </div>

                      /* worship – multi-input */
                      ) : isWorshipMulti(field) ? (
                        <div style={{ display: 'grid', gap: 8 }}>
                          {normalizeWorshipList(form.worship).map((v, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <input
                                type="text"
                                value={v || ''}
                                onChange={(e) => { const next = normalizeWorshipList(form.worship).slice(); next[idx] = toTitleCase(e.target.value); set('worship', next); }}
                                placeholder={field.placeholder || 'Enter worship leader name'}
                                style={{ flex: 1 }}
                              />
                              <button type="button" className="btn btn-outline btn-sm"
                                onClick={() => { const next = normalizeWorshipList(form.worship).slice(); next.push(''); set('worship', next); }}
                                title="Add another worship" style={{ minWidth: '40px', padding: '6px 15px' }}>+</button>
                              {normalizeWorshipList(form.worship).length > 1 && (
                                <button type="button" className="btn btn-outline btn-sm"
                                  onClick={() => { const next = normalizeWorshipList(form.worship).slice(); next.splice(idx, 1); set('worship', next.length ? next : ['']); }}
                                  title="Remove" style={{ minWidth: '40px', padding: '6px 15px' }}>−</button>
                              )}
                            </div>
                          ))}
                        </div>

                      /* songAndWorship – multi-input (service) */
                      ) : field.name === 'songAndWorship' && endpoint === 'service' ? (
                        <div style={{ display: 'grid', gap: 8 }}>
                          {normalizeSongAndWorshipList(form.songAndWorship).map((v, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <input
                                type="text"
                                value={v || ''}
                                onChange={(e) => { const next = normalizeSongAndWorshipList(form.songAndWorship).slice(); next[idx] = e.target.value; set('songAndWorship', next); }}
                                placeholder={field.placeholder || 'Enter song & worship'}
                                style={{ flex: 1 }}
                              />
                              <button type="button" className="btn btn-outline btn-sm"
                                onClick={() => { const next = normalizeSongAndWorshipList(form.songAndWorship).slice(); next.push(''); set('songAndWorship', next); }}
                                title="Add another song & worship" style={{ minWidth: '40px', padding: '6px 15px' }}>+</button>
                              {normalizeSongAndWorshipList(form.songAndWorship).length > 1 && (
                                <button type="button" className="btn btn-outline btn-sm"
                                  onClick={() => { const next = normalizeSongAndWorshipList(form.songAndWorship).slice(); next.splice(idx, 1); set('songAndWorship', next.length ? next : ['']); }}
                                  title="Remove" style={{ minWidth: '40px', padding: '6px 15px' }}>-</button>
                              )}
                            </div>
                          ))}
                        </div>

                      ) : field.type === 'textarea' && field.name === 'action' && endpoint === 'event-prep' ? (
                        null // Action field is rendered paired with assignee for event-prep
                      ) : field.type === 'textarea' && field.name === 'action' ? (
                        <div style={{ display: 'grid', gap: 8 }}>
                          {normalizeActionList(form.action).map((v, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <textarea
                                value={v || ''}
                                onChange={(e) => {
                                  const next = normalizeActionList(form.action).slice();
                                  next[idx] = e.target.value;
                                  set('action', next);
                                  if (formErrors[field.name]) setFormErrors({ ...formErrors, [field.name]: '' });
                                }}
                                placeholder={field.placeholder || 'Enter action/task'}
                                rows={3}
                                style={{ flex: 1 }}
                              />
                              <button type="button" className="btn btn-outline btn-sm"
                                onClick={() => {
                                  const nextAction = normalizeActionList(form.action).slice();
                                  const nextAssignee = normalizeAssigneeList(form.assignee).slice();
                                  nextAction.push('');
                                  nextAssignee.push('');
                                  set('action', nextAction);
                                  set('assignee', nextAssignee);
                                }}
                                style={{ minWidth: '40px', padding: '6px 15px' }}>+</button>
                              {normalizeActionList(form.action).length > 1 && (
                                <button type="button" className="btn btn-outline btn-sm"
                                  onClick={() => {
                                    const nextAction = normalizeActionList(form.action).slice();
                                    const nextAssignee = normalizeAssigneeList(form.assignee).slice();
                                    nextAction.splice(idx, 1);
                                    nextAssignee.splice(idx, 1);
                                    set('action', nextAction.length ? nextAction : ['']);
                                    set('assignee', nextAssignee.length ? nextAssignee : ['']);
                                  }}
                                  style={{ minWidth: '40px', padding: '6px 15px' }}>−</button>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : field.type === 'textarea' ? (
                        <>
                          <textarea
                            name={field.name}
                            value={form[field.name] || ''}
                            onChange={(e) => { set(field.name, e.target.value); if (formErrors[field.name]) setFormErrors({ ...formErrors, [field.name]: '' }); }}
                            placeholder={field.placeholder || 'Enter text'}
                            rows={3}
                          />
                          {formErrors[field.name] && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{formErrors[field.name]}</p>}
                        </>

                      /* Offerings member autocomplete */
                      ) : endpoint === 'offerings' && field.name === 'memberName' ? (
                        <div style={{ position: 'relative' }}>
                          <NameInputWithPrefix
                            label={field.label || 'Member Name'}
                            nameValue={form.memberName || ''}
                            prefixValue={form.memberPrefix || ''}
                            placeholderText={field.placeholder || 'Type member or non-member name...'}
                            error={formErrors.memberName}
                            onPrefixChange={(value) => set('memberPrefix', value)}
                            onNameChange={(value) => {
                              set('memberName', value);
                              if (form.memberId) set('memberId', '');
                              setShowMemberSuggestions(true);
                            }}
                          />
                          {showMemberSuggestions && memberSuggestions.length > 0 && (
                            <AutocompleteDropdown
                              suggestions={memberSuggestions}
                              onSelect={(m) => { set('memberName', m.name || ''); set('memberId', m.id); set('isMember', true); setShowMemberSuggestions(false); }}
                            />
                          )}
                        </div>

                      /* Marriage groom autocomplete */
                      ) : endpoint === 'marriage' && field.name === 'groomName' ? (
                        <div style={{ position: 'relative' }}>
                          <label>{field.label}{field.required && ' *'}</label>
                          <input
                            name={field.name}
                            type="text"
                            value={form.groomName || ''}
                            onChange={(e) => { set('groomName', e.target.value); setShowGroomMemberSuggestions(true); }}
                            onFocus={() => {
                              fetchMemberSuggestions({
                                q: String(form.groomName || '').trim(),
                                setter: setGroomMemberSuggestions,
                                showSetter: setShowGroomMemberSuggestions,
                              });
                            }}
                            onBlur={() => setTimeout(() => setShowGroomMemberSuggestions(false), 150)}
                            placeholder={field.placeholder || 'Type groom name...'}
                          />
                          {showGroomMemberSuggestions && groomMemberSuggestions.length > 0 && (
                            <AutocompleteDropdown
                              suggestions={groomMemberSuggestions}
                              onSelect={(m) => { handleMemberSelect(m, 'groom'); setShowGroomMemberSuggestions(false); }}
                            />
                          )}
                        </div>

                      /* Marriage bride autocomplete */
                      ) : endpoint === 'marriage' && field.name === 'brideName' ? (
                        <div style={{ position: 'relative' }}>
                          <label>{field.label}{field.required && ' *'}</label>
                          <input
                            name={field.name}
                            type="text"
                            value={form.brideName || ''}
                            onChange={(e) => { set('brideName', e.target.value); setShowBrideMemberSuggestions(true); }}
                            onFocus={() => {
                              fetchMemberSuggestions({
                                q: String(form.brideName || '').trim(),
                                setter: setBrideMemberSuggestions,
                                showSetter: setShowBrideMemberSuggestions,
                              });
                            }}
                            onBlur={() => setTimeout(() => setShowBrideMemberSuggestions(false), 150)}
                            placeholder={field.placeholder || 'Type bride name...'}
                          />
                          {showBrideMemberSuggestions && brideMemberSuggestions.length > 0 && (
                            <AutocompleteDropdown
                              suggestions={brideMemberSuggestions}
                              onSelect={(m) => { handleMemberSelect(m, 'bride'); setShowBrideMemberSuggestions(false); }}
                            />
                          )}
                        </div>

                      ) : field.type === 'select' ? (
                        <>
                          <select name={field.name} value={form[field.name] || ''} onChange={(e) => {
                            const value = e.target.value;
                            set(field.name, value);
                            if (formErrors[field.name]) setFormErrors({ ...formErrors, [field.name]: '' });
                            if (endpoint === 'offerings' && field.name === 'offeringType' && value === 'Box Offering') {
                              set('isMember', false);
                              set('memberName', '');
                              set('memberId', '');
                              set('memberPrefix', '');
                              setShowMemberSuggestions(false);
                            }
                          }}>
                            <option value="">— Select —</option>
                            {field.options.map((opt) => (
                              <option key={opt.value ?? opt} value={opt.value ?? opt}>{opt.label ?? opt}</option>
                            ))}
                          </select>
                          {formErrors[field.name] && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{formErrors[field.name]}</p>}
                        </>

                      ) : field.type === 'checkbox' ? (
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer', marginTop: 4 }}>
                          <input
                            type="checkbox"
                            checked={!!form[field.name]}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              set(field.name, checked);
                              if (endpoint === 'offerings' && field.name === 'isMember' && !checked) {
                                if (form.memberId) set('memberId', '');
                                setShowMemberSuggestions(false);
                              }
                            }}
                            style={{ width: 16, height: 16 }}
                          />
                          {field.checkLabel || field.label}
                        </label>

                      ) : field.type === 'number' ? (
                        <>
                          <input
                            name={field.name}
                            type="number"
                            value={form[field.name] !== undefined && form[field.name] !== null ? form[field.name] : '0'}
                            onChange={(e) => {
                              const value = e.target.value;
                              // Enforce maxLength if specified
                              if (field.maxLength && value.length > field.maxLength) {
                                e.target.value = value.slice(0, field.maxLength);
                              }
                              set(field.name, e.target.value);
                              if (formErrors[field.name]) setFormErrors({ ...formErrors, [field.name]: '' });
                            }}
                            onKeyDown={(e) => { if (['+', '-', '*', '/', 'e', 'E'].includes(e.key)) e.preventDefault(); }}
                            min={field.min !== undefined ? field.min : 0}
                            max={field.max}
                            step={field.step}
                            maxLength={field.maxLength}
                            placeholder={field.placeholder || 'Enter number'}
                          />
                          {formErrors[field.name] && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{formErrors[field.name]}</p>}
                        </>

                      ) : field.type === 'time' ? (
                        <input
                          name={field.name}
                          type="time"
                          value={form[field.name] || ''}
                          onChange={(e) => set(field.name, e.target.value)}
                          placeholder={field.placeholder || 'Select time'}
                        />

                    ) : field.type === 'date' ? (
                        <>
                          <DatePicker
                            name={field.name}
                            label={field.label}
                            value={form[field.name] || ''}
                            onChange={(value) => { set(field.name, value); if (formErrors[field.name]) setFormErrors({ ...formErrors, [field.name]: '' }); }}
                            required={field.required}
                          />
                          {formErrors[field.name] && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{formErrors[field.name]}</p>}
                        </>

                      ) : field.type === 'file' ? (
  <div>
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      {form[field.name] && ALLOWED_IMAGE_TYPES.some(t => true) && (
        <img
          src={form[field.name]}
          alt={field.label}
          style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4, border: '1px solid #e5e7eb' }}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
      )}
      <input
        type="file"
        accept={endpoint === 'marriage' ? 'image/png,image/jpeg,image/jpg' : (field.accept || '*/*')}
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            setFileErrors({ ...fileErrors, [field.name]: '' });
            handleFileUpload(field.name, file);
          }
          e.target.value = '';   // allow re-selecting the same filename
        }}
        disabled={!!uploadingFields[field.name]}
        style={{ flex: 1 }}
      />
      {uploadingFields[field.name] && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Uploading...</span>}
      {form[field.name] && (
        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleViewFile(form[field.name])} title="View uploaded file">
          <img src='\images\view.png' alt="View" />
          View
        </button>
      )}
    </div>
    {(endpoint === 'marriage' || endpoint === 'funeral' || endpoint === 'baptism') && <p style={{ color: '#6b7280', fontSize: '11px', marginTop: '4px', margin: '4px 0 0 0' }}>Only image files (PNG, JPEG, JPG) allowed. Maximum size: 5MB</p>}
    {fileErrors[field.name] && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{fileErrors[field.name]}</p>}
  </div>

                      ) : (
                  isNameField(field.name) ? (
                        <NameInputWithPrefix
                          label={field.label}
                          required={field.required}
                          nameValue={form[field.name] || ''}
                          prefixValue={form[`${field.name}Prefix`] || ''}
                          onNameChange={(val) => { set(field.name, val); if (formErrors[field.name]) setFormErrors({ ...formErrors, [field.name]: '' }); }}
                          onPrefixChange={(val) => set(`${field.name}Prefix`, val)}
                          error={formErrors[field.name]}
                            disabled={false}
                          restrictFn={isLetterOnlyField(field.name) ? restrictToLettersOnly : undefined}
                          placeholderText={field.placeholder || 'Enter name'}
                          titleOptions={
                            field.name === 'babyName'
                              ? [
                                  { value: '', label: '-Select-' },
                                  { value: 'Mr', label: 'Mr' },
                                  { value: 'Ms', label: 'Ms' },
                                ]
                              : undefined
                          }
                        />
                      ) : field.name === 'whoConducuted' || field.name === 'givenBy' || field.name === 'prayerLead' ? (
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <select
                            value={form[`${field.name}Prefix`] || ''}
                            onChange={(e) => set(`${field.name}Prefix`, e.target.value)}
                            style={{
                              flex: '0 0 90px',
                              padding: '8px',
                              border: '1px solid #ccc',
                              borderRadius: '4px',
                              fontFamily: 'inherit',
                            }}
                          >
                            <option value="">— Select —</option>
                            <option value="Mr">Mr</option>
                            <option value="Mrs">Mrs</option>
                            <option value="Ms">Ms</option>
                          </select>
                          <input
                            type="text"
                            value={form[field.name] || ''}
                            onChange={(e) => { 
                              const val = isLetterOnlyField(field.name) ? restrictToLettersOnly(e.target.value) : e.target.value;
                              set(field.name, val); 
                              if (formErrors[field.name]) setFormErrors({ ...formErrors, [field.name]: '' }); 
                            }}
                            placeholder={field.placeholder || 'Enter name'}
                            style={{ flex: 1 }}
                          />
                        </div>
                      ) : (
                          <>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <input
                                type={field.type || 'text'}
                                value={form[field.name] || ''}
                                onChange={(e) => { set(field.name, e.target.value); if (formErrors[field.name]) setFormErrors({ ...formErrors, [field.name]: '' }); }}
                                placeholder={field.placeholder || 'Enter text'}
                                pattern={field.pattern || undefined}
                                maxLength={field.pattern === '^[0-9]{10}$' ? 10 : field.name === 'aadharNumber' ? 12 : field.maxLength || undefined}
                                style={{ flex: 1 }}
                              />
                              {field.name === 'biblePortion' && (
                                <button type="button" className="btn btn-outline btn-sm" onClick={() => openBibleFetcher(field.name)} title="Fetch Bible Verse" style={{ minWidth: '40px', padding: '6px 15px' }}>
                                  📖
                                </button>
                              )}
                            </div>
                            {formErrors[field.name] && <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', margin: '4px 0 0 0' }}>{formErrors[field.name]}</p>}
                          </>
                        )
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Attendance Section */}
              {hasAttendanceFields() && (
                <div className="attendance-section">
                  <div className="attendance-grid">
                    {getAttendanceFields().map((field) => (
                      <div key={field.name} className="attendance-field">
                        <label>{field.label}</label>
                        <input
                          type="number"
                          value={form[field.name] || ''}
                          onChange={(e) => set(field.name, e.target.value)}
                          className={field.name === 'total' ? 'attendance-total' : 'attendance-count'}
                          min="0"
                          max={field.max}
                          placeholder="Enter count"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Update' : 'Submit Details'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Records table ── */}
      <div className={tableStyles.card}>
        {activeFilters && Object.keys(activeFilters).length > 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '12px 20px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0',
            gap: 12, flexWrap: 'wrap', fontFamily: "'Inter', sans-serif",
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Filters:</span>
              {Object.entries(activeFilters).map(([k, v]) => {
                if (k === 'startDate') return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>Start:</strong> {v}
                  </span>
                );
                if (k === 'endDate') return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>End:</strong> {v}
                  </span>
                );
                if (k === 'minAmount' || k === 'maxAmount') return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>{k === 'minAmount' ? 'Min Amt' : 'Max Amt'}:</strong> {v}
                  </span>
                );
                const fieldDef = fields.find(f => f.name === k);
                const label = fieldDef?.label || k;
                return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>{label}:</strong> {v === 'true' ? 'Yes' : v === 'false' ? 'No' : String(v)}
                  </span>
                );
              })}
            </div>
            <button
              onClick={handleClearFilters}
              style={{ background: 'none', border: 'none', color: '#EF4444', fontWeight: 600, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: '4px', transition: 'background 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#FEE2E2'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
            >
              Clear All
            </button>
          </div>
        )}
        <div className={tableStyles.tableWrap}>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                {tableColumnsWithPrefix.map((f) => <th key={f.name}>{f.label}</th>)}
                <th>View</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={tableColumnsWithPrefix.length + 2} className={tableStyles.empty}>
                    No records yet. Add the first one.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec) => (
                  <tr key={rec.id}>
                    {tableColumnsWithPrefix.map((f) => <td key={f.name}>{renderCellValue(rec, f)}</td>)}
                    <td>
                      <button type="button" className={tableStyles.btnView} onClick={() => handleViewRecord(rec)} title="View">
                        <img src='\images\view.png' alt="View" />
                      </button>
                    </td>
                    <td className={tableStyles.colActions}>
                      <span className={tableStyles.actionGroup}>
                        <button type="button" className={tableStyles.btnIconEdit} onClick={() => openEdit(rec)} title="Edit">
                          <img src='\images\edit.png' alt="Edit" />
                        </button>
                        <button type="button" className={tableStyles.btnIconDelete} onClick={() => handleDelete(rec.id)} title="Delete">
                          <img src='\images\delete.png' alt="Delete" />
                        </button>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && visibleRecords.length > 0 && (
          <div className={tableStyles.footer}>
            <div className={tableStyles.rowsSelect}>
              <span>Show</span>
              <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}>
                {[1, 5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <span>Row</span>
            </div>
            <div className={tableStyles.pagination}>
              <button type="button" className={tableStyles.pageBtn} disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}>‹</button>
              {pageNumbers.map((p, i) =>
                p === '...' ? (
                  <span key={`dots-${i}`} className={tableStyles.pageDots}>…</span>
                ) : (
                  <button key={p} type="button" className={`${tableStyles.pageBtn} ${currentPage === p ? tableStyles.active : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
                )
              )}
              <button type="button" className={tableStyles.pageBtn} disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)}>›</button>
            </div>
          </div>
        )}
      </div>

      {/* ── View record modal ── */}
      {showViewModal && selectedRecord && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className={`modal-header ${tableStyles.viewModalHeader}`} style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px' }}>
              <h3 style={{ margin: 0 }}>{title}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button type="button" className={adminStyles.btnPdfIcon} onClick={() => downloadRecordPdf(selectedRecord)} title="generate pdf report" aria-label="generate pdf report" style={{ color: '#fff' }}>
                  <i className="bi bi-filetype-pdf" aria-hidden />
                </button>
                <button type="button" className="modal-close" onClick={() => setShowViewModal(false)} aria-label="Close" style={{ fontSize: '22px', color: '#fff', lineHeight: 1, cursor: 'pointer', padding: '2px 6px', background: 'none', border: 'none' }}>×</button>
              </div>
            </div>
            <div style={{ marginBottom: '16px', fontWeight: '600', fontSize: '14px', color: '#111827', textAlign: 'center', marginTop: '16px' }}>Details</div>
            <div className="modal-body modal-body--view">
              <div style={{ display: 'flex', gap: '20px' }}>
                {hasField('photo') && getFieldValue(selectedRecord, 'photo') && (
                  <div style={{ flexShrink: 0 }}>
                    <img
                      src={getFieldValue(selectedRecord, 'photo')}
                      alt="Profile"
                      style={{ width: '120px', height: '120px', borderRadius: '8px', objectFit: 'cover', border: '2px solid #e5e7eb' }}
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  </div>
                )}
                <div style={{ flex: 1, display: 'grid', gap: '8px' }}>
                  {endpoint === 'event-prep' ? (
                    <>
                      {fields.filter((f) => f.type !== 'section' && f.name !== 'photo' && f.name !== 'assignee' && f.name !== 'action').map((field) => (
                        <div key={field.name} style={{ display: 'flex', alignItems: 'center' }}>
                          <label style={{ fontWeight: '500', color: '#6b7280', fontSize: '13px', width: '160px', flexShrink: 0 }}>
                            {field.label}:
                          </label>
                          <p style={{ margin: 0, marginLeft: '10px', color: '#000000', fontSize: '13px', fontWeight: '400', textAlign: 'left' }}>
                            {field.type === 'date'
                              ? getFieldValue(selectedRecord, field.name)
                                ? new Date(getFieldValue(selectedRecord, field.name)).toLocaleDateString('en-IN')
                                : '—'
                              : field.type === 'time'
                                ? formatTableTime(getFieldValue(selectedRecord, field.name)) || '—'
                                : field.type === 'checkbox'
                                  ? getFieldValue(selectedRecord, field.name) ? 'Yes' : 'No'
                                  : field.type === 'select'
                                    ? formatViewValue(getFieldValue(selectedRecord, field.name))
                                    : formatViewValue(getFieldValue(selectedRecord, field.name))}
                          </p>
                        </div>
                      ))}
                      <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e5e7eb' }}>
                        <label style={{ fontWeight: '600', color: '#374151', fontSize: '14px', display: 'block', marginBottom: '8px' }}>
                          Assignees & Actions:
                        </label>
                        {(() => {
                          const assignees = normalizeAssigneeList(getFieldValue(selectedRecord, 'assignee'));
                          const actions = normalizeActionList(getFieldValue(selectedRecord, 'action'));
                          return assignees.map((assignee, idx) => (
                            <div key={idx} style={{ backgroundColor: '#f9fafb', padding: '8px 12px', borderRadius: '6px', marginBottom: '8px', border: '1px solid #e5e7eb' }}>
                              <div style={{ display: 'flex', gap: '16px' }}>
                                <div style={{ flex: 1 }}>
                                  <label style={{ fontWeight: '500', color: '#6b7280', fontSize: '12px', display: 'block', marginBottom: '4px' }}>
                                    Assignee {idx + 1}:
                                  </label>
                                  <p style={{ margin: 0, color: '#000000', fontSize: '13px', fontWeight: '400' }}>
                                    {formatViewValue(assignee) || '—'}
                                  </p>
                                </div>
                                <div style={{ flex: 1 }}>
                                  <label style={{ fontWeight: '500', color: '#6b7280', fontSize: '12px', display: 'block', marginBottom: '4px' }}>
                                    Action {idx + 1}:
                                  </label>
                                  <p style={{ margin: 0, color: '#000000', fontSize: '13px', fontWeight: '400', whiteSpace: 'pre-wrap' }}>
                                    {formatViewValue(actions[idx]) || '—'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    </>
                  ) : (
                    fields.filter((f) => f.type !== 'section' && f.name !== 'photo').map((field) => (
                      <div key={field.name} style={{ display: 'flex', alignItems: 'center' }}>
                        <label style={{ fontWeight: '500', color: '#6b7280', fontSize: '13px', width: '160px', flexShrink: 0 }}>
                          {field.label}:
                        </label>
                        <p style={{ margin: 0, marginLeft: '10px', color: '#000000', fontSize: '13px', fontWeight: '400', textAlign: 'left' }}>
                          {isLeadByMulti(field)
                            ? (() => {
                                const leadByList = normalizeLeadByList(getFieldValue(selectedRecord, field.name));
                                return leadByList.map((item, idx) => (
                                  <div key={idx} style={{ marginBottom: idx < leadByList.length - 1 ? '4px' : '0' }}>
                                    {typeof item === 'object' 
                                      ? `${item.name || ''}${item.isMember ? ' (Member)' : ''}` 
                                      : item || ''}
                                  </div>
                                ));
                              })()
                            : field.type === 'date'
                              ? getFieldValue(selectedRecord, field.name)
                              ? new Date(getFieldValue(selectedRecord, field.name)).toLocaleDateString('en-IN')
                              : '—'
                            : field.type === 'time'
                              ? formatTableTime(getFieldValue(selectedRecord, field.name)) || '—'
                              : field.type === 'checkbox'
                                ? getFieldValue(selectedRecord, field.name) ? 'Yes' : 'No'
                                : field.type === 'file'
                                  ? getFieldValue(selectedRecord, field.name)
                                    ? endpoint === 'marriage'
                                      ? (
                                        <img
                                          src={getFieldValue(selectedRecord, field.name)}
                                          alt={field.label}
                                          style={{ maxWidth: '100px', maxHeight: '100px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #e5e7eb', cursor: 'pointer' }}
                                          onClick={() => handleViewFile(getFieldValue(selectedRecord, field.name))}
                                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                        />
                                      )
                                      : (
                                        <button className="btn btn-outline btn-sm" onClick={() => handleViewFile(getFieldValue(selectedRecord, field.name))} style={{ marginTop: 0, padding: '2px 8px', fontSize: '12px' }}>
                                          <img src='\images\view.png' alt="View" />
                                          View Photo
                                        </button>
                                      )
                                    : '—'
                                  : field.type === 'select'
                                    ? formatViewValue(getFieldValue(selectedRecord, field.name))
                                    : field.name === 'leadBy'
                                      ? formatViewValue(formatNameWithPrefix(selectedRecord, 'leadBy'))
                                      : isNameField(field.name)
                                        ? formatViewValue(formatNameWithPrefix(selectedRecord, field.name))
                                        : field.name === 'assignee'
                                          ? formatViewValue(normalizeAssigneeList(getFieldValue(selectedRecord, field.name))
                                              .map((s) => String(s || '').trim()).filter(Boolean).join(', '))
                                          : isSongMulti(field)
                                            ? formatViewValue(normalizeSongList(getFieldValue(selectedRecord, field.name))
                                                .map((s) => String(s || '').trim()).filter(Boolean).join(', '))
                                            : isWorshipMulti(field)
                                              ? formatViewValue(normalizeWorshipList(getFieldValue(selectedRecord, field.name))
                                                  .map((s) => String(s || '').trim()).filter(Boolean).join(', '))
                                              : formatViewValue(getFieldValue(selectedRecord, field.name))}
                        </p>
                    </div>
                  )))}
                </div>
              </div>
            </div>
            <div className="modal-footer" style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => { setShowViewModal(false); openEdit(selectedRecord); }} style={{ backgroundColor: 'transparent', borderColor: '#2D3E50', color: '#2D3E50' }}>
                Edit
              </button>
              <button className="btn btn-danger" onClick={() => { setShowViewModal(false); handleDelete(selectedRecord.id); }} style={{ backgroundColor: '#2D3E50', borderColor: '#2D3E50' }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bible API Fetcher Modal ── */}
      {showBibleFetcher && (
        <BibleApiFetcher
          onVerseSelect={handleVerseSelect}
          onClose={() => { setShowBibleFetcher(false); setBibleFieldTarget(''); }}
        />
      )}

      {/* ── Dynamic Custom Filter Modal ── */}
      {showFilterModal && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0, 0, 0, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
          <div className="modal" style={{ maxWidth: 640, width: '100%', background: 'white', borderRadius: 12, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ background: '#2D3E50', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'white', fontFamily: "'Inter', sans-serif" }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title} Filter</h3>
              <button type="button" onClick={() => setShowFilterModal(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: 24, cursor: 'pointer', padding: 0, lineHeight: 1 }}>×</button>
            </div>

            <div style={{ padding: '24px 24px 16px 24px', maxHeight: 'calc(100vh - 200px)', overflowY: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 20px', fontFamily: "'Inter', sans-serif" }}>
              {fields.some(f => f.type === 'date') && (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Start Date</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <i className="bi bi-calendar3" style={{ position: 'absolute', left: 14, color: '#64748B', fontSize: 15 }} />
                      <input type="date" value={tempFilters.startDate || ''} onChange={(e) => setTempFilters(prev => ({ ...prev, startDate: e.target.value }))} style={{ padding: '10px 12px 10px 40px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 14, color: '#1E293B', width: '100%', outline: 'none' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>End Date</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <i className="bi bi-calendar3" style={{ position: 'absolute', left: 14, color: '#64748B', fontSize: 15 }} />
                      <input type="date" value={tempFilters.endDate || ''} onChange={(e) => setTempFilters(prev => ({ ...prev, endDate: e.target.value }))} style={{ padding: '10px 12px 10px 40px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 14, color: '#1E293B', width: '100%', outline: 'none' }} />
                    </div>
                  </div>
                </>
              )}

              {endpoint === 'offerings' && (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Min Amount</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <i className="bi bi-hash" style={{ position: 'absolute', left: 14, color: '#64748B', fontSize: 15 }} />
                      <input
                        type="number"
                        placeholder="0"
                        value={tempFilters.minAmount || ''}
                        onChange={(e) => setTempFilters(prev => ({ ...prev, minAmount: e.target.value }))}
                        style={{ padding: '10px 12px 10px 40px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 14, color: '#1E293B', width: '100%', outline: 'none' }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Max Amount</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <i className="bi bi-hash" style={{ position: 'absolute', left: 14, color: '#64748B', fontSize: 15 }} />
                      <input
                        type="number"
                        placeholder="9999999"
                        value={tempFilters.maxAmount || ''}
                        onChange={(e) => setTempFilters(prev => ({ ...prev, maxAmount: e.target.value }))}
                        style={{ padding: '10px 12px 10px 40px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 14, color: '#1E293B', width: '100%', outline: 'none' }}
                      />
                    </div>
                  </div>
                </>
              )}

              {fields
                .filter(f => f.type !== 'section' && f.type !== 'file' && f.type !== 'date' && f.name !== 'photo' && f.name !== 'signature' && !(endpoint === 'offerings' && f.name === 'amount'))
                .map((field) => {
                  const isNumber = field.type === 'number';
                  const isSelect = field.type === 'select';
                  const isCheckbox = field.type === 'checkbox';
                  const isUserIcon = field.name.toLowerCase().includes('total') || field.name.toLowerCase().includes('male') || field.name.toLowerCase().includes('female') || field.name.toLowerCase().includes('children') || field.name.toLowerCase().includes('member') || field.name.toLowerCase().includes('minister') || field.name.toLowerCase().includes('went') || field.name.toLowerCase().includes('name') || field.name.toLowerCase().includes('by');

                  return (
                    <div key={field.name} style={{ display: 'flex', flexDirection: 'column', gap: 6, gridColumn: field.fullWidth ? 'span 2' : 'span 1' }}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{field.label}</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
                        {isUserIcon && !isSelect && !isCheckbox && <i className="bi bi-person" style={{ position: 'absolute', left: 14, color: '#64748B', fontSize: 15 }} />}
                        {!isUserIcon && !isSelect && !isCheckbox && isNumber && <i className="bi bi-hash" style={{ position: 'absolute', left: 14, color: '#64748B', fontSize: 15 }} />}
                        {!isUserIcon && !isSelect && !isCheckbox && !isNumber && <img src='\images\edit.png' alt="Edit" style={{ position: 'absolute', left: 14, width: 15, height: 15 }} />}

                        {isSelect ? (
                          <select value={tempFilters[field.name] || ''} onChange={(e) => setTempFilters(prev => ({ ...prev, [field.name]: e.target.value }))} style={{ padding: '10px 16px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 14, color: '#1E293B', width: '100%', outline: 'none', height: 40 }}>
                            <option value="">All</option>
                            {(field.options || []).map((opt) => <option key={opt.value ?? opt} value={opt.value ?? opt}>{opt.label ?? opt}</option>)}
                          </select>
                        ) : isCheckbox ? (
                          <select value={tempFilters[field.name] || ''} onChange={(e) => setTempFilters(prev => ({ ...prev, [field.name]: e.target.value }))} style={{ padding: '10px 16px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 14, color: '#1E293B', width: '100%', outline: 'none', height: 40 }}>
                            <option value="">All</option>
                            <option value="true">Yes</option>
                            <option value="false">No</option>
                          </select>
                        ) : (
                          <input
                            type={isNumber ? 'number' : 'text'}
                            placeholder={isNumber ? '0' : `Filter by ${field.label}...`}
                            value={tempFilters[field.name] || ''}
                            onChange={(e) => setTempFilters(prev => ({ ...prev, [field.name]: e.target.value }))}
                            style={{ padding: '10px 12px 10px 40px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 14, color: '#1E293B', width: '100%', outline: 'none' }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>

            <div style={{ padding: '16px 24px 24px 24px', display: 'flex', justifyContent: 'flex-end', gap: 12, background: 'white', borderBottomLeftRadius: 12, borderBottomRightRadius: 12, fontFamily: "'Inter', sans-serif" }}>
              <button type="button" onClick={handleClearFilters} style={{ background: 'white', border: '1.5px solid #2D3E50', color: '#2D3E50', fontWeight: 600, fontSize: 14, padding: '10px 20px', borderRadius: 8, cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.background = '#F1F5F9'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'white'; }}>Reset</button>
              <button type="button" onClick={() => setShowFilterModal(false)} style={{ background: 'white', border: '1.5px solid #CBD5E1', color: '#475569', fontWeight: 600, fontSize: 14, padding: '10px 20px', borderRadius: 8, cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.background = '#F8FAFC'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'white'; }}>Cancel</button>
              <button type="button" onClick={handleApplyFilters} style={{ background: '#2D3E50', border: 'none', color: 'white', fontWeight: 600, fontSize: 14, padding: '10px 24px', borderRadius: 8, cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.background = '#1E293B'; }} onMouseLeave={(e) => { e.currentTarget.style.background = '#2D3E50'; }}>Apply Filter</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}