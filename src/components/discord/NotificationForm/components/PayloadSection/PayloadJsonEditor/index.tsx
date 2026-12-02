'use client';

import { useDeferredValue, useMemo, useRef } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { LuBraces, LuCircleAlert, LuCircleCheck } from 'react-icons/lu';
import Button from '@/components/ui/buttons/Button';
import { getFieldFeedback } from '@/lib/field-feedback';
import { NOTIFICATION_TEMPLATE_VARIABLES } from '@/lib/constants/guild-notifications';
import { validatePayloadJson } from '../../../discord-message.schema';
import type { TNotificationFormBase } from '../../../notification-form.scheme';
import { IPayloadJsonEditorProps } from './PayloadJsonEditor';

import styles from './styles.module.scss';

const MAX_LISTED_ERRORS = 6;

/**
 * Raw Discord message payload editor (`content`, `embeds`, and `username` / `avatar_url` for webhooks).
 * Validates against the same rules as the API while typing; the full problem list is shown here, because the
 * footer summary only names the field.
 */
const PayloadJsonEditor = ({ notificationType }: IPayloadJsonEditorProps) => {
  const { control, formState: { isSubmitted } } = useFormContext<TNotificationFormBase>();
  const { field, fieldState: { isTouched, isDirty } } = useController({ control, name: 'payloadJson' });
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const text = field.value ?? '';
  const deferredText = useDeferredValue(text);
  const { parsed, errors } = useMemo(
    () => validatePayloadJson(deferredText, notificationType),
    [deferredText, notificationType],
  );
  const isSyntaxValid = parsed !== undefined;

  // Same rule as every other field, but driven by the live check, not the form's last validation run.
  const { showError, showValid, state } = getFieldFeedback({
    hasError: errors.length > 0,
    hasValue: !!text.trim(),
    isDirty,
    isTouched,
    isSubmitted,
  });

  const handleFormat = () => {
    if (isSyntaxValid) field.onChange(JSON.stringify(parsed, null, 2));
  };

  const insertVariable = (name: string) => {
    const token = `\${${name}}`;
    const el = textareaRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    field.onChange(text.slice(0, start) + token + text.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  return (
    <div className={styles.root}>
      <div className={styles.labelRow}>
        <label htmlFor="payloadJson" className={styles.label}>Message payload</label>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<LuBraces size={13} />}
          onClick={handleFormat}
          disabled={!isSyntaxValid}
        >
          Format
        </Button>
      </div>

      <div className={styles.control} data-state={state}>
        <textarea
          id="payloadJson"
          ref={(el) => {
            textareaRef.current = el;
            field.ref(el);
          }}
          name={field.name}
          value={text}
          onChange={(e) => field.onChange(e.target.value)}
          onBlur={field.onBlur}
          className={styles.textarea}
          rows={16}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          wrap="off"
          placeholder={'{\n  "content": "${streamerName} is live!",\n  "embeds": [{ "title": "${streamTitle}" }]\n}'}
          aria-invalid={showError}
          aria-describedby="payloadJson-status"
        />
      </div>

      <div id="payloadJson-status" className={styles.status} aria-live="polite">
        {showError && (
          <ul className={styles.errors}>
            {errors.slice(0, MAX_LISTED_ERRORS).map((error) => (
              <li key={error} className={styles.error}>
                <LuCircleAlert size={12} aria-hidden />
                <span>{error}</span>
              </li>
            ))}
            {errors.length > MAX_LISTED_ERRORS && (
              <li className={styles.more}>and {errors.length - MAX_LISTED_ERRORS} more</li>
            )}
          </ul>
        )}
        {showValid && (
          <span className={styles.valid}>
            <LuCircleCheck size={12} aria-hidden />
            Valid payload
          </span>
        )}
      </div>

      <div className={styles.variables}>
        <span className={styles.hint}>
          Same format as Discord&apos;s message JSON{notificationType === 'webhook' ? ' (username and avatar_url included)' : ''}.
          Click a variable to insert it at the cursor:
        </span>
        <div className={styles.variableList}>
          {NOTIFICATION_TEMPLATE_VARIABLES.map(({ name, description }) => (
            <button
              key={name}
              type="button"
              className={styles.variable}
              title={description}
              onClick={() => insertVariable(name)}
            >
              {`\${${name}}`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PayloadJsonEditor;
