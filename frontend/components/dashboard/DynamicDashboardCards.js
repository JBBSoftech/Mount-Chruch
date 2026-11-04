'use client';
import { usePermission } from '../../context/permisiioncontext';
import { PERMISSION_STRUCTURE } from '../../lib/permissionConfig';
import { useRouter } from 'next/navigation';

export default function DynamicDashboardCards() {
  const { isHeadingEnabled, isServiceEnabled, loading, hasAnyServices } = usePermission();
  const router = useRouter();

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading dashboard...</div>
      </div>
    );
  }

  if (!hasAnyServices()) {
    return (
      <div style={styles.container}>
        <div style={styles.noServices}>
          <div style={styles.noServicesIcon}>🔒</div>
          <div style={styles.noServicesTitle}>No Services Assigned</div>
          <div style={styles.noServicesText}>
            You don't have access to any services yet. Please contact your System Admin to configure your permissions.
          </div>
        </div>
      </div>
    );
  }

  const enabledHeadings = Object.entries(PERMISSION_STRUCTURE)
    .filter(([headingId]) => isHeadingEnabled(headingId));

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.headerTitle}>Dashboard</h2>
      </div>

      <div style={styles.cardsGrid}>
        {enabledHeadings.map(([headingId, heading]) => {
          const enabledServices = Object.entries(heading.services)
            .filter(([serviceKey]) => isServiceEnabled(serviceKey));

          if (enabledServices.length === 0) return null;

          return (
            <div
              key={headingId}
              style={styles.card}
              onClick={() => router.push(enabledServices[0][1].route)}
            >
              <div style={styles.cardHeader}>
                <span style={styles.cardIcon}>{heading.icon}</span>
                <h3 style={styles.cardTitle}>{heading.label}</h3>
              </div>
              <div style={styles.cardBody}>
                <div style={styles.serviceCount}>
                  {enabledServices.length} {enabledServices.length === 1 ? 'Service' : 'Services'}
                </div>
                <div style={styles.serviceList}>
                  {enabledServices.slice(0, 3).map(([serviceKey, service]) => (
                    <div key={serviceKey} style={styles.serviceItem}>
                      {service.label}
                    </div>
                  ))}
                  {enabledServices.length > 3 && (
                    <div style={styles.moreText}>
                      +{enabledServices.length - 3} more
                    </div>
                  )}
                </div>
              </div>
              <div style={styles.cardFooter}>
                <span style={styles.cardAction}>View All →</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: '32px',
    backgroundColor: '#f1f5f9',
    minHeight: '100vh',
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: '#64748b',
    fontSize: '16px',
  },
  noServices: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 40px',
    backgroundColor: '#fff',
    borderRadius: '12px',
    boxShadow: '0 1px 6px rgba(0,0,0,0.08)',
    maxWidth: '600px',
    margin: '0 auto',
  },
  noServicesIcon: {
    fontSize: '64px',
    marginBottom: '24px',
  },
  noServicesTitle: {
    fontSize: '24px',
    fontWeight: 700,
    color: '#1e293b',
    marginBottom: '12px',
  },
  noServicesText: {
    fontSize: '16px',
    color: '#64748b',
    textAlign: 'center',
    lineHeight: '1.6',
  },
  header: {
    marginBottom: '32px',
  },
  headerTitle: {
    fontSize: '28px',
    fontWeight: 700,
    color: '#1e293b',
    margin: 0,
  },
  cardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '24px',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    boxShadow: '0 1px 6px rgba(0,0,0,0.08)',
    overflow: 'hidden',
    cursor: 'pointer',
    transition: 'transform 0.2s, box-shadow 0.2s',
    border: '1px solid #e2e8f0',
  },
  cardHeader: {
    padding: '20px',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  cardIcon: {
    fontSize: '24px',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#1e293b',
    margin: 0,
  },
  cardBody: {
    padding: '20px',
  },
  serviceCount: {
    fontSize: '14px',
    color: '#64748b',
    marginBottom: '12px',
    fontWeight: 500,
  },
  serviceList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  serviceItem: {
    fontSize: '14px',
    color: '#334155',
    padding: '8px 12px',
    backgroundColor: '#f8fafc',
    borderRadius: '6px',
  },
  moreText: {
    fontSize: '14px',
    color: '#15803D',
    fontWeight: 500,
    padding: '8px 12px',
  },
  cardFooter: {
    padding: '16px 20px',
    borderTop: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
  },
  cardAction: {
    fontSize: '14px',
    fontWeight: 500,
    color: '#15803D',
  },
};