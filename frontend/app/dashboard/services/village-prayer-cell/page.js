'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VillagePrayerCellRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/village?tab=village-prayer-cell');
  }, [router]);
  return null;
}
