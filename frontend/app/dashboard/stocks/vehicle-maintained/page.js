'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VehicleMaintainedRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/stocks?tab=vehicle-maintained');
  }, [router]);
  return null;
}
