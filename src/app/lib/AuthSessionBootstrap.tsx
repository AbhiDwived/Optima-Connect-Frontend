"use client";

import { useEffect } from 'react';
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useDispatch } from 'react-redux';
import { loginUser, logoutUser, setInitialized } from './redux/features/authSlice';

const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
const apiOrigin = (() => {
  try { return new URL(apiBase).origin; } catch { return ''; }
})();

let inMemoryCsrfToken: string | null = null;

export const setClientCsrfToken = (token: string) => {
  inMemoryCsrfToken = token;
};

export const readCookie = (name: string): string | undefined => {
  if (typeof document === 'undefined') return undefined;
  return document.cookie
    .split('; ')
    .find((part) => part.startsWith(`${name}=`))
    ?.split('=')
    .slice(1)
    .join('=');
};

export const getClientCsrfToken = (): string => {
  return inMemoryCsrfToken || readCookie('ig_csrf') || readCookie('csrf_token') || '';
};

export const ensureCsrfToken = async (): Promise<string> => {
  let token = getClientCsrfToken();
  if (token) return token;
  try {
    const res = await axios.get(`${apiBase}/auth/csrf`, { withCredentials: true });
    token = res.data?.data?.csrfToken || res.headers['x-csrf-token'] || inMemoryCsrfToken || readCookie('ig_csrf') || '';
    if (token) {
      inMemoryCsrfToken = token;
    }
  } catch (err) {
    console.warn('Failed to fetch CSRF token:', err);
  }
  return token || '';
};

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve();
    }
  });
  failedQueue = [];
};

export default function AuthSessionBootstrap() {
  const dispatch = useDispatch();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          if (parsed && typeof parsed === 'object' && parsed.email) {
            dispatch(loginUser({ user: parsed, token: 'cookie-session' }));
          }
        }
      } catch {
      }
    }

    axios.defaults.withCredentials = true;

    const requestInterceptor = axios.interceptors.request.use(
      (request: InternalAxiosRequestConfig) => {
        request.withCredentials = true;
        let targetOrigin = '';
        try {
          targetOrigin = new URL(request.url || '', window.location.origin).origin;
        } catch {}

        const isApiRequest = !targetOrigin || targetOrigin === apiOrigin || request.url?.startsWith('/api') || request.url?.startsWith(apiBase);
        const method = (request.method || 'get').toLowerCase();

        if (isApiRequest) {
          const effectiveToken =
            typeof window !== 'undefined'
              ? localStorage.getItem('accessToken') || localStorage.getItem('token')
              : null;
          if (effectiveToken && effectiveToken !== 'cookie-session' && !request.headers.get('Authorization')) {
            request.headers.set('Authorization', `Bearer ${effectiveToken}`);
          }

          if (!['get', 'head', 'options'].includes(method)) {
            const csrf = getClientCsrfToken();
            if (csrf) {
              request.headers.set('X-CSRF-Token', decodeURIComponent(csrf));
            }
          }
        }
        return request;
      },
      (error) => Promise.reject(error)
    );

    const responseInterceptor = axios.interceptors.response.use(
      (response) => {
        const csrfHeader = response.headers['x-csrf-token'];
        if (csrfHeader && typeof csrfHeader === 'string') {
          inMemoryCsrfToken = csrfHeader;
        }
        return response;
      },
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        if (!originalRequest || !error.response) {
          return Promise.reject(error);
        }

        const url = originalRequest.url || '';
        const isAuthEndpoint =
          url.includes('/auth/login') ||
          url.includes('/auth/refresh-token') ||
          url.includes('/auth/logout') ||
          url.includes('/auth/forgot-password') ||
          url.includes('/auth/reset-password');

        if (error.response.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
          if (isRefreshing) {
            return new Promise((resolve, reject) => {
              failedQueue.push({ resolve, reject });
            })
              .then(() => axios(originalRequest))
              .catch((err) => Promise.reject(err));
          }

          originalRequest._retry = true;
          isRefreshing = true;

          try {
            const refreshResponse = await axios.post(
              `${apiBase}/auth/refresh-token`,
              {},
              {
                withCredentials: true,
                validateStatus: (status) => status < 500,
              }
            );

            if (refreshResponse.status === 200) {
              const newCsrf = refreshResponse.headers['x-csrf-token'];
              if (newCsrf && typeof newCsrf === 'string') {
                inMemoryCsrfToken = newCsrf;
              }

              processQueue(null);
              return axios(originalRequest);
            } else {
              processQueue(error);
              // Only logout if the server explicitly states the refresh token is invalid (401 or 403)
              if (refreshResponse.status === 401 || refreshResponse.status === 403) {
                try { localStorage.removeItem('user'); } catch {}
                try { localStorage.removeItem('accessToken'); } catch {}
                dispatch(logoutUser());
              }
              return Promise.reject(error);
            }
          } catch (refreshError: any) {
            processQueue(refreshError);
            const status = refreshError?.response?.status;
            // Only force logout if the server explicitly confirmed the refresh token is unauthorized/forbidden (401/403)
            // Do NOT logout on network drop, offline events, or 5xx temporary server hiccups
            if (status === 401 || status === 403) {
              try { localStorage.removeItem('user'); } catch {}
              try { localStorage.removeItem('accessToken'); } catch {}
              dispatch(logoutUser());
            }
            return Promise.reject(refreshError);
          } finally {
            isRefreshing = false;
          }
        }

        return Promise.reject(error);
      }
    );

    const hasPotentialSession =
      typeof window !== 'undefined' &&
      (!!readCookie('refreshToken') ||
        !!readCookie('__Host-ig_access') ||
        !!readCookie('ig_access') ||
        (!!localStorage.getItem('accessToken') && localStorage.getItem('accessToken') !== 'cookie-session'));

    if (apiBase && hasPotentialSession) {
      axios
        .get(`${apiBase}/users/me`, { withCredentials: true })
        .then((response) => {
          const user = response.data?.data;
          if (user) {
            dispatch(loginUser({ user, token: 'cookie-session' }));
            const uid = user._id || user.id;
            if (uid) {
              import('@/app/lib/tracker')
                .then(({ identifyUserOnLogin }) => {
                  identifyUserOnLogin(uid);
                })
                .catch(() => {});
            }
          } else {
            try { localStorage.removeItem('user'); } catch {}
            dispatch(logoutUser());
          }
        })
        .catch((err) => {
          if (err.response?.status === 401) {
            try { localStorage.removeItem('user'); } catch {}
            dispatch(logoutUser());
          }
        })
        .finally(() => {
          dispatch(setInitialized(true));
        });
    } else {
      dispatch(setInitialized(true));
    }

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [dispatch]);

  return null;
}
