'use client';

import TabbedServiceHub from '../../../../components/services/TabbedServiceHub';
import { SUNDAY_SERVICE_TABS } from '../../../../lib/tabbedServiceConfigs';

export default function SundayServicePage() {
  return (
    <TabbedServiceHub
      pageTitle="Sunday Service"
      pageSubtitle="Mark attendance for Sunday Service and Ministers"
      tabs={SUNDAY_SERVICE_TABS}
      defaultTabId="sunday-mount"
    />
  );
}
