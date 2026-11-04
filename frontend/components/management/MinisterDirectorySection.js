'use client';
import { useState, useEffect, useRef } from 'react';
import Cookies from 'js-cookie';
import styles from '../../styles/dataTable.module.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { useTablePagination } from '../../hooks/useTablePagination';

export default function MinisterDirectorySection({
  title,
  subtitle,
  ministers = [],
  loading = false,
  search = '',
  onSearchChange,
  exportLabel = 'Export Excel',
  onExport,
  exportDisabled = false,
  showAdd = true,
  onAdd,
  onEdit,
  onDelete,
  onView,
  onDownloadAttendance,
  emptyMessage = 'No ministers found.',
}) {
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const primaryColor = isSuperAdmin ? '#33598d' : '#2D3E50';
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});
  const filterButtonRef = useRef(null);

  useEffect(() => {
    const raw = Cookies.get('user');
    if (!raw) return;
    try {
      const user = JSON.parse(raw);
      setIsSuperAdmin(user.role === 'SUPER_ADMIN');
    } catch (err) {
      console.error('User cookie parse failed:', err.message);
    }
  }, []);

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
    setShowFilterModal(false);
  };

  const extractNamePrefix = (name) => {
    const match = /^((Mr|Mrs|Ms))\.?\s+(.+)$/i.exec(name || '');
    return {
      prefix: match ? match[1] : '',
      name: match ? match[3] : (name || ''),
    };
  };

  const filtered = ministers.filter((m) => {
    const matchesSearch = `${m.ministerName} ${m.designation || ''} ${m.phone || ''}`
      .toLowerCase()
      .includes((search || '').toLowerCase());
    if (!matchesSearch) return false;

    if (activeFilters && Object.keys(activeFilters).length > 0) {
      for (const [key, filterVal] of Object.entries(activeFilters)) {
        if (filterVal === '' || filterVal === null || filterVal === undefined) continue;

        if (key === 'isMember') {
          const expected = filterVal === 'true';
          if (m.isMember !== expected) return false;
          continue;
        }

        if (key === 'designation') {
          if (!String(m.designation || '').toLowerCase().includes(String(filterVal).toLowerCase())) return false;
          continue;
        }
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
  } = useTablePagination(filtered, 5);

  return (
    <>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>
        <div className={styles.headerActions}>
          {showAdd && onAdd ? (
            <button 
              type="button" 
              className={styles.btnAdd} 
              onClick={onAdd}
              style={{ background: primaryColor }}
            >
              <i className="bi bi-person-plus" aria-hidden /> Add New
            </button>
          ) : null}
          {onExport ? (
            <button
              type="button"
              className={styles.btnExport}
              onClick={onExport}
              disabled={exportDisabled || loading}
            >
              <i className="bi bi-printer" aria-hidden /> {exportLabel}
            </button>
          ) : null}
        </div>
      </div>

      {onSearchChange ? (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by name, designation or phone…"
              style={{
                flex: 1,
                maxWidth: 360,
                padding: '10px 14px',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                fontSize: 14,
              }}
            />
            <button
              type="button"
              ref={filterButtonRef}
              onClick={() => setShowFilterModal(true)}
              style={{
                padding: '10px 14px',
                border: activeFilters && Object.keys(activeFilters).length > 0 ? '2px solid #33598d' : '1px solid #e2e8f0',
                borderRadius: 8,
                background: activeFilters && Object.keys(activeFilters).length > 0 ? '#33598d' : '#fff',
                color: activeFilters && Object.keys(activeFilters).length > 0 ? '#fff' : '#64748b',
                cursor: 'pointer',
                fontSize: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
              title="Filter"
            >
              <i className="bi bi-funnel" />
              {activeFilters && Object.keys(activeFilters).length > 0 && <span style={{ fontSize: 10, background: '#fff', color: '#33598d', padding: '2px 6px', borderRadius: 10, fontWeight: 600 }}>•</span>}
            </button>
          </div>
        </div>
      ) : null}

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
                if (k === 'isMember') return (
                  <span key={k} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', color: '#334155', padding: '4px 10px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <strong>Type:</strong> {v === 'true' ? 'Church Member' : 'Non-Member'}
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
              <tr style={{ background: primaryColor }}>
                <th>Member/Not Member</th>
                <th>Minister Name</th>
                <th>Designation</th>
                <th style={{ textAlign: 'center' }}>View</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className={styles.empty}>
                    Loading…
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className={styles.empty}>
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                paginatedItems.map((m) => (
                  <tr key={m.id}>
                    <td className={styles.cellEllipsis}>{m.isMember ? 'Church Member' : 'Non-Member'}</td>
                    <td className={styles.cellEllipsis} style={{ fontWeight: 500 }} title={m.ministerName}>
                      {m.ministerName || '—'}
                    </td>
                    <td className={styles.cellEllipsis} title={m.designation || ''}>
                      {m.designation || '—'}
                    </td>
                    <td className={styles.colActions}>
                      <button type="button" className={styles.btnView} title="View" onClick={() => onView?.(m)}>
                        <img src='\images\view.png' />
                      </button>
                    </td>
                    <td className={styles.colActions}>
                      <span className={styles.actionGroup}>
                        <button
                          type="button"
                          className={styles.btnIconEdit}
                          title="Download Attendance"
                          onClick={() => onDownloadAttendance?.(m)}
                        >
                          <i className="bi bi-download" />
                        </button>
                        <button
                          type="button"
                          className={styles.btnIconEdit}
                          title="Edit"
                          onClick={() => onEdit?.(m)}
                        >
                       <img src='\images\edit.png' />
                        </button>
                        <button
                          type="button"
                          className={styles.btnIconDelete}
                          title="Delete"
                          onClick={() => onDelete?.(m.id)}
                        >
                          <img src='\images\delete.png' />
                        </button>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length > 0 ? (
          <div className={styles.footer}>
            <div className={styles.rowsSelect}>
              <span>Show</span>
              <select
                value={rowsPerPage}
                onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <span>Row</span>
            </div>

            <div className={styles.pagination}>
              <button
                type="button"
                className={styles.pageBtn}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                ‹
              </button>
              {getPageNumbers().map((p, i) =>
                p === '...' ? (
                  <span key={`dots-${i}`} className={styles.pageDots}>
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    className={`${styles.pageBtn} ${currentPage === p ? styles.active : ''}`}
                    onClick={() => setCurrentPage(p)}
                    style={currentPage === p ? { background: primaryColor, borderColor: primaryColor } : {}}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                type="button"
                className={styles.pageBtn}
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                ›
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* ── Custom Filter Modal ── */}
      {showFilterModal && (
        <div 
          className="modal-overlay" 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(4px)'
          }}
        >
          <div 
            className="modal" 
            style={{ 
              maxWidth: 480, 
              width: '100%', 
              background: 'white', 
              borderRadius: 12, 
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Header */}
            <div 
              style={{ 
                background: '#2D3E50', 
                padding: '16px 24px', 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                color: 'white',
                fontFamily: "'Inter', sans-serif"
              }}
            >
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Ministers Filter</h3>
              <button 
                type="button" 
                onClick={() => setShowFilterModal(false)} 
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: 'white', 
                  fontSize: 24, 
                  cursor: 'pointer',
                  padding: 0,
                  lineHeight: 1
                }}
              >
                ×
              </button>
            </div>

            {/* Body */}
            <div 
              style={{ 
                padding: '24px 24px 16px 24px', 
                maxHeight: 'calc(100vh - 200px)', 
                overflowY: 'auto',
                display: 'flex', 
                flexDirection: 'column',
                gap: '16px',
                fontFamily: "'Inter', sans-serif"
              }}
            >
              {/* Membership Status */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Membership Status</label>
                <select
                  value={tempFilters.isMember || ''}
                  onChange={(e) => setTempFilters(prev => ({ ...prev, isMember: e.target.value }))}
                  style={{ 
                    padding: '10px 16px', 
                    background: '#F1F5F9', 
                    border: '1px solid #E2E8F0', 
                    borderRadius: 8, 
                    fontSize: 14,
                    color: '#1E293B',
                    width: '100%',
                    outline: 'none',
                    height: 42
                  }}
                >
                  <option value="">All Statuses</option>
                  <option value="true">Church Member</option>
                  <option value="false">Non-Member</option>
                </select>
              </div>

              {/* Designation */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Designation</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="e.g. Senior Pastor"
                    value={tempFilters.designation || ''}
                    onChange={(e) => setTempFilters(prev => ({ ...prev, designation: e.target.value }))}
                    style={{ 
                      padding: '10px 12px 10px 40px', 
                      background: '#F1F5F9', 
                      border: '1px solid #E2E8F0', 
                      borderRadius: 8, 
                      fontSize: 14,
                      color: '#1E293B',
                      width: '100%',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div 
              style={{ 
                padding: '16px 24px 24px 24px', 
                display: 'flex', 
                justifyContent: 'flex-end', 
                gap: 12,
                background: 'white',
                borderBottomLeftRadius: 12,
                borderBottomRightRadius: 12,
                fontFamily: "'Inter', sans-serif"
              }}
            >
              <button 
                type="button"
                onClick={handleClearFilters}
                style={{
                  background: 'white',
                  border: '1.5px solid #2D3E50',
                  color: '#2D3E50',
                  fontWeight: 600,
                  fontSize: 14,
                  padding: '10px 20px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#F1F5F9'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'white'; }}
              >
                Reset
              </button>
              <button 
                type="button"
                onClick={() => setShowFilterModal(false)}
                style={{
                  background: 'white',
                  border: '1.5px solid #CBD5E1',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: 14,
                  padding: '10px 20px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#F8FAFC'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'white'; }}
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleApplyFilters}
                style={{
                  background: '#2D3E50',
                  border: 'none',
                  color: 'white',
                  fontWeight: 600,
                  fontSize: 14,
                  padding: '10px 24px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#1E293B'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#2D3E50'; }}
              >
                Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}