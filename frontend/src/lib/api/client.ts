import axios, { AxiosInstance, AxiosError } from "axios";
import { runtimeConfig } from "@/config/runtime-config";
import { authStorage } from "@/features/auth/storage/auth-storage";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuthRedirect?: boolean;
  }
  export interface InternalAxiosRequestConfig {
    skipAuthRedirect?: boolean;
  }
}

let redirectingToLogin = false;

let watchToken: string | undefined;

/**
 * This page only watches a match (`/far/<token>/screen`): whatever it asks of
 * a match it asks with the link's own token, never with the sign-in of whoever
 * opened it, and it can only read. Returns the way back.
 */
export function watchOnlyClient(token: string): () => void {
  watchToken = token;
  return () => {
    if (watchToken === token) watchToken = undefined;
  };
}

const apiClient: AxiosInstance = axios.create({
  baseURL: runtimeConfig.apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = authStorage.getToken();
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      if (watchToken) {
        if ((config.method ?? "get").toLowerCase() !== "get") {
          return Promise.reject(new Error("This page can only watch"));
        }
        if (config.url?.startsWith("/live-game-sessions/")) {
          config.headers.Authorization = `Bearer ${watchToken}`;
          config.skipAuthRedirect = true;
        }
      }
    }

    // For FormData requests, remove the default JSON Content-Type header
    // and let the browser/Axios add the correct multipart boundary
    if (config.data instanceof FormData) {
      config.headers.delete("Content-Type");
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    if (
      error.response?.status === 401 &&
      !error.config?.skipAuthRedirect &&
      typeof window !== "undefined"
    ) {
      authStorage.clear();
      if (window.location.pathname !== "/login" && !redirectingToLogin) {
        redirectingToLogin = true;
        window.location.href = "/login";
      }
    }

    const message =
      error.response?.data || error.message || "An error occurred";
    console.error("API Error:", message);
    return Promise.reject(error);
  },
);

export default apiClient;
