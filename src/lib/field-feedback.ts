/** Visual feedback of a form field — the value of its `data-state` attribute (see `styles/abstracts/_field.scss`). */
export type TFieldState = 'valid' | 'error' | undefined;

interface IFieldFeedbackInput {
  hasError: boolean;
  hasValue: boolean;
  isDirty: boolean;
  isTouched: boolean;
  isSubmitted: boolean;
}

/**
 * One rule for every field (FormInput, FormSelect, FormTextarea, MentionEditor, the notification search fields):
 * - **error** — once the user has interacted with the field (touched / changed) or tried to submit;
 * - **valid** (green) — the value was changed by the user, is not empty, has been checked (field left or
 *   form submitted) and has no error. Pre-filled values that weren't touched stay neutral.
 */
export const getFieldFeedback = ({ hasError, hasValue, isDirty, isTouched, isSubmitted }: IFieldFeedbackInput) => {
  const showError = hasError && (isSubmitted || isTouched || isDirty);
  const showValid = !hasError && hasValue && isDirty && (isTouched || isSubmitted);
  const state: TFieldState = showError ? 'error' : showValid ? 'valid' : undefined;
  return { showError, showValid, state };
};
