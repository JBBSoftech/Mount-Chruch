'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { usePermission } from '../../context/permisiioncontext';
import { getServiceByKey } from '../../lib/permissionConfig';

export default function RouteGuard({ children }) {
  const { isServiceEnabled, isHeadingEnabled, loading } = usePermission();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;

    // Skip permission check for login, auth pages, and dashboard root
    const publicPaths = ['/login', '/auth', '/dashboard'];
    if (publicPaths.some(path => pathname.startsWith(path))) {
      return;
    }

    // Get service key from current path
    const serviceKey = getServiceKeyFromPath(pathname);
    if (!serviceKey) {
      // If no service key found, allow access (might be a general page)
      return;
    }

    const service = getServiceByKey(serviceKey);
    if (!service) {
      // Service not found in config, redirect to dashboard
      router.push('/dashboard');
      return;
    }

    // Check if service is enabled
    if (!isServiceEnabled(serviceKey)) {
      router.push('/dashboard');
      return;
    }

    // Check if heading is enabled
    const headingId = getHeadingIdFromPath(pathname);
    if (headingId && !isHeadingEnabled(headingId)) {
      router.push('/dashboard');
      return;
    }
  }, [pathname, loading, isServiceEnabled, isHeadingEnabled, router]);

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loading}>Loading...</div>
      </div>
    );
  }

  return children;
}

// Helper function to extract service key from path
function getServiceKeyFromPath(pathname) {
  // Remove /dashboard/ prefix and get the first segment
  const segments = pathname.replace('/dashboard/', '').split('/');
  if (segments.length === 0) return null;

  // Map common paths to service keys
  const pathToServiceMap = {
    'families': 'families',
    'members': 'members',
    'attendance': 'attendance',
    'offerings': 'offerings',
    'audit': 'audit',
    'prayers': 'prayers',
    'church': 'church',
    'management': 'management',
    'visiting': 'visiting',
  };

  const firstSegment = segments[0];
  return pathToServiceMap[firstSegment] || firstSegment;
}

// Helper function to extract heading ID from path
function getHeadingIdFromPath(pathname) {
  const segments = pathname.replace('/dashboard/', '').split('/');
  if (segments.length === 0) return null;

  const pathToHeadingMap = {
    'families': 'coreFeatures',
    'members': 'coreFeatures',
    'attendance': 'coreFeatures',
    'offerings': 'coreFeatures',
    'audit': 'coreFeatures',
    'prayers': 'prayers',
    'church': 'church',
    'management': 'ministries',
    'visiting': 'visiting',
  };

  const firstSegment = segments[0];
  return pathToHeadingMap[firstSegment] || null;
}

const styles = {
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#f1f5f9',
  },
  loading: {
    fontSize: '18px',
    color: '#64748b',
  },
};