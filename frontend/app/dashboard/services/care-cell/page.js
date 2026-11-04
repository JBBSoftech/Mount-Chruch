'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CareCellRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/dashboard/services/believers?tab=care-cell');
  }, [router]);
  return null;
}
