'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { ISelectOption, SelectContext } from './context';
import { ISelectProps } from './Select';
import useOnClickOutside from '@/hooks/shared/useOnClickOutside';
import SelectArea from './components/SelectArea';
import SelectOption from './components/SelectOption';
import SelectTrigger from './components/SelectTrigger';
import SelectedOption from './components/SelectedOption';
import SelectSearch from './components/SelectSearch';

import styles from './styles.module.scss';

const defaultFilterOption = <O extends ISelectOption<string, string>>(option: O, search: string) =>
  String(option.label).toLowerCase().includes(search.toLowerCase());

const Select = <O extends ISelectOption<string, string>>({
  value,
  onChange,
  options,
  label,
  hint,
  error,
  hideErrorMessage,
  placeholder = 'Select an option',
  className,
  required,
  touched,
  children,
  hideOptionalFlag,
  disabled,
  searchable,
  filterOption = defaultFilterOption,
}: ISelectProps<O>) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const hasValue = Boolean(value);
  const selectedOption = options.find((o) => o.value === value);
  const hasError = Boolean(error);
  const visibleOptions = searchable && search ? options.filter((o) => filterOption(o, search)) : options;

  const close = () => setIsOpen(false);

  // The options list is portaled out of `ref`, so it has to be listed separately.
  useOnClickOutside([ref, areaRef], close);

  useEffect(() => {
    if (!isOpen) setSearch('');
  }, [isOpen]);

  return (
    <SelectContext.Provider
      value={{
        options: visibleOptions,
        value,
        selectedOption,
        onChange: (v) => {
          onChange(v);
          close();
        },
        isOpen,
        toggle: () => setIsOpen((prev) => !prev),
        close,
        showError: hasError,
        showTouched: Boolean(touched),
        searchable: Boolean(searchable),
        search,
        setSearch,
        anchorRef,
        areaRef,
      }}
    >
      <div className={cn(styles.controller, className)} ref={ref}>
        {(label || (!required && !hideOptionalFlag)) && (
          <div className={styles['label-wrapper']}>
            {label && <label>{label}</label>}
            {!required && !hideOptionalFlag && <span className={styles['flag-optional']}>Optional</span>}
          </div>
        )}

        <div
          ref={anchorRef}
          className={styles['controller-select']}
          data-state={hasError ? 'error' : touched ? 'valid' : undefined}
          // The list lives in a portal, so focus leaves the field while it's open — keep the focus look.
          data-open={isOpen || undefined}
          data-disabled={disabled || undefined}
        >
          {children}
          {!hasValue && <span className={styles.placeholder}>{placeholder}</span>}
          <Select.Trigger
            disabled={disabled}
          />
        </div>

        {hint && <span className={styles.hint}>{hint}</span>}

        {hasError && !hideErrorMessage && (
          <span className={styles['controller-error']}>{error}</span>
        )}
      </div>
    </SelectContext.Provider>
  );
};

Select.Option = SelectOption;
Select.Selected = SelectedOption;
Select.Area = SelectArea;
Select.Trigger = SelectTrigger;
Select.Search = SelectSearch;

export default Select;
