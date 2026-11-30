import { LuBadgeCheck, LuFlame } from 'react-icons/lu';
import { getInitials } from '@/lib/utils';
import { IStreamerCardProps } from './StreamerCard';

import styles from './styles.module.scss';

/**
 * Translucent tile in the style of `DiscordGuildCard`: logo on top, the nickname as the focus.
 * No per-streamer numbers on purpose — the ranking stays server-side. Hover lights up the edge.
 */
const StreamerCard = ({ streamer, isClone = false }: IStreamerCardProps) => {
  const { twitchLogin, displayName, profileImageUrl, isPartner, isTopActive } = streamer;

  return (
    <a
      href={`https://www.twitch.tv/${encodeURIComponent(twitchLogin)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.card}
      data-top={isTopActive}
      tabIndex={isClone ? -1 : undefined}
      aria-label={`${displayName} on Twitch`}
    >
      <span className={styles.glow} aria-hidden="true" />

      <span className={styles.avatar}>
        {profileImageUrl
          ? <img src={profileImageUrl} alt="" width={52} height={52} loading="lazy" decoding="async" />
          : <span className={styles.initials}>{getInitials(displayName)}</span>}
        {isTopActive && (
          <span className={styles.topPip} title="Most active streamer">
            <LuFlame size={11} aria-hidden="true" />
          </span>
        )}
      </span>

      <span className={styles.info}>
        <span className={styles.name}>
          <span className={styles.nameText}>{displayName}</span>
          {isPartner && <LuBadgeCheck className={styles.partner} size={16} aria-label="Twitch Partner" />}
        </span>
        <span className={styles.login}>
          {isTopActive ? <span className={styles.top}>Top active</span> : `@${twitchLogin}`}
        </span>
      </span>
    </a>
  );
}

export default StreamerCard;
