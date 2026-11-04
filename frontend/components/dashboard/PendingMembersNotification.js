'use client';
import { useEffect, useState } from 'react';
import api from '../../lib/api';
import styles from '../../styles/admin.module.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

export default function PendingMembersNotification() {
  const [pendingMembers, setPendingMembers] = useState([]);
  const [loading, setLoading] = useState(true);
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
      setPendingMembers(res.data?.members || []);
    } catch (err) {
      console.error('Failed to fetch pending members:', err);
      setPendingMembers([]);
    } finally {
      setLoading(false);
      fetchPendingMembers.isFetching = false;
    }
  };

  useEffect(() => {
    fetchPendingMembers();
    const interval = setInterval(fetchPendingMembers, 120000); // Refresh every 120 seconds (increased from 60s)
    return () => clearInterval(interval);
  }, []);

  // Handle preview
  const handlePreview = async (memberId) => {
    if (expandedId === memberId) {
      setExpandedId(null);
      return;
    }

    try {
      setPreviewLoading(prev => ({ ...prev, [memberId]: true }));
      const res = await api.get(`/members/pending-members/${memberId}`);
      setPreviewData(prev => ({ ...prev, [memberId]: res.data }));
      setExpandedId(memberId);
    } catch (err) {
      console.error('Failed to fetch member details:', err);
      alert('Failed to load member details');
    } finally {
      setPreviewLoading(prev => ({ ...prev, [memberId]: false }));
    }
  };

  // Handle approve
  const handleApprove = async (memberId) => {
    if (!window.confirm('Approve this member registration?')) return;

    try {
      setActionLoading(prev => ({ ...prev, [memberId]: true }));
      await api.post(`/members/pending-members/${memberId}/approve`);
      setSuccessMessage('Member approved successfully and added to member table');
      setTimeout(() => setSuccessMessage(null), 3000);
      setExpandedId(null);
      fetchPendingMembers();
    } catch (err) {
      console.error('Failed to approve member:', err);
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
      await api.post(`/members/pending-members/${memberId}/decline`);
      setSuccessMessage('Member registration declined');
      setTimeout(() => setSuccessMessage(null), 3000);
      setExpandedId(null);
      fetchPendingMembers();
    } catch (err) {
      console.error('Failed to decline member:', err);
      setSuccessMessage('Failed to decline member: ' + (err.response?.data?.message || err.message));
      setTimeout(() => setSuccessMessage(null), 3000);
    } finally {
      setActionLoading(prev => ({ ...prev, [memberId]: false }));
    }
  };

  // If no pending members, don't show anything
  if (!loading && pendingMembers.length === 0) {
    return null;
  }

  return (
    <>
      {/* Pending Members Notification Panel */}
      <div className={styles.notificationPanel} style={{
        backgroundColor: '#fff3cd',
        border: '2px solid #ffc107',
        borderRadius: '8px',
        padding: '20px',
        marginBottom: '24px',
        boxShadow: '0 2px 8px rgba(255, 193, 7, 0.2)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
          <i className="bi bi-clock-history" style={{
            fontSize: '24px',
            color: '#ff6b6b',
            marginRight: '12px',
          }}></i>
          <div>
            <h3 style={{
              margin: 0,
              color: '#333',
              fontSize: '18px',
              fontWeight: '600',
            }}>
              Pending Member Registrations
            </h3>
            <p style={{
              margin: '4px 0 0 0',
              color: '#666',
              fontSize: '14px',
            }}>
              {loading ? 'Loading...' : `${pendingMembers.length} pending approval${pendingMembers.length !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: successMessage.includes('Failed') ? '#fee2e2' : '#dcfce7',
              color: successMessage.includes('Failed') ? '#dc2626' : '#16a34a',
              borderRadius: '6px',
              marginBottom: '16px',
              fontSize: '13px',
              textAlign: 'center',
            }}
          >
            {successMessage}
          </div>
        )}

        {loading ? (
          <p style={{ textAlign: 'center', color: '#666' }}>Loading pending members...</p>
        ) : pendingMembers.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {pendingMembers.map((member) => {
              const isExpanded = expandedId === member.id;
              const data = previewData[member.id];
              const isLoading = previewLoading[member.id];
              const isActioning = actionLoading[member.id];

              return (
                <div
                  key={member.id}
                  style={{
                    backgroundColor: '#fff',
                    border: isExpanded ? '2px solid #17a2b8' : '1px solid #ddd',
                    borderRadius: '6px',
                    padding: '16px',
                    transition: 'all 0.3s ease',
                  }}
                >
                  {/* Header with member info and action buttons */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: '0 0 4px 0', fontWeight: '500', color: '#333' }}>
                        {member.firstName} {member.lastName}
                      </p>
                      <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
                        {member.relationship} • Submitted {new Date(member.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div style={{
                      display: 'flex',
                      gap: '8px',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                    }}>
                      <button
                        onClick={() => handlePreview(member.id)}
                        disabled={isActioning}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: isExpanded ? '#0c5460' : '#17a2b8',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: isActioning ? 'not-allowed' : 'pointer',
                          fontSize: '12px',
                          fontWeight: '500',
                          opacity: isActioning ? 0.6 : 1,
                          transition: 'background-color 0.2s',
                        }}
                      >
                        <i className={`bi ${isExpanded ? 'bi-chevron-up' : 'bi-eye'}`} style={{ marginRight: '4px' }}></i>
                        {isExpanded ? 'Hide' : 'Preview'}
                      </button>
                      <button
                        onClick={() => handleApprove(member.id)}
                        disabled={isActioning}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: '#28a745',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: isActioning ? 'not-allowed' : 'pointer',
                          fontSize: '12px',
                          fontWeight: '500',
                          opacity: isActioning ? 0.6 : 1,
                        }}
                      >
                        <i className="bi bi-check-circle" style={{ marginRight: '4px' }}></i>
                        Approve
                      </button>
                      <button
                        onClick={() => handleDecline(member.id)}
                        disabled={isActioning}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: '#dc3545',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: isActioning ? 'not-allowed' : 'pointer',
                          fontSize: '12px',
                          fontWeight: '500',
                          opacity: isActioning ? 0.6 : 1,
                        }}
                      >
                        <i className="bi bi-x-circle" style={{ marginRight: '4px' }}></i>
                        Decline
                      </button>
                    </div>
                  </div>

                  {/* Expanded Preview Section */}
                  {isExpanded && (
                    <div style={{
                      marginTop: '16px',
                      paddingTop: '16px',
                      borderTop: '1px solid #ddd',
                    }}>
                      {isLoading ? (
                        <p style={{ textAlign: 'center', color: '#666' }}>Loading form data...</p>
                      ) : data ? (
                        <div>
                          {/* Form Data Display */}
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                            gap: '16px',
                          }}>
                            {/* Personal Information */}
                            <div>
                              <h6 style={{ margin: '0 0 12px 0', color: '#333', fontWeight: '600' }}>
                                Personal Information
                              </h6>
                              <div style={{ fontSize: '13px', lineHeight: '1.8' }}>
                                {data.firstName && <p style={{ margin: '4px 0' }}><strong>First Name:</strong> {data.firstName}</p>}
                                {data.lastName && <p style={{ margin: '4px 0' }}><strong>Last Name:</strong> {data.lastName}</p>}
                                {data.gender && <p style={{ margin: '4px 0' }}><strong>Gender:</strong> {data.gender}</p>}
                                {data.status && <p style={{ margin: '4px 0' }}><strong>Status:</strong> {data.status}</p>}
                                {data.relationship && <p style={{ margin: '4px 0' }}><strong>Relationship:</strong> {data.relationship}</p>}
                                {data.dob && <p style={{ margin: '4px 0' }}><strong>DOB:</strong> {new Date(data.dob).toLocaleDateString()}</p>}
                                {data.age && <p style={{ margin: '4px 0' }}><strong>Age:</strong> {data.age}</p>}
                              </div>
                            </div>

                            {/* Contact Information */}
                            <div>
                              <h6 style={{ margin: '0 0 12px 0', color: '#333', fontWeight: '600' }}>
                                Contact Information
                              </h6>
                              <div style={{ fontSize: '13px', lineHeight: '1.8' }}>
                                {data.contactNo && <p style={{ margin: '4px 0' }}><strong>Contact:</strong> {data.contactNo}</p>}
                                {data.whatsappNo && <p style={{ margin: '4px 0' }}><strong>WhatsApp:</strong> {data.whatsappNo}</p>}
                                {data.doorNoBuilding && <p style={{ margin: '4px 0' }}><strong>Door/Building:</strong> {data.doorNoBuilding}</p>}
                                {data.street && <p style={{ margin: '4px 0' }}><strong>Street:</strong> {data.street}</p>}
                                {data.area && <p style={{ margin: '4px 0' }}><strong>Area:</strong> {data.area}</p>}
                                {data.areaCode && <p style={{ margin: '4px 0' }}><strong>Area Code:</strong> {data.areaCode}</p>}
                                {data.taluk && <p style={{ margin: '4px 0' }}><strong>Taluk:</strong> {data.taluk}</p>}
                                {data.pincode && <p style={{ margin: '4px 0' }}><strong>Pincode:</strong> {data.pincode}</p>}
                              </div>
                            </div>

                            {/* Marriage Information */}
                            {(data.dateOfWedding || data.marriedYears) && (
                              <div>
                                <h6 style={{ margin: '0 0 12px 0', color: '#333', fontWeight: '600' }}>
                                  Marriage Information
                                </h6>
                                <div style={{ fontSize: '13px', lineHeight: '1.8' }}>
                                  {data.dateOfWedding && <p style={{ margin: '4px 0' }}><strong>Wedding Date:</strong> {new Date(data.dateOfWedding).toLocaleDateString()}</p>}
                                  {data.marriedYears && <p style={{ margin: '4px 0' }}><strong>Married Years:</strong> {data.marriedYears}</p>}
                                </div>
                              </div>
                            )}

                            {/* Baptism Information */}
                            {(data.dateOfBaptism || data.baptizedYears) && (
                              <div>
                                <h6 style={{ margin: '0 0 12px 0', color: '#333', fontWeight: '600' }}>
                                  Baptism Information
                                </h6>
                                <div style={{ fontSize: '13px', lineHeight: '1.8' }}>
                                  {data.dateOfBaptism && <p style={{ margin: '4px 0' }}><strong>Baptism Date:</strong> {new Date(data.dateOfBaptism).toLocaleDateString()}</p>}
                                  {data.baptizedYears && <p style={{ margin: '4px 0' }}><strong>Baptized Years:</strong> {data.baptizedYears}</p>}
                                </div>
                              </div>
                            )}

                            {/* Education Information */}
                            {(data.educationType || data.currentLevel || data.educationYearLevel || data.courseDuration) && (
                              <div>
                                <h6 style={{ margin: '0 0 12px 0', color: '#333', fontWeight: '600' }}>
                                  Education Information
                                </h6>
                                <div style={{ fontSize: '13px', lineHeight: '1.8' }}>
                                  {data.educationType && <p style={{ margin: '4px 0' }}><strong>Type:</strong> {data.educationType}</p>}
                                  {data.currentLevel && <p style={{ margin: '4px 0' }}><strong>Level:</strong> {data.currentLevel}</p>}
                                  {data.educationYearLevel && <p style={{ margin: '4px 0' }}><strong>Year Level:</strong> {data.educationYearLevel}</p>}
                                  {data.courseDuration && <p style={{ margin: '4px 0' }}><strong>Course Duration:</strong> {data.courseDuration}</p>}
                                  {data.educationStatus && <p style={{ margin: '4px 0' }}><strong>Status:</strong> {data.educationStatus}</p>}
                                  {data.stdDegree && <p style={{ margin: '4px 0' }}><strong>Degree:</strong> {data.stdDegree}</p>}
                                  {data.passYear && <p style={{ margin: '4px 0' }}><strong>Pass Year:</strong> {data.passYear}</p>}
                                </div>
                              </div>
                            )}

                            {/* Occupation Information */}
                            {(data.occupation || data.jobTitle || data.companyName || data.businessProfession) && (
                              <div>
                                <h6 style={{ margin: '0 0 12px 0', color: '#333', fontWeight: '600' }}>
                                  Occupation Information
                                </h6>
                                <div style={{ fontSize: '13px', lineHeight: '1.8' }}>
                                  {data.occupation && <p style={{ margin: '4px 0' }}><strong>Occupation:</strong> {data.occupation}</p>}
                                  {data.jobTitle && <p style={{ margin: '4px 0' }}><strong>Job Title:</strong> {data.jobTitle}</p>}
                                  {data.companyName && <p style={{ margin: '4px 0' }}><strong>Company:</strong> {data.companyName}</p>}
                                  {data.businessProfession && <p style={{ margin: '4px 0' }}><strong>Business/Profession:</strong> {data.businessProfession}</p>}
                                  {data.officeAddress && <p style={{ margin: '4px 0' }}><strong>Office Address:</strong> {data.officeAddress}</p>}
                                  {data.workStatus && <p style={{ margin: '4px 0' }}><strong>Work Status:</strong> {data.workStatus}</p>}
                                </div>
                              </div>
                            )}

                            {/* Identity Information */}
                            {(data.aadharNo || data.panNo) && (
                              <div>
                                <h6 style={{ margin: '0 0 12px 0', color: '#333', fontWeight: '600' }}>
                                  Identity Information
                                </h6>
                                <div style={{ fontSize: '13px', lineHeight: '1.8' }}>
                                  {data.aadharNo && <p style={{ margin: '4px 0' }}><strong>Aadhar:</strong> {data.aadharNo}</p>}
                                  {data.panNo && <p style={{ margin: '4px 0' }}><strong>PAN:</strong> {data.panNo}</p>}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Submission Info */}
                          <div style={{
                            marginTop: '16px',
                            paddingTop: '12px',
                            borderTop: '1px solid #eee',
                            fontSize: '12px',
                            color: '#999',
                          }}>
                            <p style={{ margin: 0 }}>
                              Submitted: {new Date(data.submittedAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </>
  );
}