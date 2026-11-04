'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VillageServiceRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/village?tab=village-service');
  }, [router]);
  return null;
}
