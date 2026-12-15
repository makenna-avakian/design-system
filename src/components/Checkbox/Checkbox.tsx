import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { CheckIcon, ErrorIcon, MinusIcon } from '../../icons';
import { cx } from '../../utils/cx';
import '../Field/Field.css';
import './Checkbox.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Visible label. Clicking it toggles the checkbox (FRM-01). */
  label: ReactNode;
  /** Extra detail under the label. */
  description?: ReactNode;
  /** "Some, but not all" state, e.g. a "Select all" box when only some rows are selected. */
  indeterminate?: boolean;
  /** Say what happened and how to fix it (FRM-02). */
  error?: ReactNode;
  /** Class for the outer wrapper. */
  className?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, indeterminate = false, error, id, className, disabled, 'aria-describedby': describedBy, ...rest },
  ref,
) {
  const generated = useId();
  const inputId = id ?? `fw-checkbox-${generated}`;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const ariaDescribedBy = [descriptionId, errorId, describedBy].filter(Boolean).join(' ') || undefined;

  const innerRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => innerRef.current as HTMLInputElement);

  // `indeterminate` only exists as a DOM property, not an HTML attribute.
  useEffect(() => {
    if (innerRef.current) innerRef.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <div className={cx('fw-checkbox', disabled && 'fw-checkbox--disabled', className)}>
      <label className="fw-checkbox__row" htmlFor={inputId}>
        <span className="fw-checkbox__control">
          <input
            {...rest}
            ref={innerRef}
            id={inputId}
            type="checkbox"
            disabled={disabled}
            className="fw-checkbox__input"
            aria-invalid={error ? true : undefined}
            aria-describedby={ariaDescribedBy}
          />
          <span className="fw-checkbox__box" aria-hidden="true">
            <CheckIcon className="fw-checkbox__check" />
            <MinusIcon className="fw-checkbox__dash" />
          </span>
        </span>
        <span className="fw-checkbox__text">
          <span className="fw-checkbox__label">{label}</span>
          {description ? (
            <span className="fw-checkbox__description" id={descriptionId}>
              {description}
            </span>
          ) : null}
        </span>
      </label>
      {error ? (
        <p className="fw-field__error" id={errorId}>
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
});
