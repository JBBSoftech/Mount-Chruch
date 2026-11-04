'use client';

import { useEffect, useMemo, useState } from 'react';
import Cookies from 'js-cookie';
import TabbedServiceHub from '../../../../components/services/TabbedServiceHub';
import LoadingOverlay from '../../../../components/ui/LoadingOverlay';
import { BELIEVERS_TABS } from '../../../../lib/tabbedServiceConfigs';
import { useEnabledServices } from '../../../../hooks/useEnabledServices';

export default function BelieversPage() {
  const { services: enabledServices } = useEnabledServices();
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

  const tabs = useMemo(() => {
    const keys = new Set(
      (enabledServices || [])
        .filter((s) => ['care-cell', 'house-visiting', 'hospital-visiting'].includes(s.key))
        .map((s) => s.key)
    );
    const allowed = user?.role === 'ADMIN' && Array.isArray(user?.allowedServiceKeys)
      ? new Set(user.allowedServiceKeys.filter((k) => keys.has(k)))
      : keys;
    return BELIEVERS_TABS.filter((t) => allowed.has(t.id));
  }, [enabledServices, user]);

  if (!tabs.length) {
    return (
      <>
        {showLoadingOverlay && <LoadingOverlay message="Loading visiting services…" />}
        <div style={{ padding: 24, color: '#64748b' }}>
          No believer visiting services are enabled for your church.
        </div>
      </>
    );
  }

  return (
    <>
      {showLoadingOverlay && <LoadingOverlay message="Loading visiting services…" />}
      <TabbedServiceHub
      pageTitle="Visiting"
      pageSubtitle="Care cell, house visiting, and hospital visiting records"
      tabs={tabs}
      defaultTabId={tabs[0]?.id}
    />
    </>
  );
}