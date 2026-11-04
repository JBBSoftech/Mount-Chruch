'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function YouthBoysRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/sunday?tab=youth-boys');
  }, [router]);
  return null;
}
