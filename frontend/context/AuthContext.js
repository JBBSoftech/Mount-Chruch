'use client';
import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import Cookies from 'js-cookie';

const AuthContext = createContext(null);

const MOUNT_CHURCH_ID = 'ch_010';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [currentChurchId, setCurrentChurchId] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const searchParams = useSearchParams();
  const pathname = usePathname();

  useEffect(() => {
    // Skip redirect if logging out (logout function handles redirect)
    if (isLoggingOut) return;

    // Don't redirect if already on a login page
    if (pathname === '/' || pathname === '/login-page') {
      const stored = Cookies.get('user');
      if (stored) {
        try {
          const decoded = decodeURIComponent(stored);
          const userData = JSON.parse(decoded);
          setUser(userData);
          const churchFromUrl = searchParams.get('churchId');
          setCurrentChurchId(churchFromUrl || userData.churchId);
        } catch (e) {
          console.error('Failed to parse user cookie:', e);
          Cookies.remove('token');
          Cookies.remove('user');
        }
      }
      return;
    }

    const stored = Cookies.get('user');
    if (stored) {
      try {
        const decoded = decodeURIComponent(stored);
        const userData = JSON.parse(decoded);
        setUser(userData);
        const churchFromUrl = searchParams.get('churchId');
        setCurrentChurchId(churchFromUrl || userData.churchId);
      } catch (e) {
        console.error('Failed to parse user cookie:', e);
        Cookies.remove('token');
        Cookies.remove('user');
        window.location.href = '/';
      }
    } else {
      window.location.href = '/';
    }
  }, [pathname, isLoggingOut]);

  useEffect(() => {
    const churchFromUrl = searchParams.get('churchId');
    if (churchFromUrl && churchFromUrl !== currentChurchId) {
      setCurrentChurchId(churchFromUrl);
    } else if (!churchFromUrl && user?.churchId && user.churchId !== currentChurchId) {
      setCurrentChurchId(user.churchId);
    }
  }, [searchParams, user]);

  const logout = () => {
    let churchId = null;
    try {
      const stored = Cookies.get('user');
      if (stored) {
        const userData = JSON.parse(decodeURIComponent(stored));
        churchId = userData.churchId ?? userData.church?.id;
      }
    } catch (e) {
      console.error('Failed to parse user cookie in logout:', e);
    }

    if (!churchId) {
      churchId = currentChurchId ?? user?.churchId;
    }

    const isMountChurch = churchId === MOUNT_CHURCH_ID;
    const redirectTo = isMountChurch ? '/login-page' : '/';

    // Set flag to prevent AuthContext useEffect from redirecting
    setIsLoggingOut(true);

    Cookies.remove('token');
    Cookies.remove('user');
    setUser(null);
    setCurrentChurchId(null);

    window.location.href = redirectTo;
  };

  const switchChurch = (churchId) => {
    setCurrentChurchId(churchId);
    const url = new URL(window.location.href);
    url.searchParams.set('churchId', churchId);
    window.location.href = url.toString();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        logout,
        currentChurchId,
        setCurrentChurchId,
        switchChurch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);