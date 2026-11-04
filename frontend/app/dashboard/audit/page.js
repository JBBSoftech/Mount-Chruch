'use client';
import { useState, useEffect } from 'react';
import api from '../../../lib/api';
import DatePicker from '../../../components/DatePicker';
import { usePageSearch, normalizeSearchQuery } from '../../../hooks/usePageSearch';
import { useTablePagination } from '../../../hooks/useTablePagination';
import dtStyles from '../../../styles/dataTable.module.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

const getTodayDDMMYYYY = () => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

export default function AuditPage() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTodayDDMMYYYY());
  const [adminFilter, setAdminFilter] = useState('all');
  const [adminOptions, setAdminOptions] = useState([]);
  const search = usePageSearch();
  const [showFiltersCard, setShowFiltersCard] = useState(true);

  useEffect(() => {
    const handleFilterClick = () => setShowFiltersCard(prev => !prev);
    window.addEventListener('triggerHeaderFilterClick', handleFilterClick);
    return () => window.removeEventListener('triggerHeaderFilterClick', handleFilterClick);
  }, []);

  const matchesAuditSearch = (log) => {
    const q = normalizeSearchQuery(search);
    if (!q) return true;
    const haystack = [log?.adminName, log?.work, log?.from, log?.action, log?.entityType, log?.entityId]
      .filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(q);
  };

  const filteredAuditLogs = auditLogs.filter((log) => {
    const matchesAdmin = adminFilter === 'all' || log.adminId === adminFilter;
    return matchesAdmin && matchesAuditSearch(log);
  });

  const {
    rowsPerPage,
    currentPage,
    setCurrentPage,
    totalPages,
    paginatedItems,
    getPageNumbers,
    onRowsPerPageChange,
  } = useTablePagination(filteredAuditLogs, 5);

  useEffect(() => { fetchAuditLogs(); }, [selectedDate, adminFilter]);
  useEffect(() => { fetchAdmins(); }, []);

  const fetchAdmins = async () => {
    try {
      const response = await api.get('/audit/admins');
      setAdminOptions(response.data || []);
    } catch (err) {
      setAdminOptions([]);
    }
  };

  const fetchAuditLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedDate) params.append('date', selectedDate);
      if (adminFilter !== 'all') params.append('adminId', adminFilter);
      const response = await api.get(`/audit?${params.toString()}`);
      setAuditLogs(response.data || []);
    } catch (err) {
      setError('Failed to fetch audit logs. Please check if the backend is running.');
      setAuditLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    const d = new Date(timestamp);
    return d.toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true,
      timeZone: undefined
    });
  };

  const getActionText = (log) => {
    const work = log?.work ? String(log.work) : '';
    const from = log?.from ? String(log.from) : '';
    if (work && from) return from;
    if (work) return work;
    if (from) return from;
    return log?.action || '—';
  };


  return (
    <div className={dtStyles.wrapper}>

      {/* Header */}
      <div className={dtStyles.header}>
        <div>
          <h1 className={dtStyles.title}>Audit</h1>
          <p className={dtStyles.subtitle}>Track and view all admin activities and changes</p>
        </div>
      </div>

      {/* Alert */}
      {error && (
        <div className={`${dtStyles.alert} ${dtStyles.alertDanger}`}>{error}</div>
      )}

      {/* Filters Card */}
      {showFiltersCard && (
        <div className={dtStyles.card} style={{ marginBottom: 16 }}>
          <div style={{ padding: '20px', display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            {/* Date */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>DATE</label>
              <DatePicker
                value={selectedDate}
                onChange={setSelectedDate}
                max={getTodayDDMMYYYY()}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '10px 14px',
                  fontSize: 14,
                  width: 200
                }}
              />
            </div>

            {/* Admin */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>ADMIN</label>
              <select
                value={adminFilter}
                onChange={(e) => setAdminFilter(e.target.value)}
                style={{
                  padding: '6px 14px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  fontSize: 14,
                  color: '#1E293B',
                  width: 200,
                  outline: 'none'
                }}
              >
                <option value="all">All Admins</option>
                {adminOptions.map((admin) => (
                  <option key={admin.id} value={admin.id}>{admin.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Table Card */}
      <div className={dtStyles.card}>
        <div className={dtStyles.tableWrap}>
          <table className={dtStyles.table}>
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Admin Name</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className={dtStyles.empty}>Loading…</td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={3} className={dtStyles.empty}>
                    No audit logs found for the selected criteria.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((log) => (
                  <tr key={log.id}>
                    <td className={dtStyles.cellEllipsis} title={log.timestamp ? formatDate(log.timestamp) : ''}>
                      {log.timestamp ? formatDate(log.timestamp) : '—'}
                    </td>
                    <td className={dtStyles.cellEllipsis} title={log.adminName || ''}>
                      {log.adminName || '—'}
                    </td>
                    <td className={`${dtStyles.cellEllipsis} ${dtStyles.cellCenter}`} title={getActionText(log)}>
                      {getActionText(log)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer: rows-per-page + pagination */}
        {!loading && filteredAuditLogs.length > 0 && (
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
    </div>
  );
}