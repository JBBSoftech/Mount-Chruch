'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function StockDetailsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/stocks?tab=stock-details');
  }, [router]);
  return null;
}
