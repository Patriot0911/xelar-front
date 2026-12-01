import axios from 'axios';
import { apiClient, apiConfig } from '../api-client';
import { expectArray, expectObject } from '@/lib/errors';
import {
  IAuthMeResponse,
  IAuthResponseModel,
  ILoginByEmailModel,
  IOAuthCallbackPayload,
  IOAuthStartResponse,
  IRegisterByEmailModel,
  ISessionModel,
  IUpdateProfilePayload,
  TOAuthIntent,
  TOAuthProvider,
} from '../models/auth';

export const REFRESH_TOKEN_KEY = 'refresh_token';
export const ACCESS_TOKEN_KEY = 'access_token';

const OAUTH_START_PATHS: Record<string, string | undefined> = {
  'discord:login': '/api/auth/discord/start',
  'discord:link': '/api/auth/discord/link/start',
  'twitch:link': '/api/auth/twitch/link/start',
};

export enum AuthQueryKey {
  Me = 'me',
  Sessions = 'sessions',
};

class AuthService {
  private static token: string | null = null;

  static setToken(token: string | null) {
    AuthService.token = token;
  }
  static updateTokens(accessToken: string, refreshToken?: string) {
    AuthService.setToken(accessToken);
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  }
  static clearTokens() {
    AuthService.setToken(null);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  static getToken(): string | null {
    return AuthService.token;
  }

  static async refreshToken(): Promise<IAuthResponseModel> {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }
    return axios.post('/api/auth/refresh', {}, {
      ...apiConfig,
      headers: {
        Authorization: `Bearer ${refreshToken}`,
      },
    });
  }

  static startOAuth(provider: TOAuthProvider, intent: TOAuthIntent): Promise<IOAuthStartResponse> {
    const path = OAUTH_START_PATHS[`${provider}:${intent}`];
    if (!path) {
      return Promise.reject(new Error(`Unsupported OAuth flow: ${provider} ${intent}`));
    }
    return apiClient.post(path).then(expectObject<IOAuthStartResponse>(path));
  }

  static discordCallback({ code, state }: IOAuthCallbackPayload): Promise<IAuthResponseModel> {
    return apiClient.get('/api/auth/discord/authorize', { params: { code, state } });
  }

  static loginByEmail(payload: ILoginByEmailModel): Promise<IAuthResponseModel> {
    return apiClient.post('/api/auth/login/email', payload);
  }

  static registerByEmail(payload: IRegisterByEmailModel): Promise<IAuthResponseModel> {
    return apiClient.post('/api/auth/register/email', payload);
  }

  static getMeUser(): Promise<IAuthMeResponse> {
    return apiClient.get('/api/auth/me').then(expectObject<IAuthMeResponse>('/api/auth/me'));
  }

  static logout(): Promise<void> {
    return apiClient.post('/api/auth/logout');
  }

  static updateProfile(payload: IUpdateProfilePayload): Promise<void> {
    return apiClient.patch('/api/auth/me', payload);
  }

  static getSessions(): Promise<ISessionModel[]> {
    return apiClient.get('/api/auth/sessions').then(expectArray<ISessionModel[]>('/api/auth/sessions'));
  }

  static revokeSession(sessionId: string): Promise<boolean> {
    return apiClient.delete(`/api/auth/sessions/${sessionId}`);
  }

  static unlinkDiscord(): Promise<void> {
    return apiClient.delete('/api/auth/discord/unlink');
  }

  static linkDiscord(payload: IOAuthCallbackPayload): Promise<void> {
    return apiClient.post('/api/auth/discord/link', payload);
  }

  static linkTwitch(payload: IOAuthCallbackPayload): Promise<void> {
    return apiClient.post('/api/auth/twitch/link', payload);
  }

  static unlinkTwitch(): Promise<void> {
    return apiClient.delete('/api/auth/twitch/unlink');
  }

  static setTwitchPersonalAuth(enabled: boolean): Promise<void> {
    return apiClient.patch('/api/auth/twitch/authorization', { enabled });
  }
}

export default AuthService;
