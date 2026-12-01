import { FieldValues, useController, useFormContext } from 'react-hook-form';
import { IFormInputProps } from './FormInput';
import Input from '@/components/ui/Input';
import { getFieldFeedback } from '@/lib/field-feedback';

const FormInput = <T extends FieldValues>({
  name,
  hideErrorMessage,
  ...props
}: IFormInputProps<T>) => {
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

  return (
    <Input
      {...props}
      {...field}
      value={field.value ?? ''}
      touched={showValid}
      error={showError ? error?.message : undefined}
      hideErrorMessage={hideErrorMessage}
    />
  );
};

export default FormInput;
