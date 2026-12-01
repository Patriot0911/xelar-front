import axios, { AxiosResponse } from 'axios';
import AuthService, { REFRESH_TOKEN_KEY } from './services/auth.service';
import { IGenericAxiosResponse } from './models/generic-response.model';
import { IAuthResponseModel } from './models/auth';
import { getGlobalStore } from '../store/storeRef';
import { logout } from '@/store/slices/authSlice';
import { toApiError } from './errors/api-error';

let isRefreshing = false;
let queue: (() => void)[] = [];

const CROSS_TAB_REFRESH_WAIT_MS = 750;

/**
 * Refresh tokens are single-use: the API rotates them and refuses an already-used one. All tabs share
 * the refresh token in localStorage, so when two tabs refresh at once the slower one is refused. If
 * another tab has stored a newer token by then (or shortly after), retry once with it instead of
 * signing the user out.
 */
async function refreshTokensAcrossTabs(): Promise<IAuthResponseModel> {
  const usedToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  try {
    return await AuthService.refreshToken();
  } catch (err) {
    let latest = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (latest === usedToken) {
      await new Promise((resolve) => setTimeout(resolve, CROSS_TAB_REFRESH_WAIT_MS));
      latest = localStorage.getItem(REFRESH_TOKEN_KEY);
    }
    if (latest && latest !== usedToken) {
      return AuthService.refreshToken();
    }
    throw err;
  }
}

export const apiConfig = {
  baseURL: process.env.NEXT_PUBLIC_API_URL,
};
export const apiClient = axios.create(apiConfig);

// Auth interceptor
apiClient.interceptors.request.use((config) => {
  const token = AuthService.getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Response interceptor
apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    AuthService.setToken(null);

    original._retry = true;

    if (isRefreshing) {
      await new Promise<void>((resolve) => queue.push(resolve));
      return apiClient(original);
    }

    isRefreshing = true;

    try {
      const { data: { data, } } = <IGenericAxiosResponse<IAuthResponseModel>> (await refreshTokensAcrossTabs() as unknown);

      AuthService.updateTokens(data.tokens.accessToken, data.tokens.refreshToken);
      queue.forEach((cb) => cb());
      queue = [];

      return apiClient(original);
    } catch(err) {
      getGlobalStore()?.dispatch(logout());
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    if (typeof response?.status !== 'number' || !response?.headers) {
      return response;
    }
    return response.data?.data ?? response.data;
  },
  // Every request rejects with an ApiError whose `message` is safe to show (see lib/errors/api-error.ts).
  (error: unknown) => Promise.reject(toApiError(error)),
);
