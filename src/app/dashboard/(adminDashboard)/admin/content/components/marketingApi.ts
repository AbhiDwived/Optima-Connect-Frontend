import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { getClientCsrfToken, setClientCsrfToken } from "@/app/lib/AuthSessionBootstrap";

export const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("accessToken") || localStorage.getItem("token");
  if (!token || token === "cookie-session" || token === "undefined" || token === "null") {
    return null;
  }
  return token;
};

export const marketingApi = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL}/marketing`,
  withCredentials: true,
});

marketingApi.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  config.withCredentials = true;

  const token = getAccessToken();
  if (token && !config.headers.get("Authorization")) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }

  const method = (config.method || "get").toLowerCase();
  if (!["get", "head", "options"].includes(method)) {
    let csrf = "";
    try {
      csrf = getClientCsrfToken();
    } catch {}
    if (!csrf && typeof document !== "undefined") {
      const match = document.cookie.match(/(?:^|;\s*)(?:ig_csrf|csrf_token)=([^;]+)/);
      if (match) csrf = decodeURIComponent(match[1]);
    }
    if (csrf) {
      config.headers.set("X-CSRF-Token", decodeURIComponent(csrf));
    }
  }

  return config;
});

let isRefreshingMarketing = false;
let failedMarketingQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processMarketingQueue = (error: unknown) => {
  failedMarketingQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedMarketingQueue = [];
};

marketingApi.interceptors.response.use(
  (response) => {
    const csrfHeader = response.headers["x-csrf-token"];
    if (csrfHeader && typeof csrfHeader === "string") {
      setClientCsrfToken(csrfHeader);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (!originalRequest || !error.response) {
      return Promise.reject(error);
    }

    if (error.response.status === 401 && !originalRequest._retry) {
      if (isRefreshingMarketing) {
        return new Promise((resolve, reject) => {
          failedMarketingQueue.push({ resolve, reject });
        })
          .then(() => marketingApi(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshingMarketing = true;

      const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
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
          const newCsrf = refreshResponse.headers["x-csrf-token"];
          if (newCsrf && typeof newCsrf === "string") {
            setClientCsrfToken(newCsrf);
          }
          processMarketingQueue(null);
          return marketingApi(originalRequest);
        } else {
          processMarketingQueue(error);
          return Promise.reject(error);
        }
      } catch (refreshErr) {
        processMarketingQueue(refreshErr);
        return Promise.reject(refreshErr);
      } finally {
        isRefreshingMarketing = false;
      }
    }

    return Promise.reject(error);
  }
);

