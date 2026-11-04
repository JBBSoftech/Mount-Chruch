'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VillageSundaySchoolRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/village?tab=village-sunday-school');
  }, [router]);
  return null;
}
