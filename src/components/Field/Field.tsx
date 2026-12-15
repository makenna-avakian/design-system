import { useId, type ReactNode } from 'react';
import { ErrorIcon } from '../../icons';
import { cx } from '../../utils/cx';
import './Field.css';

export interface FieldIds {
  inputId: string;
  hintId?: string;
  errorId?: string;
  /** Value for the control's aria-describedby. */
  describedBy?: string;
}

/** Work out the ids a labelled control needs. Internal helper. */
export function useFieldIds(
  id: string | undefined,
  hasHint: boolean,
  hasError: boolean,
  extraDescribedBy?: string,
): FieldIds {
  const generated = useId();
  const inputId = id ?? `fw-field-${generated}`;
  const hintId = hasHint ? `${inputId}-hint` : undefined;
  const errorId = hasError ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId, extraDescribedBy].filter(Boolean).join(' ') || undefined;
  return { inputId, hintId, errorId, describedBy };
}

export interface FieldFrameProps {
  ids: FieldIds;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Label, hint, control, error. In that order, so the hint is read before you
 * type and the error sits right under the field it belongs to (FRM-01, FRM-02).
 */
export function FieldFrame({ ids, label, hint, error, required, className, children }: FieldFrameProps) {
  return (
    <div className={cx('fw-field', className)}>
      <label className="fw-field__label" htmlFor={ids.inputId}>
        {label}
        {required ? <span className="fw-field__required">(required)</span> : null}
      </label>
      {hint ? (
        <p className="fw-field__hint" id={ids.hintId}>
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p className="fw-field__error" id={ids.errorId}>
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
