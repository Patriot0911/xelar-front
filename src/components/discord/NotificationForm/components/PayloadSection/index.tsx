'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import { useController, useFieldArray, useFormContext } from 'react-hook-form';
import { Path } from 'react-hook-form';
import { LuBraces, LuLayoutPanelTop, LuPlus, LuTrash2 } from 'react-icons/lu';
import FormInput from '@/components/ui/FormInput';
import Notice from '@/components/ui/Notice';
import Tabs from '@/components/ui/Tabs';
import { TabItem } from '@/components/ui/Tabs/Tabs';
import Switch from '@/components/ui/Switch';
import Checkbox from '@/components/ui/Checkbox';
import Button from '@/components/ui/buttons/Button';
import IconButton from '@/components/ui/buttons/IconButton';
import { cn } from '@/lib/utils';
import RoleMentionPicker from '../RoleMentionPicker';
import MentionEditor from './MentionEditor';
import PayloadJsonEditor from './PayloadJsonEditor';
import { validatePayloadJson } from '../../discord-message.schema';
import {
  PAYLOAD_DEFAULT_VALUES,
  buildNotificationPayload,
  getVisualEditorLosses,
  parsePayloadToFormValues,
  payloadToJson,
} from '../../notification-payload';
import type { TNotificationFormBase, TPayloadEditorMode } from '../../notification-form.scheme';
import styles from './styles.module.scss';

const DEFAULT_EMBED_COLOR = '#5865F2';

const MODE_TABS: TabItem<TPayloadEditorMode>[] = [
  { key: 'visual', label: 'Visual', icon: <LuLayoutPanelTop size={13} /> },
  { key: 'json',   label: 'JSON',   icon: <LuBraces size={13} /> },
];

const MAX_LISTED_LOSSES = 5;

// Embed block open / close: height, fade and the parent's 12px flex gap animate together, so nothing
// jumps at the end. Content is clipped except when fully open (`data-embed-settled`): clipping is needed for the
// whole open and close (exit) animation, and lifting it once open keeps focus rings near the edge intact.
const EMBED_TRANSITION = { duration: 0.28, ease: [0.2, 0.7, 0.2, 1] } as const;
const EMBED_COLLAPSE: Variants = {
  collapsed: { height: 0, opacity: 0, marginTop: -12 },
  expanded: { height: 'auto', opacity: 1, marginTop: 0 },
};

/**
 * Embed colour on its own row: label above, then the picker box (same height as the other fields)
 * with the "Enable" switch next to it. The picker stays visible but disabled while the colour is off,
 * so the row keeps its height when toggled.
 */
const ColorField = () => {
  const { control } = useFormContext<TNotificationFormBase>();
  const { field: colorField }   = useController({ control, name: 'embedColor' });
  const { field: enabledField } = useController({ control, name: 'embedColorEnabled' });
  const isEnabled = !!enabledField.value;
  const color = colorField.value || DEFAULT_EMBED_COLOR;

  return (
    <div className={styles.colorField}>
      <span className={styles.colorLabelText}>Color</span>
      <div className={styles.colorRow}>
        <label
          className={cn(styles.colorPickerWrapper, !isEnabled && styles.colorPickerDisabled)}
          data-disabled={!isEnabled || undefined}
        >
          <input
            type="color"
            className={styles.colorInput}
            value={color}
            disabled={!isEnabled}
            aria-label="Embed color"
            onChange={(e) => colorField.onChange(e.target.value)}
          />
          <span className={styles.colorHex}>{isEnabled ? color : 'Discord default'}</span>
        </label>
        <Switch
          variant="inline"
          label="Enable"
          checked={isEnabled}
          onChange={enabledField.onChange}
        />
      </div>
    </div>
  );
};

interface IPayloadSectionProps {
  notificationType: 'bot' | 'webhook';
  guildId: string;
}

/** Message fields: role mentions, content and the optional embed. Rendered inside the "Message" segment. */
const PayloadSection = ({ notificationType, guildId }: IPayloadSectionProps) => {
  const {
    control, register, watch, setValue, getValues, reset, trigger, formState: { isSubmitted },
  } = useFormContext<TNotificationFormBase>();
  const editorMode      = watch('editorMode');
  const embedEnabled    = watch('embedEnabled');
  const embedTimestamp  = watch('embedTimestamp');
  const reduceMotion    = useReducedMotion();
  const [isEmbedSettled, setIsEmbedSettled] = useState(false);
  const activeType      = notificationType;

  const { fields, append, remove } = useFieldArray<TNotificationFormBase, 'embedFields'>({
    control,
    name: 'embedFields',
  });

  // JSON → visual would drop these parts of the payload; the switch waits for the user's confirmation.
  const [pendingLosses, setPendingLosses] = useState<string[] | null>(null);
  const [switchError, setSwitchError]     = useState<string | null>(null);

  // Only the active editor holds the message: the other one is reset to its defaults, so its (hidden) values
  // never fail validation or get sent. `reset` keeps the rest of the form and its submit state as they are.
  const applyMessageValues = (message: Partial<TNotificationFormBase>) => {
    reset(
      { ...getValues(), ...message },
      { keepDefaultValues: true, keepIsSubmitted: true, keepSubmitCount: true, keepTouched: true },
    );
    if (isSubmitted) void trigger();
  };

  const switchToJson = () => {
    const payload = buildNotificationPayload(getValues(), activeType);
    applyMessageValues({
      ...PAYLOAD_DEFAULT_VALUES,
      embedFields: [],
      editorMode: 'json',
      payloadJson: Object.keys(payload).length > 0 ? payloadToJson(payload) : '',
    });
  };

  const switchToVisual = (force = false) => {
    const text = getValues('payloadJson');
    const { parsed } = validatePayloadJson(text, activeType);

    if (text.trim() && (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))) {
      setSwitchError('Fix the JSON first: the visual editor needs a valid JSON object.');
      return;
    }

    const losses = text.trim() ? getVisualEditorLosses(parsed, activeType) : [];
    if (losses.length > 0 && !force) {
      setPendingLosses(losses);
      return;
    }

    setPendingLosses(null);
    setSwitchError(null);
    applyMessageValues({
      ...(text.trim() ? parsePayloadToFormValues(parsed) : { ...PAYLOAD_DEFAULT_VALUES, embedFields: [] }),
      editorMode: 'visual',
      payloadJson: '',
    });
  };

  const handleModeChange = (mode: TPayloadEditorMode) => {
    if (mode === editorMode) return;
    if (mode === 'json') switchToJson();
    else switchToVisual();
  };

  return (
    // `data-embed-settled` lives on the parent: AnimatePresence renders the exiting block from a snapshot,
    // so a prop on the block itself would never switch back to "clip" during the close animation.
    <div className={styles.root} data-embed-settled={isEmbedSettled || undefined}>
      <Tabs<TPayloadEditorMode>
        items={MODE_TABS}
        value={editorMode}
        onChange={handleModeChange}
        label="Message editor"
        fullWidth
      />

      {switchError && editorMode === 'json' && (
        <Notice tone="warning" title="Can't switch to the visual editor">{switchError}</Notice>
      )}

      {pendingLosses && editorMode === 'json' && (
        <Notice tone="warning" title="The visual editor can't show part of this payload">
          <p className={styles.lossLead}>Switching drops:</p>
          <ul className={styles.lossList}>
            {pendingLosses.slice(0, MAX_LISTED_LOSSES).map((loss) => <li key={loss}><code>{loss}</code></li>)}
            {pendingLosses.length > MAX_LISTED_LOSSES && <li>and {pendingLosses.length - MAX_LISTED_LOSSES} more</li>}
          </ul>
          <div className={styles.lossActions}>
            <Button variant="secondary" size="sm" onClick={() => setPendingLosses(null)}>
              Keep JSON
            </Button>
            <Button variant="danger" size="sm" onClick={() => switchToVisual(true)}>
              Switch and drop
            </Button>
          </div>
        </Notice>
      )}

      <RoleMentionPicker guildId={guildId} />

      {editorMode === 'json' ? (
        <PayloadJsonEditor notificationType={activeType} />
      ) : (
        <>
          <MentionEditor
            name="content"
            label="Content"
            placeholder="Message text…"
            hint="Plain text message, max 2000 characters. Role and channel mentions are highlighted."
            rows={3}
            maxLength={2000}
            guildId={guildId}
            hideErrorMessage
          />

          {activeType === 'webhook' && (
            <div className={styles.row}>
              <FormInput<TNotificationFormBase>
                name="username"
                label="Username Override"
                placeholder="Custom username"
                hideOptionalFlag
                hint="Overrides the default webhook name."
                hideErrorMessage
              />
              <FormInput<TNotificationFormBase>
                name="avatarUrl"
                label="Avatar URL"
                type="url"
                placeholder="https://…"
                hideOptionalFlag
                hint="Overrides the default webhook avatar."
                hideErrorMessage
              />
            </div>
          )}

          <Switch
            label="Include embed"
            hint="A rich card under the message: title, colour, images, fields."
            checked={!!embedEnabled}
            onChange={(checked) => {
              // Clip right away on close — framer doesn't fire onAnimationStart for the exit animation.
              if (!checked) setIsEmbedSettled(false);
              setValue('embedEnabled', checked, { shouldValidate: isSubmitted, shouldDirty: true });
            }}
          />

          <AnimatePresence initial={false}>
            {embedEnabled && (
              <motion.div
                key="embed"
                className={styles.embedCollapse}
                variants={EMBED_COLLAPSE}
                initial="collapsed"
                animate="expanded"
                exit="collapsed"
                transition={reduceMotion ? { duration: 0 } : EMBED_TRANSITION}
                onAnimationStart={() => setIsEmbedSettled(false)}
                onAnimationComplete={(definition) => setIsEmbedSettled(definition === 'expanded')}
              >
                <div className={styles.embedForm}>
                  <FormInput<TNotificationFormBase>
                    name="embedTitle"
                    label="Embed title"
                    placeholder="Embed title"
                    maxLength={256}
                    hideOptionalFlag
                    hideErrorMessage
                  />

                  <ColorField />

                  <MentionEditor
                    name="embedDescription"
                    label="Description"
                    placeholder="Embed description"
                    hint="Role and channel mentions are highlighted."
                    rows={3}
                    maxLength={4096}
                    guildId={guildId}
                    hideErrorMessage
                  />

                  <FormInput<TNotificationFormBase>
                    name="embedUrl"
                    label="URL"
                    type="url"
                    placeholder="https://…"
                    hint="Makes the embed title a clickable link."
                    hideOptionalFlag
                    hideErrorMessage
                  />

                  <div className={styles.row}>
                    <FormInput<TNotificationFormBase>
                      name="embedAuthorName"
                      label="Author name"
                      placeholder="Author name"
                      maxLength={256}
                      hideOptionalFlag
                      hideErrorMessage
                    />
                    <FormInput<TNotificationFormBase>
                      name="embedAuthorIconUrl"
                      label="Author icon URL"
                      type="url"
                      placeholder="https://…"
                      hideOptionalFlag
                      hideErrorMessage
                    />
                  </div>

                  <FormInput<TNotificationFormBase>
                    name="embedAuthorUrl"
                    label="Author URL"
                    type="url"
                    placeholder="https://…"
                    hint="Makes the author name a clickable link."
                    hideOptionalFlag
                    hideErrorMessage
                  />

                  <div className={styles.row}>
                    <FormInput<TNotificationFormBase>
                      name="embedThumbnailUrl"
                      label="Thumbnail URL"
                      type="url"
                      placeholder="https://…"
                      hint="Small image in the top-right corner."
                      hideOptionalFlag
                      hideErrorMessage
                    />
                    <FormInput<TNotificationFormBase>
                      name="embedImageUrl"
                      label="Image URL"
                      type="url"
                      placeholder="https://…"
                      hint="Large image at the bottom of the embed."
                      hideOptionalFlag
                      hideErrorMessage
                    />
                  </div>

                  <div className={styles.row}>
                    <FormInput<TNotificationFormBase>
                      name="embedFooterText"
                      label="Footer text"
                      placeholder="Footer text"
                      maxLength={2048}
                      hideOptionalFlag
                      hideErrorMessage
                    />
                    <FormInput<TNotificationFormBase>
                      name="embedFooterIconUrl"
                      label="Footer icon URL"
                      type="url"
                      placeholder="https://…"
                      hideOptionalFlag
                      hideErrorMessage
                    />
                  </div>

                  <div className={styles.embedToggleRow}>
                    <Switch
                      variant="inline"
                      label="Timestamp"
                      checked={!!embedTimestamp}
                      onChange={(checked) => setValue('embedTimestamp', checked, { shouldDirty: true })}
                    />
                    {embedTimestamp && (
                      <span className={styles.timestampHint}>Uses stream start time — <code>{'${startedAt}'}</code></span>
                    )}
                  </div>

                  <div className={styles.fieldsSection}>
                    <div className={styles.fieldsSectionHeader}>
                      <span className={styles.fieldsSectionTitle}>Fields</span>
                      {fields.length < 25 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<LuPlus size={13} />}
                          onClick={() => append({ name: '', value: '', inline: false })}
                        >
                          Add field
                        </Button>
                      )}
                    </div>

                    {fields.map((field, idx) => (
                      <div key={field.id} className={styles.fieldRow}>
                        <div className={styles.fieldRowInputs}>
                          <FormInput<TNotificationFormBase>
                            name={`embedFields.${idx}.name` as Path<TNotificationFormBase>}
                            label="Name"
                            placeholder="Field name"
                            maxLength={256}
                            hideOptionalFlag
                            hideErrorMessage
                          />
                          <FormInput<TNotificationFormBase>
                            name={`embedFields.${idx}.value` as Path<TNotificationFormBase>}
                            label="Value"
                            placeholder="Field value"
                            maxLength={1024}
                            hideOptionalFlag
                            hideErrorMessage
                          />
                        </div>
                        <div className={styles.fieldActions}>
                          <Checkbox
                            size="sm"
                            label="Inline"
                            {...register(`embedFields.${idx}.inline` as Path<TNotificationFormBase>)}
                          />
                          <IconButton
                            icon={<LuTrash2 size={13} />}
                            label="Remove field"
                            variant="danger"
                            size="sm"
                            onClick={() => remove(idx)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
};

export default PayloadSection;
