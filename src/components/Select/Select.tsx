import { forwardRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDownIcon } from '../../icons';
import { FieldFrame, useFieldIds } from '../Field/Field';
import './Select.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'multiple'> {
  /** Visible label (FRM-01). */
  label: ReactNode;
  hint?: ReactNode;
  /** Say what happened and how to fix it (FRM-02). */
  error?: ReactNode;
  required?: boolean;
  /** Options to show. You can pass `<option>` children instead. */
  options?: SelectOption[];
  /** Text for an empty first option, e.g. "Choose a team". It cannot be picked again once a value is chosen. */
  placeholder?: string;
  /** Class for the outer wrapper. */
  className?: string;
}

/**
 * A styled native `<select>`. Native means it works with every screen reader,
 * keyboard and mobile picker out of the box (A11Y-03).
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    hint,
    error,
    required,
    options,
    placeholder,
    id,
    className,
    children,
    defaultValue,
    value,
    'aria-describedby': describedBy,
    ...rest
  },
  ref,
) {
  const ids = useFieldIds(id, Boolean(hint), Boolean(error), describedBy);
  // Start on the placeholder when the component is uncontrolled and no default was given.
  const initial = value === undefined && defaultValue === undefined && placeholder ? '' : defaultValue;

  return (
    <FieldFrame ids={ids} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="fw-select">
        <select
          {...rest}
          ref={ref}
          id={ids.inputId}
          value={value}
          defaultValue={initial}
          required={required}
          className="fw-input"
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options?.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
          {children}
        </select>
        <span className="fw-select__chevron" aria-hidden="true">
          <ChevronDownIcon />
        </span>
      </div>
    </FieldFrame>
  );
});
