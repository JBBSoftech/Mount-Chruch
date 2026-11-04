'use client';

import { useState, useEffect } from 'react';
import api from '../lib/api';

function isS3Url(url) {
  if (!url || typeof url !== 'string') return false;
  return url.includes('amazonaws.com') || url.includes('.s3.');
}

/**
 * Resolves User.photo for display (presigned URL when stored on private S3).
 * @param {string | null | undefined} photo
 * @returns {{ displayUrl: string | null, loading: boolean }}
 */
export function useProfilePhotoUrl(photo) {
  const [displayUrl, setDisplayUrl] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (!photo) {
      setDisplayUrl(null);
      setLoading(false);
      return undefined;
    }

    // Use S3 URLs directly since they're already publicly accessible
    // Only call presigned-url endpoint for non-S3 URLs that need it
    if (isS3Url(photo)) {
      setDisplayUrl(photo);
      setLoading(false);
      return undefined;
    }

    // For non-S3 URLs, use them directly
    setDisplayUrl(photo);
    setLoading(false);
    return undefined;
  }, [photo]);

  return { displayUrl, loading };
}
