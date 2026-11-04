'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function GensetMaintainedRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/stocks?tab=genset-maintained');
  }, [router]);
  return null;
}
