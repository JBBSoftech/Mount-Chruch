'use client';
import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import 'bootstrap-icons/font/bootstrap-icons.css';

export default function PendingMembersNotificationBell() {
  const { currentChurchId, user } = useAuth();
  const [pendingMembers, setPendingMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [previewData, setPreviewData] = useState({});
  const [previewLoading, setPreviewLoading] = useState({});
  const [actionLoading, setActionLoading] = useState({});
  const [successMessage, setSuccessMessage] = useState(null);

  // Fetch pending members
  const fetchPendingMembers = async () => {
    // Prevent multiple simultaneous requests
    if (fetchPendingMembers.isFetching) return;
    fetchPendingMembers.isFetching = true;
    
    try {
      setLoading(true);
      const res = await api.get('/members/pending-members/list');
      console.debug('Pending members retrieved:', res.data?.members?.length);
      setPendingMembers(res.data?.members || []);
    } catch (err) {
      console.error('Pending members fetch failed:', err.message);
      console.error('Error details:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
      setPendingMembers([]);
    } finally {
      setLoading(false);
      fetchPendingMembers.isFetching = false;
    }
  };

  // Fetch on mount and set up interval
  useEffect(() => {
    // Fetch immediately on mount
    fetchPendingMembers();
    
    // Set up auto-refresh interval (120 seconds - increased from 60s)
    const interval = setInterval(fetchPendingMembers, 120000);
    return () => clearInterval(interval);
  }, [currentChurchId]);

  // Handle preview
  const handlePreview = async (memberId) => {
    if (expandedId === memberId) {
      setExpandedId(null);
      return;
    }

    try {
      setPreviewLoading(prev => ({ ...prev, [memberId]: true }));
      console.debug('Member preview loading:', memberId);
      const res = await api.get(`/members/pending-members/${memberId}`);
      console.debug('Member preview loaded:', memberId);
      setPreviewData(prev => ({ ...prev, [memberId]: res.data }));
      setExpandedId(memberId);
    } catch (err) {
      console.error('Member preview fetch failed:', err.message);
      alert('Failed to load member details: ' + (err.response?.data?.message || err.message));
    } finally {
      setPreviewLoading(prev => ({ ...prev, [memberId]: false }));
    }
  };

  // Handle approve
  const handleApprove = async (memberId) => {
    if (!window.confirm('Approve this member registration?')) return;

    try {
      setActionLoading(prev => ({ ...prev, [memberId]: true }));
      console.debug('Member approval initiated:', memberId);
      await api.post(`/members/pending-members/${memberId}/approve`);
      setSuccessMessage('Member approved successfully and added to member table');
      setTimeout(() => setSuccessMessage(null), 3000);
      setExpandedId(null);
      fetchPendingMembers();
    } catch (err) {
      console.error('Member approval failed:', err.message);
      setSuccessMessage('Failed to approve member: ' + (err.response?.data?.message || err.message));
      setTimeout(() => setSuccessMessage(null), 3000);
    } finally {
      setActionLoading(prev => ({ ...prev, [memberId]: false }));
    }
  };

  // Handle decline
  const handleDecline = async (memberId) => {
    if (!window.confirm('Decline this member registration? This action cannot be undone.')) return;

    try {
      setActionLoading(prev => ({ ...prev, [memberId]: true }));
      console.debug('Member decline initiated:', memberId);
      await api.post(`/members/pending-members/${memberId}/decline`);
      setSuccessMessage('Member registration declined');
      setTimeout(() => setSuccessMessage(null), 3000);
      setExpandedId(null);
      fetchPendingMembers();
    } catch (err) {
      console.error('Member decline failed:', err.message);
      setSuccessMessage('Failed to decline member: ' + (err.response?.data?.message || err.message));
      setTimeout(() => setSuccessMessage(null), 3000);
    } finally {
      setActionLoading(prev => ({ ...prev, [memberId]: false }));
    }
  };

  // Don't show if no pending members
  if (pendingMembers.length === 0 && !showDropdown) {
    return null;
  }

  return (
    <div className="notification-container" style={{ position: 'relative' }}>
      <button
        className="notification-bell"
        aria-label="Pending Member Registrations"
        onClick={() => setShowDropdown(p => !p)}
        title="Pending Member Registrations"
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          position: 'relative',
          padding: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <i className="bi bi-clock-history" style={{ fontSize: '24px', color: '#ff6b6b' }}></i>
        {pendingMembers.length > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '0',
              right: '0',
              backgroundColor: '#dc3545',
              color: 'white',
              borderRadius: '50%',
              width: '20px',
              height: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: 'bold',
              border: '2px solid white',
            }}
          >
            {pendingMembers.length > 9 ? '9+' : pendingMembers.length}
          </span>
        )}
      </button>

      {showDropdown && (
        <div
          className="notification-dropdown"
          style={{
            position: 'absolute',
            top: '100%',
            right: '0',
            backgroundColor: 'white',
            border: '1px solid #ddd',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            width: '500px',
            maxHeight: '600px',
            overflowY: 'auto',
            zIndex: 1000,
            marginTop: '8px',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid #eee',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: '#f9f9f9',
              fontWeight: '600',
              color: '#333',
            }}
          >
            <div>Pending Member Registrations ({pendingMembers.length})</div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={() => fetchPendingMembers()}
                disabled={loading}
                title="Refresh"
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '16px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  color: '#666',
                  padding: '4px',
                  opacity: loading ? 0.6 : 1,
                }}
              >
                <i className="bi bi-arrow-clockwise"></i>
              </button>
              <button
                onClick={() => setShowDropdown(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '20px',
                  cursor: 'pointer',
                  color: '#999',
                }}
              >
                ×
              </button>
            </div>
          </div>

          {/* Success Message */}
          {successMessage && (
            <div
              style={{
                padding: '12px 16px',
                backgroundColor: successMessage.includes('Failed') ? '#fee2e2' : '#dcfce7',
                color: successMessage.includes('Failed') ? '#dc2626' : '#16a34a',
                borderBottom: '1px solid #eee',
                fontSize: '13px',
                textAlign: 'center',
              }}
            >
              {successMessage}
            </div>
          )}

          {/* Content */}
          {loading ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
              Loading pending members...
            </div>
          ) : pendingMembers.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
              No pending member registrations
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
              {pendingMembers.map((member) => {
                const isExpanded = expandedId === member.id;
                const data = previewData[member.id];
                const isLoading = previewLoading[member.id];
                const isActioning = actionLoading[member.id];

                return (
                  <div
                    key={member.id}
                    style={{
                      borderBottom: '1px solid #eee',
                      padding: '12px 16px',
                      backgroundColor: isExpanded ? '#f0f8ff' : 'white',
                      transition: 'background-color 0.2s',
                    }}
                  >
                    {/* Member Header */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        marginBottom: isExpanded ? '12px' : '0',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ margin: '0 0 2px 0', fontWeight: '500', color: '#333', fontSize: '14px' }}>
                          {member.firstName} {member.lastName}
                        </p>
                        <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
                          {member.relationship} • {new Date(member.submittedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handlePreview(member.id)}
                          disabled={isActioning}
                          style={{
                            padding: '4px 10px',
                            backgroundColor: isExpanded ? '#0c5460' : '#17a2b8',
                            color: 'white',
                            border: 'none',
                            borderRadius: '3px',
                            cursor: isActioning ? 'not-allowed' : 'pointer',
                            fontSize: '11px',
                            fontWeight: '500',
                            opacity: isActioning ? 0.6 : 1,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <i className={`bi ${isExpanded ? 'bi-chevron-up' : 'bi-eye'}`} style={{ marginRight: '3px' }}></i>
                          {isExpanded ? 'Hide' : 'Preview'}
                        </button>
                        <button
                          onClick={() => handleApprove(member.id)}
                          disabled={isActioning}
                          style={{
                            padding: '4px 10px',
                            backgroundColor: '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '3px',
                            cursor: isActioning ? 'not-allowed' : 'pointer',
                            fontSize: '11px',
                            fontWeight: '500',
                            opacity: isActioning ? 0.6 : 1,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <i className="bi bi-check-circle" style={{ marginRight: '3px' }}></i>
                          Approve
                        </button>
                        <button
                          onClick={() => handleDecline(member.id)}
                          disabled={isActioning}
                          style={{
                            padding: '4px 10px',
                            backgroundColor: '#dc3545',
                            color: 'white',
                            border: 'none',
                            borderRadius: '3px',
                            cursor: isActioning ? 'not-allowed' : 'pointer',
                            fontSize: '11px',
                            fontWeight: '500',
                            opacity: isActioning ? 0.6 : 1,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <i className="bi bi-x-circle" style={{ marginRight: '3px' }}></i>
                          Decline
                        </button>
                      </div>
                    </div>

                    {/* Expanded Preview */}
                    {isExpanded && (
                      <div
                        style={{
                          marginTop: '12px',
                          paddingTop: '12px',
                          borderTop: '1px solid #ddd',
                          fontSize: '12px',
                        }}
                      >
                        {isLoading ? (
                          <p style={{ textAlign: 'center', color: '#666' }}>Loading form data...</p>
                        ) : data ? (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            {/* Personal Info */}
                            <div>
                              <h6 style={{ margin: '0 0 6px 0', color: '#333', fontWeight: '600', fontSize: '11px' }}>
                                Personal
                              </h6>
                              {data.gender && <p style={{ margin: '2px 0' }}><strong>Gender:</strong> {data.gender}</p>}
                              {data.status && <p style={{ margin: '2px 0' }}><strong>Status:</strong> {data.status}</p>}
                              {data.dob && <p style={{ margin: '2px 0' }}><strong>DOB:</strong> {new Date(data.dob).toLocaleDateString()}</p>}
                            </div>

                            {/* Contact Info */}
                            <div>
                              <h6 style={{ margin: '0 0 6px 0', color: '#333', fontWeight: '600', fontSize: '11px' }}>
                                Contact
                              </h6>
                              {data.contactNo && <p style={{ margin: '2px 0' }}><strong>Phone:</strong> {data.contactNo}</p>}
                              {data.whatsappNo && <p style={{ margin: '2px 0' }}><strong>WhatsApp:</strong> {data.whatsappNo}</p>}
                            </div>

                            {/* Address Info */}
                            {(data.area || data.street) && (
                              <div>
                                <h6 style={{ margin: '0 0 6px 0', color: '#333', fontWeight: '600', fontSize: '11px' }}>
                                  Address
                                </h6>
                                {data.area && <p style={{ margin: '2px 0' }}><strong>Area:</strong> {data.area}</p>}
                                {data.street && <p style={{ margin: '2px 0' }}><strong>Street:</strong> {data.street}</p>}
                              </div>
                            )}

                            {/* Occupation Info */}
                            {data.occupation && (
                              <div>
                                <h6 style={{ margin: '0 0 6px 0', color: '#333', fontWeight: '600', fontSize: '11px' }}>
                                  Occupation
                                </h6>
                                {data.occupation && <p style={{ margin: '2px 0' }}><strong>Type:</strong> {data.occupation}</p>}
                                {data.companyName && <p style={{ margin: '2px 0' }}><strong>Company:</strong> {data.companyName}</p>}
                              </div>
                            )}

                            {/* Education Info */}
                            {data.educationType && (
                              <div>
                                <h6 style={{ margin: '0 0 6px 0', color: '#333', fontWeight: '600', fontSize: '11px' }}>
                                  Education
                                </h6>
                                {data.educationType && <p style={{ margin: '2px 0' }}><strong>Type:</strong> {data.educationType}</p>}
                                {data.currentLevel && <p style={{ margin: '2px 0' }}><strong>Level:</strong> {data.currentLevel}</p>}
                              </div>
                            )}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}