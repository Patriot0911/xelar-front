'use client';

import { FieldValues, useController, useFormContext } from 'react-hook-form';
import { ISelectOption } from '@/components/ui/Select/context';
import { IFormSelectProps } from './FormSelect';
import Select from '@/components/ui/Select';
import { getFieldFeedback } from '@/lib/field-feedback';

const FormSelect = <T extends FieldValues, O extends ISelectOption<string, string>>({
  name,
  hideErrorMessage,
  ...props
}: IFormSelectProps<T, O>) => {
  const { control, formState: { isSubmitted } } = useFormContext<T>();
  const {
    field,
    fieldState: { error, isTouched, isDirty },
  } = useController({ name, control });

  const { showError, showValid } = getFieldFeedback({
    hasError: Boolean(error),
    hasValue: Boolean(field.value),
    isDirty,
    isTouched,
    isSubmitted,
  });

  // Picking an option is the select's "leave the field" — mark it touched so it validates and can turn green.
  const handleChange = (value: string) => {
    field.onChange(value);
    field.onBlur();
  };

  return (
    <Select
      {...props}
      value={field.value}
      onChange={handleChange}
      touched={showValid}
      error={showError ? error?.message : undefined}
      hideErrorMessage={hideErrorMessage}
    />
  );
};

FormSelect.Option = Select.Option;
FormSelect.Selected = Select.Selected;
FormSelect.Area = Select.Area;
FormSelect.Trigger = Select.Trigger;
FormSelect.Search = Select.Search;

export default FormSelect;
