'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function YouthGirlsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/sunday?tab=youth-girls');
  }, [router]);
  return null;
}
