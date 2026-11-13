'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../lib/api';
import Cookies from 'js-cookie';
const enabledServicesRequests = new Map();

function getCacheKey(user) {
  if (!user?.churchId) return null;
  return `services_${user.churchId}_${user.id || 'user'}`;
}

function readCache(key) {
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const { data, timestamp } = JSON.parse(raw);
    if (Date.now() - timestamp < 300_000) return data; // 5 min
  } catch {}
  return null;
}

function writeCache(key, data) {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {}
}

function expandAllowedKeys(keys) {
  const set = new Set(Array.isArray(keys) ? keys.filter(Boolean) : []);
  if (set.has('PrayeRoomMinister')) {
    set.delete('PrayeRoomMinister');
    set.add('PrayerRoomMinister');
  }
  if (set.has('sunday')) set.add('sunday-mount');
  if (set.has('sunday-mount')) set.add('sunday');
  if (set.has('village')) set.add('village-service');
  if (set.has('village-service')) set.add('village');
  return set;
}

function filterServices(allEnabled, user) {
  const allowed = Array.isArray(user?.allowedServiceKeys) ? user.allowedServiceKeys : null;
  const isAdmin = user?.role === 'ADMIN';

  if (isAdmin && Array.isArray(allowed) && allowed.length === 0) return [];
  if (isAdmin && Array.isArray(allowed) && allowed.length > 0) {
    const allowedSet = expandAllowedKeys(allowed);
    return allEnabled.filter((s) => allowedSet.has(s.key));
  }
  return allEnabled;
}

function resolveUser(authUser) {
  if (authUser?.role) return authUser;
  try {
    return JSON.parse(Cookies.get('user') || '{}');
  } catch {
    return {};
  }
}


export function useEnabledServices(authUser) {
  // Keep the initial state identical on server and client.
  const [user, setUser] = useState(authUser ?? null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastFetch, setLastFetch] = useState(null);

  const userRef = useRef(user);
  userRef.current = user;

  const skipFetch = user?.role === 'SYSTEM_ADMIN';

  // Read cookies only after the component mounts.
  useEffect(() => {
    setUser(resolveUser(authUser));
  }, [authUser]);

const fetchEnabledServices = useCallback(async () => {
  const currentUser = userRef.current;

  if (
    currentUser?.role === 'SYSTEM_ADMIN' ||
    !currentUser?.churchId
  ) {
    setServices([]);
    setLoading(false);
    return;
  }

  const key = getCacheKey(currentUser);
  const cached = readCache(key);

  if (cached) {
    setServices(cached);
    setLoading(false);
    return;
  }

  try {
    let request = enabledServicesRequests.get(key);

    if (!request) {
      request = api.get(
        `/church-config/${currentUser.churchId}/enabled`
      )
        .then((res) => {
          const allEnabled = (
            Array.isArray(res.data) ? res.data : []
          ).filter((s) => s?.enabled);

          const final = filterServices(allEnabled, currentUser);

          writeCache(key, final);

          return final;
        })
        .finally(() => {
          enabledServicesRequests.delete(key);
        });

      enabledServicesRequests.set(key, request);
    }

    const final = await request;

    setServices(final);
    setLastFetch(Date.now());
  } catch (err) {
    console.error('Failed to fetch enabled services:', err);
    setServices([]);
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
    // Wait until the user has been resolved.
    if (!user) return;

    if (skipFetch) {
      setServices([]);
      setLoading(false);
      return;
    }

    if (loading) {
      fetchEnabledServices();
    }
  }, [user, skipFetch, loading, fetchEnabledServices]);

  const refetch = useCallback(() => {
    if (userRef.current?.role === 'SYSTEM_ADMIN') return;

    const key = getCacheKey(userRef.current);

    if (key) {
      localStorage.removeItem(key);
    }

    setLoading(true);
  }, []);

  return { services, loading, refetch, lastFetch };
}
