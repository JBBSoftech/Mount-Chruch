'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { useActionModal } from '../../../context/ActionModalContext';
import { useToast } from '../../../context/ToastContext';
import api from '../../../lib/api';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import styles from '../../../styles/admin.module.css';
import dtStyles from '../../../styles/dataTable.module.css';
import ChurchUserViewModal from '../../../components/admin/ChurchUserViewModal';
import ServiceConfigModal from '../../../components/admin/serviceConfigmodel';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { useTablePagination } from '../../../hooks/useTablePagination';
import 'bootstrap-icons/font/bootstrap-icons.css';
import Select from 'react-select';

function TableEyeIcon() {
  return (
   <img src='\images\view.png' />
  );
}

function formatTableDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatRole(role) {
  if (role === 'SUPER_ADMIN') return 'Super Admin';
  if (role === 'SYSTEM_ADMIN') return 'System Admin';
  if (role === 'ADMIN') return 'Admin';
  return role || '—';
}

function SystemAdminChurchesPage() {
  const router = useRouter();
  const { confirmDelete, confirmDisable, showSuccess } = useActionModal();
  const { showToast } = useToast();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);
  const [error, setError] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState({});

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAdminForView, setSelectedAdminForView] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editForm, setEditForm] = useState({
    churchName: '',
    churchEmail: '',
    churchPhone: '',
    churchAddress: '',
    churchCity: '',
    churchPincode: '',
    superAdminEmail: '',
    changePassword: '',
  });
  const [editLogoFile, setEditLogoFile] = useState(null);
  const [editLogoPreview, setEditLogoPreview] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [tamilNaduCities, setTamilNaduCities] = useState([]);

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  const [showServiceConfigModal, setShowServiceConfigModal] = useState(false);
  const [selectedChurchForConfig, setSelectedChurchForConfig] = useState(null);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [adminToDelete, setAdminToDelete] = useState(null);
  const [showAuthPassword, setShowAuthPassword] = useState(false);

  useEffect(() => {
    const handleFilterClick = () => {
      setShowFilterModal(prev => !prev);
    };

    window.addEventListener('triggerHeaderFilterClick', handleFilterClick);
    return () => {
      window.removeEventListener('triggerHeaderFilterClick', handleFilterClick);
    };
  }, []);

  useEffect(() => {
    const handleSearchChange = (e) => {
      const query = e.detail?.value || '';
      setSearchQuery(query);
    };

    window.addEventListener('pageSearchQueryChange', handleSearchChange);
    return () => {
      window.removeEventListener('pageSearchQueryChange', handleSearchChange);
    };
  }, []);

  useEffect(() => {
    if (showFilterModal) {
      setTempFilters(activeFilters || {});
    }
  }, [showFilterModal, activeFilters]);

  const handleApplyFilters = () => {
    const cleaned = {};
    Object.entries(tempFilters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        cleaned[k] = v;
      }
    });
    setActiveFilters(cleaned);
    setShowFilterModal(false);
  };

  const handleClearFilters = () => {
    setTempFilters({});
    setActiveFilters(null);
    setSearchQuery('');
    setShowFilterModal(false);
    // Sync search clear to header
    window.dispatchEvent(new CustomEvent('pageHeaderSearchSync', { detail: { searchQuery: '' } }));
  };

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/admin/list-admins');
      setAdmins(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Error fetching church registrations');
      setAdmins([]);
    } finally {
      setLoading(false);
      // Hide loading overlay after data loads
      setShowLoadingOverlay(false);
    }
  };

  const cityInputTimeoutRef = useRef(null);

  const fetchCityOptions = async (query = '') => {
    try {
      const response = await api.get('/locations', {
        params: {
          query: query.trim(),
          limit: 200,
        },
      });

      const cityOptions = (response.data || []).map((item) => ({
        value: item.city,
        label: item.city,
        pincode: item.pincode,
      }));

      setTamilNaduCities(cityOptions);
    } catch (err) {
      console.error('Failed to load city lookup data:', err);
      setTamilNaduCities([]);
    }
  };

  useEffect(() => {
    fetchAdmins();

    // Add minimum delay to ensure loading overlay is visible
    const timeout = setTimeout(() => {
      setShowLoadingOverlay(false);
    }, 500);

    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    fetchCityOptions();
  }, []);

  const handleCityInputChange = (inputValue) => {
    if (cityInputTimeoutRef.current) {
      clearTimeout(cityInputTimeoutRef.current);
    }

    cityInputTimeoutRef.current = setTimeout(() => {
      fetchCityOptions(inputValue);
    }, 250);

    return inputValue;
  };

  const filteredAdmins = admins.filter(admin => {
    // Apply search query from header
    if (searchQuery && searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        (admin.name && admin.name.toLowerCase().includes(query)) ||
        (admin.email && admin.email.toLowerCase().includes(query)) ||
        (admin.church?.name && admin.church.name.toLowerCase().includes(query)) ||
        (admin.role && admin.role.toLowerCase().includes(query));

      if (!matchesSearch) return false;
    }

    // Apply active filters from filter modal
    if (activeFilters && Object.keys(activeFilters).length > 0) {
      for (const [key, filterVal] of Object.entries(activeFilters)) {
        if (filterVal === '' || filterVal === null || filterVal === undefined) continue;

        if (key === 'startDate') {
          if (!admin.createdAt) return false;
          if (admin.createdAt.split('T')[0] < filterVal) return false;
          continue;
        }

        if (key === 'endDate') {
          if (!admin.createdAt) return false;
          if (admin.createdAt.split('T')[0] > filterVal) return false;
          continue;
        }

        if (key === 'status') {
          const isActive = admin.isActive ? 'Enabled' : 'Disabled';
          if (isActive !== filterVal) return false;
          continue;
        }

        if (key === 'churchName') {
          if (!admin.church?.name) return false;
          if (!String(admin.church.name).toLowerCase().includes(String(filterVal).toLowerCase())) return false;
          continue;
        }

        const adminVal = admin[key];
        if (adminVal === undefined || adminVal === null) return false;

        if (!String(adminVal).toLowerCase().includes(String(filterVal).toLowerCase())) return false;
      }
    }
    return true;
  });

  const {
    rowsPerPage,
    currentPage,
    setCurrentPage,
    totalPages,
    paginatedItems,
    getPageNumbers,
    onRowsPerPageChange,
  } = useTablePagination(filteredAdmins, 5);

  const handleViewAdmin = (admin) => {
    setSelectedAdminForView(admin);
    setShowViewModal(true);
  };

  const handleEditAdmin = async (admin) => {
    if (!admin?.id || !admin?.church?.id) return;
    setEditingAdmin(admin);
    setEditError('');
    setEditLogoFile(null);
    setEditForm({
      churchName: admin.church?.name || '',
      churchEmail: admin.church?.email || '',
      churchPhone: admin.church?.phone || '',
      churchAddress: admin.church?.address || '',
      churchCity: admin.church?.city || '',
      churchPincode: admin.church?.pincode || '',
      superAdminEmail: admin.email || '',
      changePassword: '',
    });
    setEditLogoPreview('');
    setShowEditModal(true);

    try {
      const res = await api.get(`/churches/${admin.church.id}`);
      const church = res.data;
      setEditForm({
        churchName: church.name || '',
        churchEmail: church.email || '',
        churchPhone: church.phone || '',
        churchAddress: church.address || '',
        churchCity: church.city || '',
        churchPincode: church.pincode || '',
        superAdminEmail: admin.email || '',
        changePassword: '',
      });
      if (church.logo) setEditLogoPreview(church.logo);
    } catch (err) {
      setEditError(err?.response?.data?.message || 'Could not load church details');
    }
  };

  const handleEditLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditLogoFile(file);
    setEditLogoPreview(URL.createObjectURL(file));
  };

  const handleCitySelect = (selectedOption) => {
    if (!selectedOption) {
      // Handle case when city is cleared
      setEditForm({ 
        ...editForm, 
        churchCity: '', 
      });
      return;
    }
    const city = selectedOption.value;
    const pincode = selectedOption.pincode;
    // Only auto-fill pincode if it's currently empty, to preserve manually entered pincodes
    setEditForm({ 
      ...editForm, 
      churchCity: city, 
      churchPincode: editForm.churchPincode || pincode 
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingAdmin?.church?.id) return;

    if (!editForm.churchName?.trim()) {
      setEditError('Church name is required');
      return;
    }
    if (!editForm.churchAddress?.trim() || !editForm.churchCity?.trim()) {
      setEditError('Church address and city are required');
      return;
    }
    if (editForm.churchPincode && !/^\d{6}$/.test(editForm.churchPincode)) {
      setEditError('Pincode must be exactly 6 digits');
      return;
    }
    if (!editForm.superAdminEmail?.trim()) {
      setEditError('Super admin email is required');
      return;
    }

    setEditLoading(true);
    setEditError('');

    try {
      const churchId = editingAdmin.church.id;
      const fd = new FormData();
      fd.append('name', editForm.churchName.trim());
      fd.append('address', editForm.churchAddress.trim());
      fd.append('city', editForm.churchCity.trim());
      if (editForm.churchPincode) fd.append('pincode', editForm.churchPincode.trim());
      if (editForm.churchPhone) fd.append('phone', editForm.churchPhone.trim());
      if (editForm.churchEmail) fd.append('email', editForm.churchEmail.trim().toLowerCase());
      if (editLogoFile) fd.append('logo', editLogoFile);

      await api.put(`/churches/${churchId}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Update super admin email and password if provided
      const adminPayload = {
        email: editForm.superAdminEmail.trim().toLowerCase(),
      };
      if (editForm.changePassword && editForm.changePassword.trim()) {
        adminPayload.password = editForm.changePassword.trim();
      }

      await api.put(`/admin/super-admin/${editingAdmin.id}`, adminPayload);

      showSuccess({ message: 'Church registration updated successfully.' });
      setShowEditModal(false);
      setEditingAdmin(null);
      await fetchAdmins();
    } catch (err) {
      setEditError(err?.response?.data?.message || 'Failed to update church registration');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteAdmin = async (admin) => {
    if (!admin?.id) return;
    const ok = await confirmDelete({
      message: `Delete ${admin.name || admin.email}? This will permanently remove their church and all associated admin accounts.`,
    });
    if (!ok) return;
    
    // Show authentication modal instead of deleting immediately
    setAdminToDelete(admin);
    setAuthEmail('');
    setAuthPassword('');
    setAuthError('');
    setShowAuthModal(true);
  };

  const handleVerifyCredentials = async (e) => {
    e.preventDefault();
    if (!adminToDelete?.id) return;
    
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError('Please enter both email and password');
      return;
    }

    setAuthLoading(true);
    setAuthError('');

    try {
      // Verify credentials using secure-login endpoint
      // Add custom header to bypass redirect on 401
      const res = await api.post('/auth/secure-login', {
        email: authEmail.trim().toLowerCase(),
        password: authPassword.trim(),
      }, {
        headers: {
          'X-Credential-Verification': 'true'
        }
      });

      if (res.data) {
        // Credentials verified, proceed with deletion
        await performDelete(adminToDelete);
      }
    } catch (err) {
      setAuthError(err?.response?.data?.message || 'Invalid email or password');
    } finally {
      setAuthLoading(false);
    }
  };

  const performDelete = async (admin) => {
    setDeleteLoading((prev) => ({ ...prev, [admin.id]: true }));
    try {
      const res = await api.delete(`/admin/super-admin/${admin.id}`);
      if (res?.data?.message) {
        showSuccess({ message: 'Church deleted successfully' });
        await fetchAdmins();
        setShowAuthModal(false);
        setAdminToDelete(null);
        setAuthEmail('');
        setAuthPassword('');
        setAuthError('');
      }
    } catch (err) {
      alert(
        `${err?.response?.status ? `(${err.response.status}) ` : ''}${
          err?.response?.data?.message || err?.message || 'Failed to delete'
        }`,
      );
    } finally {
      setDeleteLoading((prev) => {
        const next = { ...prev };
        delete next[admin.id];
        return next;
      });
    }
  };

  const handleConfigureServices = (admin) => {
    if (!admin?.church?.id) return;
    setSelectedChurchForConfig(admin.church);
    setShowServiceConfigModal(true);
  };

  const handleToggleStatus = async (admin) => {
    if (!admin?.id) return;
    const newStatus = !admin.isActive;
    const confirmMsg = newStatus
      ? `Enable ${admin.name || admin.email}? This will also enable all admins under their church.`
      : `Disable ${admin.name || admin.email}? This will also disable all admins under their church.`;
    
    const ok = await confirmDisable({
      message: confirmMsg,
      title: newStatus ? 'Confirm Enable' : 'Confirm Disable',
      confirmLabel: newStatus ? 'Enable' : 'Disable',
    });
    if (!ok) return;
    
    setDeleteLoading((prev) => ({ ...prev, [admin.id]: true }));
    try {
      const res = await api.put('/admin/super-admin/status', {
        superAdminId: admin.id,
        isActive: newStatus,
      });
      if (res?.data?.message) {
        showSuccess({ message: res.data.message });
        await fetchAdmins();
      }
    } catch (err) {
      alert(
        `${err?.response?.status ? `(${err.response.status}) ` : ''}${
          err?.response?.data?.message || err?.message || 'Failed to update status'
        }`,
      );
    } finally {
      setDeleteLoading((prev) => {
        const next = { ...prev };
        delete next[admin.id];
        return next;
      });
    }
  };

  if (loading) {
    return (
      <>
        {showLoadingOverlay && <LoadingOverlay message="Loading church registrations…" />}
        <div className={styles.wrapper}>
          <p className={styles.empty}>Loading church registrations…</p>
        </div>
      </>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerChurches}>
        <div>
          <h1 className={styles.title} style={{color: 'black'}}>Church Setup &amp; Super Admin Registration</h1>
          <p className={styles.subtitle} style={{color: 'black'}}>
            Initialize your botanical atelier workspace by providing organization details and
            establishing the primary administrative credentials.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.btnAddNew} onClick={() => router.push('/dashboard/admin')}>
            <span className={styles.btnAddNewIcon} aria-hidden>
              <i className="bi bi-person-plus-fill" />
            </span>
            + Add new
          </button>
        </div>
      </div>

      {error && (
        <div className={`${styles.alert} ${styles.alertDanger}`}>{error}</div>
      )}

      <div className={styles.card}>
        {activeFilters && Object.keys(activeFilters).length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 20px',
            background: '#F8FAFC',
            borderBottom: '1px solid #E2E8F0',
            gap: 12,
            flexWrap: 'wrap',
            fontFamily: "'Inter', sans-serif"
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Filters:</span>
              {Object.entries(activeFilters).map(([k, v]) => {
                if (k === 'startDate') return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>Start Date:</strong> {v}
                  </span>
                );
                if (k === 'endDate') return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>End Date:</strong> {v}
                  </span>
                );
                if (k === 'status') return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>Status:</strong> {v}
                  </span>
                );
                if (k === 'churchName') return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>Church:</strong> {v}
                  </span>
                );
                const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>{label}:</strong> {String(v)}
                  </span>
                );
              })}
            </div>
            <button
              onClick={handleClearFilters}
              style={{
                background: 'none',
                border: 'none',
                color: '#EF4444',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 8px',
                borderRadius: '4px',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#FEE2E2'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
            >
              Clear All
            </button>
          </div>
        )}
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Name</th>
                <th>Email</th>
                <th>Church</th>
                <th>Role</th>
                <th>Status</th>
                <th>View</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className={styles.empty}>
                    {admins.length === 0 ? 'No church registrations found. Click Add new to create one.' : 'No results match your filters.'}
                  </td>
                </tr>
              ) : (
                paginatedItems.map((admin) => (
                  <tr key={admin.id}>
                    <td>{formatTableDate(admin.createdAt)}</td>
                    <td>{admin.name || '—'}</td>
                    <td className={styles.truncateText}>{admin.email}</td>
                    <td>{admin.church?.name || '—'}</td>
                    <td><span className={styles.roleBadge}>{formatRole(admin.role)}</span></td>
                    <td>
                      <span className={`${styles.statusBadge} ${admin.isActive ? styles.statusBadgeEnabled : styles.statusBadgeDisabled}`}>
                        {admin.isActive ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td className={styles.colCenter}>
                      <button
                        type="button"
                        className={styles.btnViewEye}
                        title="View"
                        aria-label="View"
                        onClick={() => handleViewAdmin(admin)}
                      >
                        <TableEyeIcon />
                      </button>
                    </td>
                    <td className={styles.colCenter}>
                      <div className={styles.actionGroup}>
                        <button
                          type="button"
                          className={styles.btnIconEdit}
                          title="Edit"
                          onClick={() => handleEditAdmin(admin)}
                        >
                         <img src='\images\edit.png' />
                        </button>
                        <button
                          type="button"
                          className={styles.btnIconEdit}
                          title="Configure Services"
                          onClick={() => handleConfigureServices(admin)}
                          style={{ marginLeft: 4 }}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                        <button
                          type="button"
                          className={styles.btnIconDelete}
                          title={admin.isActive ? 'Disable' : 'Enable'}
                          onClick={() => handleToggleStatus(admin)}
                          disabled={!!deleteLoading?.[admin.id]}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18.36 6.64a9 9 0 1 1-12.73 0" strokeLinecap="round" strokeLinejoin="round"/>
                            <line x1="12" y1="2" x2="12" y2="12" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                        <button
                          type="button"
                          className={styles.btnIconDelete}
                          title="Delete"
                          onClick={() => handleDeleteAdmin(admin)}
                          disabled={!!deleteLoading?.[admin.id]}
                        >
                           <img src='\images\delete.png' />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer: rows-per-page + pagination */}
        {!loading && filteredAdmins.length > 0 && (
          <div className={dtStyles.footer}>
            <div className={dtStyles.rowsSelect}>
              <span>Show</span>
              <select
                value={rowsPerPage}
                onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <span>Row</span>
            </div>

            <div className={dtStyles.pagination}>
              <button
                type="button"
                className={dtStyles.pageBtn}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                ‹
              </button>
              {getPageNumbers().map((p, i) =>
                p === '...' ? (
                  <span key={`dots-${i}`} className={dtStyles.pageDots}>…</span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    className={`${dtStyles.pageBtn} ${currentPage === p ? dtStyles.active : ''}`}
                    onClick={() => setCurrentPage(p)}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                type="button"
                className={dtStyles.pageBtn}
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>

      <ChurchUserViewModal
        open={showViewModal}
        admin={selectedAdminForView}
        onClose={() => {
          setShowViewModal(false);
          setSelectedAdminForView(null);
        }}
        onEdit={() => selectedAdminForView && handleEditAdmin(selectedAdminForView)}
        onDelete={() => selectedAdminForView && handleDeleteAdmin(selectedAdminForView)}
        onToggleStatus={() => selectedAdminForView && handleToggleStatus(selectedAdminForView)}
      />

      {showEditModal && editingAdmin && (
        <div
          className="modal-overlay"
          onClick={() => !editLoading && setShowEditModal(false)}
        >
          <div className={`modal ${styles.createModal}`} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Church Registration</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowEditModal(false)}
                disabled={editLoading}
                aria-label="Close"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="modal-body">
                {editError && (
                  <div className={`${styles.alert} ${styles.alertDanger}`} style={{ marginBottom: 12 }}>
                    {editError}
                  </div>
                )}
                <div className={styles.formGrid}>
                  <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.formLabel}>Church Name *</label>
                    <input
                      className={styles.formInput}
                      type="text"
                      value={editForm.churchName}
                      onChange={(e) => setEditForm({ ...editForm, churchName: e.target.value })}
                      required
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Church Email</label>
                    <input
                      className={styles.formInput}
                      type="email"
                      value={editForm.churchEmail}
                      onChange={(e) => setEditForm({ ...editForm, churchEmail: e.target.value })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Phone</label>
                    <input
                      className={styles.formInput}
                      type="tel"
                      value={editForm.churchPhone}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          churchPhone: e.target.value.replace(/\D/g, '').slice(0, 10),
                        })
                      }
                    />
                  </div>
                  <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.formLabel}>Address *</label>
                    <input
                      className={styles.formInput}
                      type="text"
                      value={editForm.churchAddress}
                      onChange={(e) => setEditForm({ ...editForm, churchAddress: e.target.value })}
                      required
                    />
                  </div>
                  <div className={styles.formGroup} style={{ position: 'relative' }}>
                    <label className={styles.formLabel}>City *</label>
                    <Select
                      value={
                        editForm.churchCity
                          ? tamilNaduCities.find((c) => c.value === editForm.churchCity) || {
                              value: editForm.churchCity,
                              label: editForm.churchCity,
                              pincode: editForm.churchPincode || '',
                            }
                          : null
                      }
                      onChange={handleCitySelect}
                      onInputChange={handleCityInputChange}
                      options={tamilNaduCities}
                      placeholder="Select city..."
                      isSearchable
                      isClearable
                      styles={{
                        control: (provided) => ({
                          ...provided,
                          minHeight: '40px',
                          border: '1px solid #e2e8f0',
                          borderRadius: '4px',
                          fontSize: '14px',
                        }),
                        menu: (provided) => ({
                          ...provided,
                          zIndex: 1000,
                        }),
                      }}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Pincode</label>
                    <input
                      className={styles.formInput}
                      type="text"
                      value={editForm.churchPincode}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          churchPincode: e.target.value.replace(/\D/g, '').slice(0, 6),
                        })
                      }
                      placeholder="6-digit pincode"
                      maxLength={6}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Super Admin Email *</label>
                    <input
                      className={styles.formInput}
                      type="email"
                      value={editForm.superAdminEmail}
                      onChange={(e) =>
                        setEditForm({ ...editForm, superAdminEmail: e.target.value.toLowerCase() })
                      }
                      required
                    />
                  </div>
                  <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.formLabel}>Change Password (Optional)</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        className={styles.formInput}
                        type={showEditPassword ? 'text' : 'password'}
                        value={editForm.changePassword}
                        onChange={(e) => setEditForm({ ...editForm, changePassword: e.target.value })}
                        placeholder="Leave empty to keep current password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditPassword(!showEditPassword)}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '0'
                        }}
                      >
                        {showEditPassword ? '🙈' : '👁️'}
                      </button>
                    </div>
                    <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                      Leave empty to keep the current password. Enter new password to change it.
                    </p>
                  </div>
                  <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.formLabel}>Church Logo</label>
                    <input type="file" accept="image/*" onChange={handleEditLogoChange} />
                    {editLogoPreview && (
                      <img
                        src={editLogoPreview}
                        alt="Logo preview"
                        style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', marginTop: 8 }}
                      />
                    )}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className={styles.btnCancel}
                  onClick={() => setShowEditModal(false)}
                  disabled={editLoading}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.btnSubmit} disabled={editLoading}>
                  {editLoading ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFilterModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowFilterModal(false)}
        >
          <div className={`modal ${styles.createModal}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>Filter Church Registrations</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowFilterModal(false)}
                aria-label="Close"
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className={styles.formGrid}>
                <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.formLabel}>Name</label>
                  <input
                    className={styles.formInput}
                    type="text"
                    value={tempFilters.name || ''}
                    onChange={(e) => setTempFilters({ ...tempFilters, name: e.target.value })}
                    placeholder="Search by name..."
                  />
                </div>
                <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.formLabel}>Email</label>
                  <input
                    className={styles.formInput}
                    type="email"
                    value={tempFilters.email || ''}
                    onChange={(e) => setTempFilters({ ...tempFilters, email: e.target.value })}
                    placeholder="Search by email..."
                  />
                </div>
                <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                  <label className={styles.formLabel}>Church Name</label>
                  <input
                    className={styles.formInput}
                    type="text"
                    value={tempFilters.churchName || ''}
                    onChange={(e) => setTempFilters({ ...tempFilters, churchName: e.target.value })}
                    placeholder="Search by church name..."
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Status</label>
                  <select
                    className={styles.formInput}
                    value={tempFilters.status || ''}
                    onChange={(e) => setTempFilters({ ...tempFilters, status: e.target.value })}
                  >
                    <option value="">All Status</option>
                    <option value="Enabled">Enabled</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Start Date</label>
                  <input
                    className={styles.formInput}
                    type="date"
                    value={tempFilters.startDate || ''}
                    onChange={(e) => setTempFilters({ ...tempFilters, startDate: e.target.value })}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>End Date</label>
                  <input
                    className={styles.formInput}
                    type="date"
                    value={tempFilters.endDate || ''}
                    onChange={(e) => setTempFilters({ ...tempFilters, endDate: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className={styles.btnCancel}
                onClick={handleClearFilters}
              >
                Clear Filters
              </button>
              <button
                type="button"
                className={styles.btnSubmit}
                onClick={handleApplyFilters}
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Service Configuration Modal */}
      {showServiceConfigModal && selectedChurchForConfig && (
        <ServiceConfigModal
          open={showServiceConfigModal}
          church={selectedChurchForConfig}
          onClose={() => {
            setShowServiceConfigModal(false);
            setSelectedChurchForConfig(null);
          }}
          onSave={() => {
            // Optional: refresh data after save if needed
          }}
        />
      )}

      {/* Authentication Modal for Delete */}
      {showAuthModal && (
        <div
          className="modal-overlay"
          onClick={() => !authLoading && setShowAuthModal(false)}
        >
          <div className={`modal ${styles.createModal}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <div className="modal-header" style={{ background: '#dc2626', color: '#fff' }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Confirm Deletion</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowAuthModal(false)}
                disabled={authLoading}
                aria-label="Close"
                style={{ color: '#fff' }}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleVerifyCredentials}>
              <div className="modal-body">
                <p style={{ color: '#6b7280', fontSize: 14, marginBottom: '1rem' }}>
                  To delete <strong>{adminToDelete?.name || adminToDelete?.email}</strong> and their church, please verify your identity by entering your email and password.
                </p>
                {authError && (
                  <div className={`${styles.alert} ${styles.alertDanger}`} style={{ marginBottom: 12 }}>
                    {authError}
                  </div>
                )}
                <div className={styles.formGrid}>
                  <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.formLabel}>Your Email *</label>
                    <input
                      className={styles.formInput}
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value.toLowerCase())}
                      placeholder="Enter your email"
                      required
                      disabled={authLoading}
                    />
                  </div>
                  <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.formLabel}>Your Password *</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        className={styles.formInput}
                        type={showAuthPassword ? 'text' : 'password'}
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                        disabled={authLoading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowAuthPassword(!showAuthPassword)}
                        disabled={authLoading}
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '0',
                          fontSize: '16px'
                        }}
                      >
                        {showAuthPassword ? '🙈' : '👁️'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className={styles.btnCancel}
                  onClick={() => setShowAuthModal(false)}
                  disabled={authLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.btnSubmit}
                  disabled={authLoading}
                  style={{ backgroundColor: '#dc2626' }}
                >
                  {authLoading ? 'Verifying...' : 'Verify & Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ChurchesDirectoryPage() {
  const auth = useAuth();
  const user = auth?.user;
  const router = useRouter();
  const { showToast } = useToast();
  const [churches, setChurches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedChurch, setSelectedChurch] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    address: '',
    city: '',
    phone: '',
    email: '',
    isActive: true,
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    rowsPerPage,
    currentPage,
    setCurrentPage,
    totalPages,
    paginatedItems,
    getPageNumbers,
    onRowsPerPageChange,
  } = useTablePagination(churches, 5);

  useEffect(() => {
    fetchChurches();
  }, []);

  const fetchChurches = async () => {
    try {
      setLoading(true);
      const res = await api.get('/churches');
      setChurches(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Error fetching churches');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setFormData({
      id: '',
      name: '',
      address: '',
      city: '',
      phone: '',
      email: '',
      isActive: true,
    });
    setLogoFile(null);
    setLogoPreview('');
    setModalMode('create');
    setShowModal(true);
  };

  const handleOpenEditModal = (church) => {
    setFormData({
      id: church.id,
      name: church.name || '',
      address: church.address || '',
      city: church.city || '',
      phone: church.phone || '',
      email: church.email || '',
      isActive: church.isActive ?? true,
    });
    setLogoFile(null);
    setLogoPreview(church.logo || '');
    setModalMode('edit');
    setShowModal(true);
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const restrictSpecialChars = (value) => {
    return value.replace(/[^a-zA-Z0-9\s.,'-]/g, '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      alert('Church name is required');
      return;
    }

    try {
      setSubmitting(true);
      const data = new FormData();
      data.append('name', formData.name);
      data.append('address', formData.address);
      data.append('city', formData.city);
      data.append('phone', formData.phone);
      data.append('email', formData.email);
      data.append('isActive', formData.isActive);
      if (logoFile) {
        data.append('logo', logoFile);
      }

      const config = {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      };

      if (modalMode === 'create') {
        await api.post('/churches', data, config);
      } else {
        await api.put(`/churches/${formData.id}`, data, config);
      }

      setShowModal(false);
      fetchChurches();
    } catch (err) {
      alert(err?.response?.data?.message || `Error ${modalMode === 'create' ? 'creating' : 'updating'} church`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectChurch = async (churchId) => {
    if (!['SYSTEM_ADMIN', 'SUPER_ADMIN'].includes(user?.role)) {
      alert('Only administrators can switch churches');
      return;
    }

    try {
      router.push(`/dashboard?churchId=${churchId}`);
    } catch {
      alert('Error switching church');
    }
  };

  const exportToExcel = () => {
    const exportData = churches.map((church) => ({
      'Church Name': church.name,
      Status: church.isActive ? 'Active' : 'Inactive',
      Address: church.address || '—',
      City: church.city || '—',
      Phone: church.phone || '—',
      Email: church.email || '—',
      'Members Count': church._count?.members || 0,
      'Families Count': church._count?.families || 0,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Churches');

    const fileName = `churches_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
    showToast(`Download Successful ${fileName}`);
  };

  const fetchAsDataUrl = async (url) => {
    if (!url) return '';
    if (String(url).startsWith('data:')) {
      return url;
    }

    // Use backend proxy endpoint for S3 URLs to avoid CORS issues
    if (String(url).includes('s3') || String(url).includes('amazonaws')) {
      try {
        // Extract church ID from the URL or use a default
        const churchId = 'ch_011'; // This should be passed as a parameter or fetched from context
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

  const downloadChurchPdf = async (church) => {
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      // Add logo if available
      if (church.logo) {
        try {
          const dataUrl = await fetchAsDataUrl(church.logo);
          const isPng = String(dataUrl).startsWith('data:image/png');
          doc.addImage(dataUrl, isPng ? 'PNG' : 'JPEG', pageWidth - 140, y, 100, 100);
          y += 110;
        } catch (err) {
          console.error('Failed to load logo for PDF:', err);
        }
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('Church Report', 40, y);
      y += 28;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Generated ${new Date().toLocaleString()}`, 40, y);
      y += 24;

      doc.setDrawColor(200);
      doc.line(40, y, pageWidth - 40, y);
      y += 20;

      const rows = [
        ['Church Name', church.name || '—'],
        ['Church ID', church.id || '—'],
        ['Email', church.email || '—'],
        ['Phone', church.phone || '—'],
        ['Address', church.address || '—'],
        ['City', church.city || '—'],
        ['Status', church.isActive ? 'Enabled' : 'Disabled'],
        ['Members Count', String(church._count?.members || 0)],
        ['Families Count', String(church._count?.families || 0)],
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

      const safeName = String(church.name || 'church').trim().replace(/\s+/g, '_') || 'church';
      doc.save(`Church_Report_${safeName}.pdf`);
      showToast(`Download Successful ${safeName}.pdf`);
    } catch (err) {
      console.error('Church PDF generation failed:', err);
      alert('Failed to generate PDF report');
    }
  };

  const isAdmin = ['SYSTEM_ADMIN', 'SUPER_ADMIN'].includes(user?.role);

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        <div className="animate-pulse">Loading churches...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-red-500 text-center font-semibold">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Churches</h1>
                <p className="text-gray-600 text-sm mt-1">Churches created across the system</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={exportToExcel}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
                  type="button"
                >
                  Export to Excel
                </button>
                {isAdmin && (
                  <button
                    onClick={handleOpenCreateModal}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition flex items-center gap-1"
                    type="button"
                  >
                    Create Church
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="text-left text-xs font-semibold tracking-wider uppercase border-b border-gray-200" style={{ backgroundColor: '#33598d', color: '#fff' }}>
                  <th className="px-6 py-4">Logo</th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Phone</th>
                  <th className="px-6 py-4">Members</th>
                  <th className="px-6 py-4">Families</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">View</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedItems.map((church) => (
                  <tr key={church.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4">
                      {church.logo ? (
                        <img
                          src={church.logo}
                          alt={`${church.name} logo`}
                          className="w-10 h-10 rounded-full object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                          {church.name?.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{church.name}</div>
                      <div className="text-xs text-gray-500 mt-1">{church.id}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">{church.email || '—'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{church.phone || '—'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{church._count?.members || 0}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{church._count?.families || 0}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          church.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {church.isActive ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelectedChurch(church)}
                        className="bg-gray-100 text-gray-800 px-3 py-2 rounded-md text-sm hover:bg-gray-200 transition"
                        type="button"
                      >
                        View
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      {isAdmin ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSelectChurch(church.id)}
                            className="bg-blue-600 text-white px-3 py-2 rounded-md text-sm hover:bg-blue-700 transition"
                            type="button"
                          >
                            Manage
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(church)}
                            className="bg-gray-100 text-gray-800 px-3 py-2 rounded-md text-sm hover:bg-gray-200 transition"
                            type="button"
                          >
                            Edit
                          </button>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer: rows-per-page + pagination */}
          {!loading && churches.length > 0 && (
            <div className={dtStyles.footer}>
              <div className={dtStyles.rowsSelect}>
                <span>Show</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
                >
                  {[5, 10, 20, 50].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <span>Row</span>
              </div>

              <div className={dtStyles.pagination}>
                <button
                  type="button"
                  className={dtStyles.pageBtn}
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                >
                  ‹
                </button>
                {getPageNumbers().map((p, i) =>
                  p === '...' ? (
                    <span key={`dots-${i}`} className={dtStyles.pageDots}>…</span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      className={`${dtStyles.pageBtn} ${currentPage === p ? dtStyles.active : ''}`}
                      onClick={() => setCurrentPage(p)}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  type="button"
                  className={dtStyles.pageBtn}
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                >
                  ›
                </button>
              </div>
            </div>
          )}

          {churches.length === 0 && (
            <div className="p-10 text-center text-gray-600">
              <div>No churches found.</div>
              {isAdmin && (
                <button
                  onClick={handleOpenCreateModal}
                  className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition"
                  type="button"
                >
                  Add Your First Church
                </button>
              )}
            </div>
          )}
        </div>

        {selectedChurch && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedChurch(null)}
          >
            <div
              className="w-full max-w-lg rounded-xl bg-white shadow-lg border border-gray-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-200" style={{ position: 'relative', paddingRight: 72 }}>
                <div className="flex items-center gap-3 min-w-0">
                  {selectedChurch.logo ? (
                    <img
                      src={selectedChurch.logo}
                      alt="Logo"
                      className="w-12 h-12 rounded-full object-cover border border-gray-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg">
                      {selectedChurch.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-lg truncate">{selectedChurch.name}</div>
                    <div className="text-xs text-gray-500">{selectedChurch.id}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.btnPdfIcon}
                  onClick={() => downloadChurchPdf(selectedChurch)}
                  title="generate pdf report"
                  aria-label="generate pdf report"
                >
                  <i className="bi bi-filetype-pdf" aria-hidden />
                </button>
                <button
                  onClick={() => setSelectedChurch(null)}
                  className="px-3 py-2 rounded-lg bg-gray-100 text-sm font-semibold"
                  type="button"
                >
                  Close
                </button>
              </div>
              <div className="p-4 max-h-[80vh] overflow-y-auto text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs font-bold text-gray-500 uppercase">Email</div>
                    <div>{selectedChurch.email || '—'}</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-500 uppercase">Phone</div>
                    <div>{selectedChurch.phone || '—'}</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-500 uppercase">City</div>
                    <div>{selectedChurch.city || '—'}</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-500 uppercase">Status</div>
                    <div>{selectedChurch.isActive ? 'Enabled' : 'Disabled'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {showModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowModal(false)}
          >
            <div
              className="w-full max-w-2xl rounded-xl bg-white shadow-lg border border-gray-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <div className="text-lg font-bold">
                  {modalMode === 'create' ? 'Create Church Organization' : 'Edit Church Organization'}
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="px-3 py-2 rounded-lg bg-gray-100 text-sm font-semibold"
                  type="button"
                >
                  Close
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1 col-span-2">
                    <label className="text-xs font-semibold text-gray-600 uppercase">Church Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: restrictSpecialChars(e.target.value) })}
                      className="px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-2">
                    <label className="text-xs font-semibold text-gray-600 uppercase">Logo</label>
                    <input type="file" accept="image/*" onChange={handleLogoChange} />
                    {logoPreview && (
                      <img src={logoPreview} alt="Preview" className="w-16 h-16 rounded-full object-cover" />
                    )}
                  </div>
                  <div className="flex flex-col gap-1 col-span-2">
                    <label className="text-xs font-semibold text-gray-600 uppercase">Address</label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-600 uppercase">City</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-600 uppercase">Phone</label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-600 uppercase">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="pt-4 border-t border-gray-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="bg-gray-100 px-4 py-2 rounded-md text-sm font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-blue-600 text-white px-5 py-2 rounded-md text-sm font-semibold disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : modalMode === 'create' ? 'Create Church' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChurchesPage() {
  const auth = useAuth();
  const user = auth?.user;

  if (user?.role === 'SYSTEM_ADMIN') {
    return <SystemAdminChurchesPage />;
  }

  return <ChurchesDirectoryPage />;
}