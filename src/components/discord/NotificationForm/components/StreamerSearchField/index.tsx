'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { LuSearch, LuX, LuLoader, LuRadio } from 'react-icons/lu';
import TwitchAppService from '@/lib/services/twitch-app.service';
import { getFieldFeedback } from '@/lib/field-feedback';
import type { ITwitchChannelModel } from '@/lib/models/twitch/twitch-channel.model';
import styles from './styles.module.scss';

const DEBOUNCE_MS = 350;
const MIN_LENGTH = 3;

interface IStreamerSearchFieldProps {
  /** Pre-selected streamer (e.g. when duplicating a notification). Read once on mount. */
  initialChannel?: ITwitchChannelModel | null;
}

const StreamerSearchField = ({ initialChannel = null }: IStreamerSearchFieldProps) => {
  const { control, formState: { isSubmitted } } = useFormContext<{ broadcasterId: string }>();
  const { field, fieldState: { error, isDirty, isTouched } } = useController({ name: 'broadcasterId', control });
  const { showError, state } = getFieldFeedback({
    hasError: Boolean(error),
    hasValue: Boolean(field.value),
    isDirty,
    isTouched,
    isSubmitted,
  });

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ITwitchChannelModel[]>([]);
  const [selected, setSelected] = useState<ITwitchChannelModel | null>(initialChannel);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const search = useCallback(async (q: string) => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setIsLoading(true);
    try {
      const res = await TwitchAppService.searchChannels(q, abortRef.current.signal);
      setResults(res.items);
      setIsOpen(res.items.length > 0);
    } catch (e: unknown) {
      if ((e as { code?: string }).code !== 'ERR_CANCELED') {
        setResults([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!query.trim() || query.length < MIN_LENGTH) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setResults([]);
      setIsOpen(false);
      setIsLoading(false);
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(query), DEBOUNCE_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, search]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleSelect = (channel: ITwitchChannelModel) => {
    setSelected(channel);
    field.onChange(channel.broadcasterId);
    field.onBlur(); // picking a result is "leaving" the field — validate it, like FormSelect does
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  const handleClear = () => {
    setSelected(null);
    field.onChange('');
    setQuery('');
    setResults([]);
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <div className={styles.labelRow}>
        <label className={styles.label}>Streamer</label>
      </div>

      {selected ? (
        <div className={styles.selectedCard} data-state={state}>
          {selected.thumbnailUrl ? (
            <img
              src={selected.thumbnailUrl}
              alt={selected.displayName}
              className={styles.selectedAvatar}
              width={32}
              height={32}
            />
          ) : (
            <div className={styles.selectedAvatarFallback}>
              {selected.displayName[0].toUpperCase()}
            </div>
          )}
          <div className={styles.selectedMeta}>
            <span className={styles.selectedName}>{selected.displayName}</span>
            <span className={styles.selectedLogin}>{selected.broadcasterLogin}</span>
          </div>
          {selected.isLive && (
            <span className={styles.liveBadge}>
              <LuRadio size={9} />
              LIVE
            </span>
          )}
          <button
            type="button"
            className={styles.clearBtn}
            onClick={handleClear}
            aria-label="Clear selection"
          >
            <LuX size={14} />
          </button>
        </div>
      ) : (
        <div
          className={styles.inputWrap}
          data-state={showError ? 'error' : undefined}
          data-open={(isOpen && results.length > 0) || undefined}
        >
          <LuSearch size={14} className={styles.searchIcon} />
          <input
            ref={field.ref}
            name={field.name}
            aria-invalid={showError}
            aria-label="Streamer"
            className={styles.input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by streamer name…"
            autoComplete="off"
            onFocus={() => results.length > 0 && setIsOpen(true)}
          />
          {isLoading && <LuLoader size={14} className={styles.loader} />}
        </div>
      )}

      {isOpen && results.length > 0 && (
        <div className={styles.dropdown}>
          {results.map((ch) => (
            <button
              key={ch.broadcasterId}
              type="button"
              className={styles.option}
              onClick={() => handleSelect(ch)}
            >
              {ch.thumbnailUrl ? (
                <img
                  src={ch.thumbnailUrl}
                  alt={ch.displayName}
                  className={styles.optionAvatar}
                  width={28}
                  height={28}
                />
              ) : (
                <div className={styles.optionAvatarFallback}>
                  {ch.displayName[0].toUpperCase()}
                </div>
              )}
              <div className={styles.optionMeta}>
                <span className={styles.optionName}>{ch.displayName}</span>
                <span className={styles.optionLogin}>{ch.broadcasterLogin}</span>
              </div>
              {ch.isLive && (
                <span className={styles.liveBadge}>
                  <LuRadio size={9} />
                  LIVE
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <span className={styles.hint}>
        Type at least {MIN_LENGTH} characters to search. The broadcaster ID is set automatically.
      </span>
    </div>
  );
};

export default StreamerSearchField;
