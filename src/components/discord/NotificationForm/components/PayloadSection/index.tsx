'use client';

import { useController, useFieldArray, useFormContext } from 'react-hook-form';
import { Path } from 'react-hook-form';
import { LuPlus, LuTrash2 } from 'react-icons/lu';
import FormInput from '@/components/ui/FormInput';
import Switch from '@/components/ui/Switch';
import Checkbox from '@/components/ui/Checkbox';
import Button from '@/components/ui/buttons/Button';
import IconButton from '@/components/ui/buttons/IconButton';
import RoleMentionPicker from '../RoleMentionPicker';
import MentionEditor from './MentionEditor';
import type { TNotificationFormBase } from '../../notification-form.scheme';
import styles from './styles.module.scss';

const ColorField = () => {
  const { control } = useFormContext<TNotificationFormBase>();
  const { field: colorField }   = useController({ control, name: 'embedColor' });
  const { field: enabledField } = useController({ control, name: 'embedColorEnabled' });

  return (
    <div className={styles.colorField}>
      <div className={styles.colorLabelRow}>
        <span className={styles.colorLabelText}>Color</span>
        <Switch
          variant="inline"
          label="Enable"
          checked={!!enabledField.value}
          onChange={enabledField.onChange}
        />
      </div>
      {enabledField.value ? (
        <div className={styles.colorPickerWrapper}>
          <input
            type="color"
            className={styles.colorInput}
            value={colorField.value || '#5865F2'}
            onChange={(e) => colorField.onChange(e.target.value)}
          />
          <span className={styles.colorHex}>{colorField.value || '#5865F2'}</span>
        </div>
      ) : (
        <div className={styles.colorDisabled}>—</div>
      )}
    </div>
  );
};

interface IPayloadSectionProps {
  notificationType: 'bot' | 'webhook';
  guildId: string;
}

/** Message fields: role mentions, content and the optional embed. Rendered inside the "Message" segment. */
const PayloadSection = ({ notificationType, guildId }: IPayloadSectionProps) => {
  const { control, register, watch, setValue, formState: { isSubmitted } } = useFormContext<TNotificationFormBase>();
  const embedEnabled    = watch('embedEnabled');
  const embedTimestamp  = watch('embedTimestamp');
  const activeType      = notificationType;

  const { fields, append, remove } = useFieldArray<TNotificationFormBase, 'embedFields'>({
    control,
    name: 'embedFields',
  });

  return (
    <div className={styles.root}>
      <RoleMentionPicker guildId={guildId} />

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
        onChange={(checked) => setValue('embedEnabled', checked, { shouldValidate: isSubmitted, shouldDirty: true })}
      />

      {embedEnabled && (
        <div className={styles.embedForm}>
          <div className={styles.row}>
            <FormInput<TNotificationFormBase>
              name="embedTitle"
              label="Embed title"
              placeholder="Embed title"
              maxLength={256}
              hideOptionalFlag
              hideErrorMessage
            />
            <ColorField />
          </div>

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
                    label="Inline"
                    className={styles.inlineCheckbox}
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
      )}
    </div>
  );
};

export default PayloadSection;
