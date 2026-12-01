import AuthService from './services/auth.service';
import { TOAuthIntent, TOAuthProvider } from './models/auth';

interface IPendingOAuth {
  provider: TOAuthProvider;
  intent: TOAuthIntent;
  state: string;
}

const PENDING_OAUTH_KEY = 'xelar_oauth_pending';

/**
 * Starts an OAuth flow. The API issues a single-use `state`; it is kept in this tab's sessionStorage and
 * must come back unchanged on the callback. A callback link crafted from someone else's authorization
 * carries a state this tab never started, so it is refused before its code reaches the API.
 */
export async function startOAuth(provider: TOAuthProvider, intent: TOAuthIntent): Promise<void> {
  const { url, state } = await AuthService.startOAuth(provider, intent);
  const pending: IPendingOAuth = { provider, intent, state };
  sessionStorage.setItem(PENDING_OAUTH_KEY, JSON.stringify(pending));
  window.location.assign(url);
}

/** Returns the flow this tab started if the callback's `state` matches it, and forgets it either way. */
export function takePendingOAuth(provider: TOAuthProvider, callbackState: string | null): IPendingOAuth | null {
  const raw = sessionStorage.getItem(PENDING_OAUTH_KEY);
  sessionStorage.removeItem(PENDING_OAUTH_KEY);
  if (!raw || !callbackState) return null;

  try {
    const pending = JSON.parse(raw) as IPendingOAuth;
    return pending.provider === provider && pending.state === callbackState ? pending : null;
  } catch {
    return null;
  }
}
