'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AcMaintainedRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/stocks?tab=ac-maintained');
  }, [router]);
  return null;
}
