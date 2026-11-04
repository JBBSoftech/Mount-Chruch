'use client';

import { useCallback, useEffect, useMemo, useState, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import ServicePage from './ServicePage';
import dataStyles from '../../styles/dataTable.module.css';
import adminStyles from '../../styles/adminTable.module.css';
import Cookies from 'js-cookie';
import 'bootstrap-icons/font/bootstrap-icons.css';

function TabbedServiceHubInner({ pageTitle, pageSubtitle, tabs, defaultTabId }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);

  // Conditional styles based on user role
  const styles = user?.role === 'ADMIN' ? adminStyles : dataStyles;

  useEffect(() => {
    try {
      const raw = Cookies.get('user');
      setUser(raw ? JSON.parse(raw) : {});
    } catch {
      setUser({});
    }
  }, []);

  const tabIds = useMemo(() => tabs.map((t) => t.id), [tabs]);
  const initialTab = defaultTabId && tabIds.includes(defaultTabId) ? defaultTabId : tabs[0]?.id;

  const [activeTabId, setActiveTabId] = useState(initialTab);

  useEffect(() => {
    const q = searchParams.get('tab');
    if (q && tabIds.includes(q) && q !== activeTabId) {
      setActiveTabId(q);
    }
  }, [searchParams, tabIds, activeTabId]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  const selectTab = useCallback(
    (id) => {
      setActiveTabId(id);
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', id);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  if (!activeTab) return null;

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{pageTitle}</h1>
          <p className={styles.subtitle}>{pageSubtitle}</p>
        </div>
      </div>

      <div className={styles.tabs} role="tablist" aria-label={pageTitle}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTabId === tab.id}
            className={`${styles.tab} ${activeTabId === tab.id ? styles.tabActive : ''}`}
            onClick={() => selectTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={styles.embeddedPanel} role="tabpanel">
        <ServicePage
          key={activeTab.id}
          title={activeTab.title}
          endpoint={activeTab.endpoint}
          fields={activeTab.fields}
          tableColumns={activeTab.tableColumns}
          embedded
          hidePageHeader
        />
      </div>
    </div>
  );
}

export default function TabbedServiceHub(props) {
  return (
    <Suspense fallback={<div style={{ padding: 24, color: '#64748b' }}>Loading…</div>}>
      <TabbedServiceHubInner {...props} />
    </Suspense>
  );
}