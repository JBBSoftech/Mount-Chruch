'use client';

import { useEffect, useState } from 'react';

/** Syncs list/table search with the dashboard header search bar. */
export function usePageSearch() {
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleSearch = (e) => {
      const next = e?.detail?.value;
      if (typeof next === 'string') setSearchQuery(next);
    };

    window.addEventListener('pageSearchQueryChange', handleSearch);
    // Backward compatibility for service pages
    window.addEventListener('serviceSearchQueryChange', handleSearch);
    return () => {
      window.removeEventListener('pageSearchQueryChange', handleSearch);
      window.removeEventListener('serviceSearchQueryChange', handleSearch);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('pageHeaderSearchSync', { detail: { searchQuery } })
    );
  }, [searchQuery]);

  return searchQuery;
}

export function normalizeSearchQuery(value) {
  return String(value || '').trim().toLowerCase();
}
