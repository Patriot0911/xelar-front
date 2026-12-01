'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LuCheck, LuX, LuArrowLeft } from 'react-icons/lu';
import styles from './page.module.scss';
import { useAppDispatch } from '@/hooks/redux';
import useDiscordCodeMutation from '@/hooks/mutations/auth/useDiscordCodeMutation';
import useLinkDiscordMutation from '@/hooks/mutations/auth/useLinkDiscordMutation';
import Loading from '@/components/ui/Loading';
import { takePendingOAuth } from '@/lib/oauth';
import { OAUTH_STATE_MISMATCH_MESSAGE } from '@/lib/constants/oauth';
import { TOAuthIntent } from '@/lib/models/auth';

type Status = 'loading' | 'success' | 'error';

export function DiscordCallbackContent() {
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const discordCodeMutation = useDiscordCodeMutation();
  const linkDiscordMutation = useLinkDiscordMutation();

  const [status, setStatus] = useState<Status>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [intent, setIntent] = useState<TOAuthIntent | null>(null);
  const called = useRef(false);

  useEffect(() => {
    if (called.current) return;
    called.current = true;

    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');
    // Login vs link comes from the flow this tab started, never from the URL.
    const pending = takePendingOAuth('discord', state);

    if (error || !code) {
      setStatus('error');
      setErrorMsg(error === 'access_denied' ? 'Access denied by Discord.' : 'Missing authorization code.');
      return;
    }

    if (!pending || !state) {
      setStatus('error');
      setErrorMsg(OAUTH_STATE_MISMATCH_MESSAGE);
      return;
    }

    setIntent(pending.intent);
    if (pending.intent === 'link') {
      linkDiscordMutation.mutate({ code, state });
    } else {
      discordCodeMutation.mutate({ code, state });
    }
  }, [searchParams, dispatch, router]);

  const activeMutation = intent === 'link' ? linkDiscordMutation : discordCodeMutation;

  useEffect(() => {
    if (activeMutation.isPending || activeMutation.isIdle) return;

    if (activeMutation.isError) {
      setStatus('error');
      setErrorMsg(activeMutation.error?.message ?? 'Internal server error. Please try again later');
      return;
    }

    if (activeMutation.isSuccess) {
      setStatus('success');

      redirectTimer.current = setTimeout(
        () => router.replace('/dashboard'), 1500
      );

      return () => {
        if (redirectTimer.current) {
          clearTimeout(redirectTimer.current);
          redirectTimer.current = null;
        }
      };
    }
  }, [activeMutation.status]);

  return (
    <div className={styles.page}>
      <div className={styles.bgAura} aria-hidden="true">
        <div className={styles.aura} />
        <div className={styles.aura} />
      </div>

      <div className={styles.card}>
        {status === 'loading' && (
          <Loading
            type="card"
            tone="discord"
            title={intent === 'link' ? 'Linking Discord…' : 'Connecting Discord…'}
            description="Verifying your account, hold on."
          />
        )}

        {status === 'success' && (
          <div className={styles.success}>
            <div className={styles.checkCircle}>
              <LuCheck size={30} />
            </div>
            <p className={styles.title}>You&apos;re in!</p>
            <p className={styles.sub}>Redirecting to your dashboard…</p>
          </div>
        )}

        {status === 'error' && (
          <div className={styles.error}>
            <div className={styles.errorIcon}>
              <LuX size={26} />
            </div>
            <p className={styles.title}>Something went wrong</p>
            <p className={styles.sub}>{errorMsg}</p>
            <a href="/auth" className={styles.retryLink}>
              <LuArrowLeft size={14} />
              Back to sign in
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
