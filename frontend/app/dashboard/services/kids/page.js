'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function KidsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/sunday?tab=kids');
  }, [router]);
  return null;
}
