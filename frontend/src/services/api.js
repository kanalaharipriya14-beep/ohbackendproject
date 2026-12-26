import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

let unauthorizedHandler = null;
// Keep CSRF token in JS memory so cross-origin deployments (e.g. Vercel -> Render) work cleanly
let memoryCsrfToken = '';

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

const readCookie = (name) => {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Send & receive HttpOnly JWT cookies
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

// Attach double-submit CSRF token on state-changing requests (memory token first, cookie fallback)
api.interceptors.request.use((config) => {
  const method = String(config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const csrfToken = memoryCsrfToken || readCookie('oh_csrf');
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const reqUrl = String(response.config?.url || '');
    const returnedCsrf = response.data?.data?.csrfToken;
    if (returnedCsrf) {
      memoryCsrfToken = returnedCsrf;
    }
    if (reqUrl.includes('/auth/logout')) {
      memoryCsrfToken = '';
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const reqUrl = String(error.config?.url || '');
    const hasJsonMessage = Boolean(
      error.response?.data && typeof error.response.data === 'object' && error.response.data.message
    );
    const isProxyOffline =
      !error.response || (status >= 502 && status <= 504) || (status === 500 && !hasJsonMessage);

    // Notify AuthContext when an active session expires or is revoked
    const isAuthProbe =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register') ||
      reqUrl.includes('/auth/me') ||
      reqUrl.includes('/auth/logout') ||
      reqUrl.includes('/auth/forgot-password') ||
      reqUrl.includes('/auth/reset-password');

    if (status === 401 && !isAuthProbe && typeof unauthorizedHandler === 'function') {
      memoryCsrfToken = '';
      unauthorizedHandler();
    }

    const message = hasJsonMessage
      ? error.response.data.message
      : isProxyOffline
      ? 'Backend API server is not running on port 5000. Configure MongoDB Atlas in backend/.env and start the backend server.'
      : error.code === 'ECONNABORTED'
      ? 'Request timed out. Please check your connection and try again.'
      : 'An unexpected error occurred.';

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.isServerOffline = isProxyOffline;
    normalizedError.errors = error.response?.data?.errors || [];
    normalizedError.raw = error;
    return Promise.reject(normalizedError);
  }
);

export { API_BASE_URL };
export default api;
