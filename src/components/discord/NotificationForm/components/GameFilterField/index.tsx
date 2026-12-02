'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { LuSearch, LuX, LuLoader } from 'react-icons/lu';
import TwitchAppService from '@/lib/services/twitch-app.service';
import useGameNamesQuery from '@/hooks/queries/twitch/useGameNamesQuery';
import type { ITwitchCategoryModel } from '@/lib/models/twitch/twitch-category.model';
import PortalDropdown from '@/components/ui/PortalDropdown';
import useOnClickOutside from '@/hooks/shared/useOnClickOutside';
import { cn } from '@/lib/utils';
import styles from './styles.module.scss';

const DEBOUNCE_MS = 350;
const MIN_LENGTH = 1;
// Keep in sync with `max-height` of `.dropdown` in styles.module.scss — used to decide whether to open upwards.
const DROPDOWN_MAX_HEIGHT = 250;

const GameFilterField = () => {
  const { control } = useFormContext<{ gameFilters: string[] }>();
  const { field } = useController({ name: 'gameFilters', control });

  const selectedIds = field.value ?? [];

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ITwitchCategoryModel[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [nameCache, setNameCache] = useState<Record<string, ITwitchCategoryModel>>({});

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // The input box — the results list is aligned to it (not to the whole field with chips and hint).
  const anchorRef = useRef<HTMLDivElement>(null);
  // The results list in its portal — counted as "inside" for click-outside.
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unresolvedIds = useMemo(
    () => selectedIds.filter((id) => !nameCache[id]),
    [selectedIds, nameCache],
  );
  const { data: resolvedGames } = useGameNamesQuery(unresolvedIds);

  useEffect(() => {
    if (!resolvedGames?.length) return;
    setNameCache((prev) => {
      const next = { ...prev };
      resolvedGames.forEach((g) => { next[g.id] = g; });
      return next;
    });
  }, [resolvedGames]);

  const search = useCallback(async (q: string) => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setIsLoading(true);
    try {
      const res = await TwitchAppService.searchCategories(q, abortRef.current.signal);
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

  const close = useCallback(() => setIsOpen(false), []);

  useOnClickOutside([rootRef, dropdownRef], close);

  const handleSelect = (game: ITwitchCategoryModel) => {
    if (selectedIds.includes(game.id)) {
      field.onChange(selectedIds.filter((id) => id !== game.id));
    } else {
      field.onChange([...selectedIds, game.id]);
      setNameCache((prev) => ({ ...prev, [game.id]: game }));
    }
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  const handleRemove = (gameId: string) => {
    field.onChange(selectedIds.filter((id) => id !== gameId));
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <div className={styles.labelRow}>
        <label className={styles.label}>Game filters</label>
      </div>

      {selectedIds.length > 0 && (
        <div className={styles.chips}>
          {selectedIds.map((id) => (
            <span key={id} className={styles.chip}>
              {nameCache[id]?.boxArtUrl && (
                <img src={nameCache[id].boxArtUrl} alt="" className={styles.chipArt} width={16} height={22} />
              )}
              {nameCache[id]?.name ?? id}
              <button
                type="button"
                className={styles.chipRemove}
                onClick={() => handleRemove(id)}
                aria-label="Remove filter"
              >
                <LuX size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div
        ref={anchorRef}
        className={styles.inputWrap}
        // The list lives in a portal, so focus leaves the field while it's open — keep the focus look.
        data-open={(isOpen && results.length > 0) || undefined}
      >
        <LuSearch size={14} className={styles.searchIcon} />
        <input
          className={styles.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a game/category to add a filter…"
          autoComplete="off"
          onFocus={() => results.length > 0 && setIsOpen(true)}
        />
        {isLoading && <LuLoader size={14} className={styles.loader} />}
      </div>

      <PortalDropdown
        anchorRef={anchorRef}
        contentRef={dropdownRef}
        isOpen={isOpen && results.length > 0}
        maxHeight={DROPDOWN_MAX_HEIGHT}
        onScrollOutside={close}
      >
        <div className={styles.dropdown} role="listbox" aria-multiselectable>
          {results.map((game) => {
            const isSelected = selectedIds.includes(game.id);

            return (
              <button
                key={game.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={cn(styles.option, isSelected && styles['option__selected'])}
                onClick={() => handleSelect(game)}
              >
                {game.boxArtUrl && (
                  <img src={game.boxArtUrl} alt="" className={styles.optionArt} width={24} height={32} />
                )}
                <span className={styles.optionName}>{game.name}</span>
              </button>
            );
          })}
        </div>
      </PortalDropdown>

      <span className={styles.hint}>
        Leave empty to send this notification for every game. Add one or more games to only notify when the stream starts under a matching category.
      </span>
    </div>
  );
};

export default GameFilterField;
