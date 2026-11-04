'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HospitalVisitingRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/believers?tab=hospital-visiting');
  }, [router]);
  return null;
}
