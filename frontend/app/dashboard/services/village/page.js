'use client';

import TabbedServiceHub from '../../../../components/services/TabbedServiceHub';
import { VILLAGE_MINISTRY_TABS } from '../../../../lib/tabbedServiceConfigs';

export default function VillageMinistryPage() {
  return (
    <TabbedServiceHub
      pageTitle="Village Ministry Service"
      pageSubtitle="Manage village Sunday school and prayer cell records"
      tabs={VILLAGE_MINISTRY_TABS}
      defaultTabId="village-sunday-school"
    />
  );
}