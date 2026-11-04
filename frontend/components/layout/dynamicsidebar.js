'use client';
import { usePermission } from '../../context/permisiioncontext';
import { PERMISSION_STRUCTURE } from '../../lib/permissionConfig';
import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';

export default function DynamicSidebar() {
  const { isHeadingEnabled, isServiceEnabled, loading } = usePermission();
  const router = useRouter();
  const pathname = usePathname();
  const [expandedHeadings, setExpandedHeadings] = useState({});

  const toggleHeading = (headingId) => {
    setExpandedHeadings(prev => ({
      ...prev,
      [headingId]: !prev[headingId],
    }));
  };

  if (loading) {
    return (
      <div style={styles.sidebar}>
        <div style={styles.loading}>Loading permissions...</div>
      </div>
    );
  }

  const enabledHeadings = Object.entries(PERMISSION_STRUCTURE)
    .filter(([headingId]) => isHeadingEnabled(headingId));

  if (enabledHeadings.length === 0) {
    return (
      <div style={styles.sidebar}>
        <div style={styles.noServices}>
          <div style={styles.noServicesIcon}>🔒</div>
          <div style={styles.noServicesText}>No Services Assigned</div>
          <div style={styles.noServicesSubtext}>Contact System Admin</div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.sidebar}>
      <div style={styles.sidebarHeader}>
        <h3 style={styles.sidebarTitle}>Menu</h3>
      </div>

      <div style={styles.sidebarContent}>
        {enabledHeadings.map(([headingId, heading]) => {
          const isExpanded = expandedHeadings[headingId] ?? true;
          const enabledServices = Object.entries(heading.services)
            .filter(([serviceKey]) => isServiceEnabled(serviceKey));

          if (enabledServices.length === 0) return null;

          return (
            <div key={headingId} style={styles.headingSection}>
              <div
                style={styles.heading}
                onClick={() => toggleHeading(headingId)}
              >
                <div style={styles.headingLeft}>
                  <span style={styles.headingIcon}>{heading.icon}</span>
                  <span style={styles.headingLabel}>{heading.label}</span>
                </div>
                <span style={styles.headingArrow}>
                  {isExpanded ? '▼' : '▶'}
                </span>
              </div>

              {isExpanded && (
                <div style={styles.servicesList}>
                  {enabledServices.map(([serviceKey, service]) => {
                    const isActive = pathname === service.route;
                    return (
                      <div
                        key={serviceKey}
                        style={{
                          ...styles.serviceItem,
                          ...(isActive ? styles.serviceItemActive : {}),
                        }}
                        onClick={() => router.push(service.route)}
                      >
                        <span style={styles.serviceLabel}>{service.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  sidebar: {
    width: 260,
    backgroundColor: '#1e293b',
    color: '#fff',
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    position: 'fixed',
    left: 0,
    top: 0,
    overflowY: 'auto',
  },
  loading: {
    padding: '20px',
    textAlign: 'center',
    color: '#94a3b8',
  },
  noServices: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
    textAlign: 'center',
  },
  noServicesIcon: {
    fontSize: '48px',
    marginBottom: '16px',
  },
  noServicesText: {
    fontSize: '16px',
    fontWeight: 600,
    marginBottom: '8px',
  },
  noServicesSubtext: {
    fontSize: '14px',
    color: '#94a3b8',
  },
  sidebarHeader: {
    padding: '20px',
    borderBottom: '1px solid #334155',
  },
  sidebarTitle: {
    margin: 0,
    fontSize: '18px',
    fontWeight: 600,
  },
  sidebarContent: {
    padding: '12px 0',
  },
  headingSection: {
    marginBottom: '8px',
  },
  heading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 20px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    userSelect: 'none',
  },
  headingLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  headingIcon: {
    fontSize: '18px',
  },
  headingLabel: {
    fontSize: '14px',
    fontWeight: 500,
  },
  headingArrow: {
    fontSize: '12px',
    color: '#94a3b8',
  },
  servicesList: {
    paddingLeft: '20px',
  },
  serviceItem: {
    padding: '10px 20px 10px 48px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    fontSize: '14px',
    color: '#cbd5e1',
  },
  serviceItemActive: {
    backgroundColor: '#334155',
    color: '#fff',
    borderLeft: '3px solid #15803D',
  },
  serviceLabel: {
    fontSize: '14px',
  },
};