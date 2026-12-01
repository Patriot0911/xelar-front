import { useMutation } from '@tanstack/react-query';
import { ApiError } from '@/lib/errors';
import { IStartOAuthPayload } from '@/lib/models/auth';
import { startOAuth } from '@/lib/oauth';

/** Requests a provider URL with a fresh `state` and navigates the tab to it. */
const useStartOAuthMutation = () => {
  return useMutation<void, ApiError, IStartOAuthPayload>({
    meta: { errorMessage: 'Could not start authorization. Please try again.' },
    mutationFn: ({ provider, intent }) => startOAuth(provider, intent),
  });
};

export default useStartOAuthMutation;
