'use client';

import { useEffect, useMemo, useState } from 'react';
import Cookies from 'js-cookie';
import TabbedServiceHub from '../../../components/services/TabbedServiceHub';
import LoadingOverlay from '../../../components/ui/LoadingOverlay';
import { STOCKS_TABS } from '../../../lib/tabbedServiceConfigs';
import { useEnabledServices } from '../../../hooks/useEnabledServices';

export default function StocksPage() {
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
        .filter((s) => ['stock-details', 'vehicle-maintained', 'genset-maintained', 'ac-maintained'].includes(s.key))
        .map((s) => s.key)
    );
    const allowed = user?.role === 'ADMIN' && Array.isArray(user?.allowedServiceKeys)
      ? new Set(user.allowedServiceKeys.filter((k) => keys.has(k)))
      : keys;
    return STOCKS_TABS.filter((t) => allowed.has(t.id));
  }, [enabledServices, user]);

  if (!tabs.length) {
    return (
      <>
        {showLoadingOverlay && <LoadingOverlay message="Loading stocks…" />}
        <div style={{ padding: 24, color: '#64748b' }}>
          No stock services are enabled for your church.
        </div>
      </>
    );
  }

  return (
    <>
      {showLoadingOverlay && <LoadingOverlay message="Loading stocks…" />}
      <TabbedServiceHub
      pageTitle="Stocks"
      pageSubtitle="Manage stock inventory and maintenance records"
      tabs={tabs}
      defaultTabId={tabs[0]?.id}
    />
    </>
  );
}
