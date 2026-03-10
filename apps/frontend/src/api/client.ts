// API client
import axios, { AxiosError, AxiosInstance } from "axios";
import { useAuthStore } from "../store/auth.store";
import type { ApiErrorResponse, AuthLoginResponse } from "../types/api.types";

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

export const api: AxiosInstance = axios.create({
  baseURL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

function enqueueRefresh(cb: (token: string | null) => void) {
  refreshQueue.push(cb);
}
function flushQueue(token: string | null) {
  for (const cb of refreshQueue) cb(token);
  refreshQueue = [];
}

async function doRefresh(): Promise<AuthLoginResponse> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) throw new Error("No refresh token");

  // Importante: refresh NO debe usar interceptor de Authorization (pero no molesta).
  const res = await axios.post<AuthLoginResponse>(
    `${baseURL}/auth/refresh`,
    { refreshToken },
    { timeout: 20000 }
  );
  return res.data;
}

api.interceptors.response.use(
  (res) => res,
  async (err: AxiosError<ApiErrorResponse>) => {
    const original = err.config as any;
    const status = err.response?.status;

    // Evitar loops
    if (status !== 401 || original?._retry) {
      return Promise.reject(err);
    }

    original._retry = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        enqueueRefresh((token) => {
          if (!token) return reject(err);
          original.headers = original.headers ?? {};
          original.headers.Authorization = `Bearer ${token}`;
          resolve(api(original));
        });
      });
    }

    isRefreshing = true;
    try {
      const data = await doRefresh();
      useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);

      flushQueue(data.accessToken);

      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch (e) {
      flushQueue(null);
      useAuthStore.getState().logout();
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);