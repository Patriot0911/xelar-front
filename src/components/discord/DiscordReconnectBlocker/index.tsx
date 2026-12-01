'use client';

import { LuUnplug } from 'react-icons/lu';
import useStartOAuthMutation from '@/hooks/mutations/auth/useStartOAuthMutation';

import styles from './styles.module.scss';

const DiscordReconnectBlocker = () => {
  const startOAuthMutation = useStartOAuthMutation();

  return (
    <div className={styles.blocker}>
      <div className={styles.card}>
        <div className={styles.iconWrap}>
          <LuUnplug size={28} />
        </div>
        <h3 className={styles.title}>Discord reconnection required</h3>
        <p className={styles.description}>
          Your Discord access has expired or was revoked. Reconnect your Discord account to continue.
        </p>
        <button
          type="button"
          className={styles.button}
          disabled={startOAuthMutation.isPending}
          onClick={() => startOAuthMutation.mutate({ provider: 'discord', intent: 'login' })}
        >
          Reconnect Discord
        </button>
      </div>
    </div>
  );
};

export default DiscordReconnectBlocker;
