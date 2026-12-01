export type TOAuthProvider = 'discord' | 'twitch';
export type TOAuthIntent = 'login' | 'link';

export interface IOAuthStartResponse {
  url: string;
  state: string;
}

export interface IOAuthCallbackPayload {
  code: string;
  state: string;
}

export interface IStartOAuthPayload {
  provider: TOAuthProvider;
  intent: TOAuthIntent;
}
