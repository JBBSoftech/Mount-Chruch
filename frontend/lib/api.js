import axios from 'axios';
import Cookies from 'js-cookie';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  if (typeof window !== 'undefined') {
    const urlParams = new URLSearchParams(window.location.search);
    const churchId = urlParams.get('churchId');
    if (churchId) {
      config.params = { ...(config.params || {}), churchId };
    }
  }

  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // Check if this is a credential verification call (bypass redirect)
      const isCredentialVerification = err.config?.headers?.['X-Credential-Verification'] === 'true';
      
      if (!isCredentialVerification) {
        Cookies.remove('token');
        Cookies.remove('user');
        // Only redirect to main login if not already on a login page
        const isOnLoginPage = window.location.pathname === '/' || window.location.pathname.includes('/login-page');
        if (!isOnLoginPage) {
          window.location.href = '/';
        }
      }
    }
    return Promise.reject(err);
  }
);

// Helper function to add church context to API calls
export const withChurchContext = (apiCall) => {
  return async (...args) => {
    // Get church ID from URL params or current user
    const urlParams = new URLSearchParams(window.location.search);
    const churchId = urlParams.get('churchId');
    
    if (churchId) {
      // Add churchId as query parameter to the request
      if (typeof args[0] === 'string') {
        // For GET requests with URL string
        const [url, config] = args;
        const separator = url.includes('?') ? '&' : '?';
        return apiCall(`${url}${separator}churchId=${churchId}`, config);
      } else {
        // For requests with config object
        const [url, config] = args;
        const params = new URLSearchParams(config.params || {});
        params.set('churchId', churchId);
        return apiCall(url, { ...config, params: Object.fromEntries(params) });
      }
    }
    return apiCall(...args);
  };
};

export default api;