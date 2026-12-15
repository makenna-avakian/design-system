import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { FieldFrame, useFieldIds } from '../Field/Field';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Visible label. Required: a placeholder is not a label (FRM-01). */
  label: ReactNode;
  /** Help text shown under the label, e.g. format or limits. */
  hint?: ReactNode;
  /**
   * Error message. Say what happened and how to fix it (FRM-02):
   * "Enter a due date after today", not "Invalid date".
   */
  error?: ReactNode;
  /** Adds "(required)" to the label and the native `required` attribute (FRM-03). */
  required?: boolean;
  /** Class for the outer wrapper. */
  className?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, required, id, className, type = 'text', 'aria-describedby': describedBy, ...rest },
  ref,
) {
  const ids = useFieldIds(id, Boolean(hint), Boolean(error), describedBy);
  return (
    <FieldFrame ids={ids} label={label} hint={hint} error={error} required={required} className={className}>
      <input
        {...rest}
        ref={ref}
        id={ids.inputId}
        type={type}
        required={required}
        className="fw-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
      />
    </FieldFrame>
  );
});
