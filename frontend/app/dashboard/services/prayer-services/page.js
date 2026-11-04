'use client';

import { useEffect, useMemo, useState } from 'react';
import Cookies from 'js-cookie';
import ServiceHubGrid from '../../../../components/services/ServiceHubGrid';
import LoadingOverlay from '../../../../components/ui/LoadingOverlay';
import { filterPrayerHubLinks } from '../../../../lib/serviceHubLinks';
import { useEnabledServices } from '../../../../hooks/useEnabledServices';

export default function PrayerServicesHubPage() {
  const { services: enabledServices, loading } = useEnabledServices();
  const [user, setUser] = useState(null);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);

  useEffect(() => {
    try {
      const raw = Cookies.get('user');
      setUser(raw ? JSON.parse(raw) : {});
    } catch {
      setUser({});
    }

    // Add minimum delay to ensure loading overlay is visible
    const timeout = setTimeout(() => {
      setShowLoadingOverlay(false);
    }, 500);

    return () => clearTimeout(timeout);
  }, []);

  const links = useMemo(
    () => filterPrayerHubLinks(enabledServices, user),
    [enabledServices, user]
  );

  if (loading && !enabledServices?.length) {
    return (
      <>
        {showLoadingOverlay && <LoadingOverlay message="Loading prayer services…" />}
        <div className="page-content">
          <p style={{ color: '#64748b' }}>Loading services…</p>
        </div>
      </>
    );
  }

  return (
    <>
      {showLoadingOverlay && <LoadingOverlay message="Loading prayer services…" />}
      <ServiceHubGrid
      title="Prayer Services"
      subtitle="Choose a service to open its form."
      links={links}
    />
    </>
  );
}
