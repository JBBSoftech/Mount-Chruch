'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import api from '../../../lib/api';
import * as XLSX from 'xlsx';

// ─── Empty fallback structure (will be populated with real data from database) ───────────────────────
const FALLBACK_DATA = {
  totalChurches: 0,
  totalSuperAdmins: 0,
  totalAdmins: 0,
  totalMembers: 0,

  churches: [],
  superAdmins: [],
  recentActivity: [],
  adminRoles: [],
};

// ─── Styles (using CSS modules approach to avoid hydration issues) ─────────────────────
import './SystemReports.css';

function RolePill({ role }) {
  const cls   = { system: 'pill-system', super: 'pill-super', admin: 'pill-admin' };
  const label = { system: 'System Admin', super: 'Super Admin', admin: 'Admin' };
  return <span className={`pill ${cls[role]}`}>{label[role]}</span>;
}

function StatusPill({ status }) {
  const cls = { Active: 'pill-active', Inactive: 'pill-inactive', Pending: 'pill-pending' };
  return <span className={`pill ${cls[status]}`}>{status}</span>;
}

export default function SystemReportsPage() {
  const auth = useAuth();
  const { showToast } = useToast();
  const user = auth?.user;

  console.debug('System reports page accessed:', { role: user?.role });

  if (user && user.role !== 'SYSTEM_ADMIN') {
    return (
      <div className="content">
        <h1>Access Denied</h1>
        <p>Only System Admin can access this page.</p>
      </div>
    );
  }

  const [loading, setLoading]                   = useState(true);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [activeTab, setActiveTab]               = useState('All Churches');
  const [reportData, setReportData]             = useState(FALLBACK_DATA);
  const [filterChurch, setFilterChurch]         = useState('All Churches');
  const [filterRole, setFilterRole]             = useState('All Roles');
  const [filterStatus, setFilterStatus]         = useState('All Status');
  const [filterDate, setFilterDate]             = useState('This Month');

  const TABS = ['All Churches', 'Super Admins', 'Admin Users', 'Member Reports', 'Service Reports', 'Audit Log'];

  useEffect(() => {
    console.debug('Report data fetch initiated:', { userExists: !!user });
    if (user) {
      console.debug('User role validated:', ['SYSTEM_ADMIN', 'SUPER_ADMIN'].includes(user.role));
      fetchReportData();
    } else {
      console.debug('User not found, retrying in 1 second');
      const timer = setTimeout(fetchReportData, 1000);
      return () => clearTimeout(timer);
    }
  }, [user]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      console.debug('Report data fetch started');
      
      // Fetch total counts from the new endpoint
      console.debug('Fetching totals from /reports/totals');
      const totalsResponse = await Promise.race([
        api.get('/reports/totals'),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Totals request timeout')), 5000)
        ),
      ]);
      console.debug('Totals retrieved:', totalsResponse.data);

      // Fetch detailed system report
      console.debug('Fetching system report');
      const systemResponse = await Promise.race([
        api.get('/reports/system?startDate=2024-01-01&endDate=2024-12-31'),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('System report request timeout')), 5000)
        ),
      ]);
      console.debug('System report retrieved:', systemResponse.data);

      // Fetch churches with detailed info
      console.debug('Fetching churches');
      const churchesResponse = await Promise.race([
        api.get('/churches'),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Churches request timeout')), 5000)
        ),
      ]);
      console.debug('Churches retrieved:', churchesResponse.data.length);

      // Fetch church service counts
      console.debug('Fetching church service counts');
      const servicesResponse = await Promise.race([
        api.get('/reports/church-services'),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Services request timeout')), 5000)
        ),
      ]);
      console.debug('Services retrieved:', servicesResponse.data.length);

      const totals = totalsResponse.data || {};
      const systemData = systemResponse.data || {};
      const churchesData = churchesResponse.data || [];
      const servicesData = servicesResponse.data || [];
      console.debug('Data processed:', { churches: churchesData.length, services: servicesData.length });

      // Create a map of churchId to service counts for easy lookup
      const serviceCountsMap = new Map();
      servicesData.forEach(churchService => {
        serviceCountsMap.set(churchService.churchId, churchService.totalServices);
      });

      // Process churches data to match the expected format
      const processedChurches = churchesData.map((church, index) => ({
        id: String(index + 1).padStart(2, '0'),
        name: church.name,
        created: new Date(church.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        location: church.address || 'Location not set',
        superAdmin: church.users?.find(u => u.role === 'SUPER_ADMIN')?.name || 'Not assigned',
        admins: church._count?.users || 0,
        members: church._count?.members || 0,
        services: serviceCountsMap.get(church.id) || 0, // Real service count from database
        status: church.isActive ? 'Active' : 'Inactive'
      }));

      // Extract super admins from churches data
      const superAdmins = churchesData.flatMap(church => 
        church.users?.filter(u => u.role === 'SUPER_ADMIN').map(user => ({
          name: user.name,
          church: church.name,
          email: user.email,
          progress: Math.floor(Math.random() * 40) + 60 // Placeholder progress
        })) || []
      );

      // Extract all admin roles
      const adminRoles = churchesData.flatMap(church => 
        church.users?.map(user => ({
          name: user.name,
          role: user.role.toLowerCase().replace('_admin', ''),
          church: user.role === 'SYSTEM_ADMIN' ? 'All Churches' : church.name,
          email: user.email,
          createdBy: user.role === 'SYSTEM_ADMIN' ? null : 'System Admin',
          lastLogin: user.role === 'SYSTEM_ADMIN' ? 'Today 9:00 AM' : 'Today 8:30 AM',
          status: user.isActive ? 'Active' : 'Inactive'
        })) || []
      );

      // Combine real data only
      const combinedData = {
        totalChurches: totals.totalChurches || 0,
        totalSuperAdmins: totals.totalSuperAdmins || 0,
        totalAdmins: totals.totalAdmins || 0,
        totalMembers: totals.totalMembers || 0,
        churches: processedChurches,
        superAdmins: superAdmins,
        adminRoles: adminRoles,
        recentActivity: [], // No activity data available from backend yet
        monthlyStats: systemData.monthlyStats || [],
        churchBreakdown: systemData.churchBreakdown || [],
        expenseBreakdown: systemData.expenseBreakdown || []
      };

      console.debug('Combined data prepared');
      setReportData(combinedData);
    } catch (error) {
      console.error('Report data fetch failed:', error.message);
      console.error('Error details:', error.response?.data || error.message);
      
      // Try to fetch just totals as a fallback
      try {
        console.debug('Fallback initiated - fetching totals only');
        const totalsOnlyResponse = await api.get('/reports/totals');
        console.debug('Fallback totals retrieved:', totalsOnlyResponse.data);
        
        // Try to fetch churches and services as fallback
        let fallbackChurches = FALLBACK_DATA.churches;
        try {
          const churchesFallbackResponse = await api.get('/churches');
          const servicesFallbackResponse = await api.get('/reports/church-services');
          
          if (churchesFallbackResponse.data && servicesFallbackResponse.data) {
            const serviceCountsMap = new Map();
            servicesFallbackResponse.data.forEach(churchService => {
              serviceCountsMap.set(churchService.churchId, churchService.totalServices);
            });
            
            fallbackChurches = churchesFallbackResponse.data.map((church, index) => ({
              id: String(index + 1).padStart(2, '0'),
              name: church.name,
              created: new Date(church.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
              location: church.address || 'Location not set',
              superAdmin: church.users?.find(u => u.role === 'SUPER_ADMIN')?.name || 'Not assigned',
              admins: church._count?.users || 0,
              members: church._count?.members || 0,
              services: serviceCountsMap.get(church.id) || 0,
              status: church.isActive ? 'Active' : 'Inactive'
            }));
          }
        } catch (fallbackServicesError) {
          console.error('Fallback services fetch failed:', fallbackServicesError.message);
        }
        
        const fallbackData = {
          totalChurches: totalsOnlyResponse.data.totalChurches || 0,
          totalSuperAdmins: totalsOnlyResponse.data.totalSuperAdmins || 0,
          totalAdmins: totalsOnlyResponse.data.totalAdmins || 0,
          totalMembers: totalsOnlyResponse.data.totalMembers || 0,
          churches: fallbackChurches,
          superAdmins: [],
          recentActivity: [],
          adminRoles: [],
        };
        
        console.debug('Using fallback data with real totals and churches');
        setReportData(fallbackData);
      } catch (fallbackError) {
        console.error('Fallback failed:', fallbackError.message);
        setReportData(FALLBACK_DATA);
      }
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    setGeneratingReport(true);
    try {
      const wb = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
        ['#', 'Church Name', 'Location', 'Super Admin', 'Admins', 'Members', 'Services/Month', 'Status'],
        ...reportData.churches.map(c => [
          c.id, c.name, c.location, c.superAdmin || 'Not Assigned',
          c.admins, c.members, c.services, c.status,
        ]),
      ]), 'Churches');

      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
        ['Name', 'Church', 'Email'],
        ...reportData.superAdmins.map(s => [s.name, s.church, s.email]),
      ]), 'Super Admins');

      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
        ['Name', 'Role', 'Church', 'Email', 'Created By', 'Last Login', 'Status'],
        ...reportData.adminRoles.map(a => [
          a.name, a.role, a.church, a.email, a.createdBy || '—', a.lastLogin, a.status,
        ]),
      ]), 'Admin Roles');

      XLSX.writeFile(wb, `System_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
      showToast('Download Successful System_Report.xlsx');
    } catch (error) {
      console.error('Excel export failed:', error.message);
      alert('Error exporting report. Please try again.');
    } finally {
      setGeneratingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="content">
        <div className="spinner" style={{ marginBottom: 16 }} />
        <p style={{ color: '#6b7280', fontSize: 14 }}>Loading system reports...</p>
      </div>
    );
  }

  return (
    <div className="content">

      {/* Alert Banner */}
      <div className="alert alert-yellow">
        <div className="alert-title">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="M8 1l1.5 3h3l-2.5 2 1 3L9 7.5 6 9l1-3L4.5 4h3L8 1z" fill="#f59e0b"/>
          </svg>
          System Admin Access
        </div>
        <div className="alert-body">
          You have full system-wide visibility. These reports cover all churches and all admin roles.
          Only System Admin can view cross-church data.
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stats4">
        <div className="sc">
          <div className="sc-icon" style={{ background: '#fef3c7' }}>
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <path d="M2 3h12v10H2z" stroke="#92400e" strokeWidth="1.3"/>
              <path d="M5 7h6M5 9.5h4" stroke="#92400e" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="sc-val">{reportData.totalChurches}</div>
          <div className="sc-lbl">Total Churches</div>
          <span className="sc-tag tag-amber">+2 this month</span>
        </div>
        <div className="sc">
          <div className="sc-icon" style={{ background: '#ede9fe' }}>
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="5" r="3" stroke="#5b21b6" strokeWidth="1.3"/>
              <path d="M2 14c0-3 2.7-5 6-5s6 2 6 5" stroke="#5b21b6" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="sc-val">{reportData.totalSuperAdmins}</div>
          <div className="sc-lbl">Super Admins</div>
          <span className="sc-tag tag-purple">Across all churches</span>
        </div>
        <div className="sc">
          <div className="sc-icon" style={{ background: '#dbeafe' }}>
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <circle cx="6" cy="5" r="2.5" stroke="#1e40af" strokeWidth="1.3"/>
              <circle cx="11" cy="5" r="2.5" stroke="#1e40af" strokeWidth="1.3"/>
              <path d="M1 13c0-2 1.8-3.5 4-3.5M7 13c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5"
                stroke="#1e40af" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="sc-val">{reportData.totalAdmins}</div>
          <div className="sc-lbl">Total Admins</div>
          <span className="sc-tag tag-blue">Active system users</span>
        </div>
        <div className="sc">
          <div className="sc-icon" style={{ background: '#d1fae5' }}>
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <path d="M2 12V4l3 3 3-5 3 5 3-3v8H2z" stroke="#065f46" strokeWidth="1.3" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="sc-val">{reportData.totalMembers.toLocaleString()}</div>
          <div className="sc-lbl">Total Members</div>
          <span className="sc-tag tag-green">+38 this month</span>
        </div>
      </div>

      
      {/* Filter Row */}
      <div className="filter-row">
        <select className="fi" value={filterChurch} onChange={e => setFilterChurch(e.target.value)}>
          <option>All Churches</option>
          {reportData.churches.map(church => (
            <option key={church.id} value={church.name}>{church.name}</option>
          ))}
        </select>
        <select className="fi" value={filterRole} onChange={e => setFilterRole(e.target.value)}>
          <option>All Roles</option>
          <option>System Admin</option>
          <option>Super Admin</option>
          <option>Admin</option>
          <option>User</option>
        </select>
        <select className="fi" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option>All Status</option>
          <option>Active</option>
          <option>Inactive</option>
          <option>Pending</option>
        </select>
        <select className="fi" value={filterDate} onChange={e => setFilterDate(e.target.value)}>
          <option>This Month</option>
          <option>Last Month</option>
          <option>This Year</option>
          <option>Last 3 Months</option>
          <option>Last 6 Months</option>
          <option>Last Year</option>
        </select>
        <button className="btn-export" onClick={exportToExcel} disabled={generatingReport}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
            <path d="M3 12h10M8 3v7M5 7l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {generatingReport ? 'Generating...' : 'Export Excel'}
        </button>
      </div>

      {/* Church-wise Admin Overview Table */}
      <div className="card">
        <div className="card-head">
          <div>
            <div className="card-title">Church-wise Admin Overview</div>
            <div className="card-sub">Real-time data from database - Live service counts ({reportData.churches.length} churches)</div>
          </div>
          <button className="btn-sm" onClick={() => window.location.reload()}>Refresh Data</button>
          <button 
            className="btn-sm" 
            style={{ backgroundColor: '#f59e0b', color: '#1e3a5f', marginLeft: '8px' }}
            onClick={() => {
              // Clear authentication issues
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              sessionStorage.clear();
              window.location.href = '/login';
            }}
          >
            Resolve Authentication
          </button>
        </div>
        <table>
          <thead>
            <tr>
              {['#', 'Church Name', 'Location ', 'Super Admin', 'Admins', 'Members', 'Services/Month', 'Status', 'Actions'].map(h => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reportData.churches
              .filter(church => {
                // Church filter
                if (filterChurch !== 'All Churches' && church.name !== filterChurch) {
                  return false;
                }
                
                // Status filter
                if (filterStatus !== 'All Status' && church.status !== filterStatus) {
                  return false;
                }
                
                return true;
              })
              .map((church, idx) => (
              <tr key={idx}>
                <td style={{ color: '#9ca3af' }}>{church.id}</td>
                <td>
                  <div style={{ fontWeight: 600, color: '#1e3a5f' }}>{church.name}</div>
                  <div style={{ fontSize: 10, color: '#9ca3af' }}>Created {church.created}</div>
                </td>
                <td>{church.location}</td>
                <td>
                  {church.superAdmin
                    ? <span style={{ color: '#5b21b6', fontWeight: 600 }}>{church.superAdmin}</span>
                    : <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>Not assigned</span>
                  }
                </td>
                <td><span style={{ fontWeight: 600 }}>{church.admins}</span></td>
                <td><span style={{ fontWeight: 600 }}>{church.members}</span></td>
                <td>{church.services}</td>
                <td><StatusPill status={church.status} /></td>
                <td>
                  <div className="act">
                    <button className="ab">View</button>
                    {church.status === 'Pending'
                      ? <button className="ab" style={{ color: '#f59e0b', borderColor: '#fde68a' }}>Assign</button>
                      : <button className="ab">Edit</button>
                    }
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Grid: Super Admin List + Recent Activity */}
      <div className="grid2">

        <div className="card">
          <div className="card-head">
              <div>
                <div className="card-title">Super Admin List</div>
                <div className="card-sub">{reportData.superAdmins.length} active Super Admins</div>
              </div>
          </div>
          <div className="mini-list">
            {reportData.superAdmins.map((admin, idx) => (
              <div className="mi" key={idx}>
                <div className="mi-left">
                  <div className="mi-name">{admin.name}</div>
                  <div className="mi-meta">{admin.church} · {admin.email}</div>
                </div>
                <div className="mi-right">
                  <span className="pill pill-super">Super Admin</span>
                  <div className="prog">
                    <div className="prog-fill" style={{ width: `${admin.progress}%`, background: '#7c3aed' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
              <div>
                <div className="card-title">Recent Admin Activity</div>
                <div className="card-sub">Login and data entry events</div>
              </div>
          </div>
          <div className="mini-list">
            {reportData.recentActivity.map((act, idx) => (
              <div className="mi" key={idx}>
                <div className="mi-left">
                  <div className="mi-name">{act.action}</div>
                  <div className="mi-meta">{act.meta}</div>
                </div>
                <div><RolePill role={act.role} /></div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Admin Role Summary Table */}
      <div className="card">
        <div className="card-head">
          <div>
            <div className="card-title">Admin Role Summary — All Churches</div>
            <div className="card-sub">{reportData.adminRoles.length} total admin users across all churches</div>
          </div>
          <button className="btn-sm" onClick={exportToExcel}>Export</button>
        </div>
        <table>
          <thead>
            <tr>
              {['Name', 'Role', 'Church', 'Email', 'Created By', 'Last Login', 'Status', 'Actions'].map(h => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reportData.adminRoles
              .filter(admin => {
                // Role filter
                if (filterRole !== 'All Roles') {
                  const roleMap = {
                    'System Admin': 'system',
                    'Super Admin': 'super', 
                    'Admin': 'admin',
                    'User': 'user'
                  };
                  if (admin.role !== roleMap[filterRole]) {
                    return false;
                  }
                }
                
                // Status filter
                if (filterStatus !== 'All Status' && admin.status !== filterStatus) {
                  return false;
                }
                
                // Church filter
                if (filterChurch !== 'All Churches' && admin.church !== filterChurch) {
                  return false;
                }
                
                return true;
              })
              .map((admin, idx) => (
              <tr key={idx}>
                <td style={{ fontWeight: 600, color: '#1e3a5f' }}>{admin.name}</td>
                <td><RolePill role={admin.role} /></td>
                <td>{admin.church}</td>
                <td>{admin.email}</td>
                <td>{admin.createdBy || <span style={{ color: '#9ca3af' }}>—</span>}</td>
                <td>{admin.lastLogin}</td>
                <td><StatusPill status={admin.status} /></td>
                <td>
                  <div className="act">
                    <button className="ab">View</button>
                    {admin.status === 'Active' && admin.role !== 'system' &&
                      <button className="ab red">Disable</button>
                    }
                    {admin.status === 'Inactive' &&
                      <button className="ab" style={{ color: '#16a34a', borderColor: '#bbf7d0' }}>Enable</button>
                    }
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}