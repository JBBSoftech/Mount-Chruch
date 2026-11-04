'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HouseVisitingRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/believers?tab=house-visiting');
  }, [router]);
  return null;
}
