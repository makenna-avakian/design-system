import { forwardRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import './Button.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Visual weight.
   * - `primary`: the main action. At most one per view (BTN-01).
   * - `destructive`: deletes or removes something. Always confirm it first (DST-01).
   */
  variant?: ButtonVariant;
  /** `md` is 44 px tall, which meets the minimum touch target (A11Y-06). */
  size?: ButtonSize;
  /** Icon shown before the label. Decorative: the label carries the meaning. */
  iconStart?: ReactNode;
  /** Icon shown after the label. */
  iconEnd?: ReactNode;
  /** Shows a spinner and ignores clicks, but stays focusable so keyboard users do not lose their place. */
  loading?: boolean;
  /** Stretch to the width of the container. */
  fullWidth?: boolean;
}

/**
 * Buttons trigger actions. Labels are verbs that say what will happen (BTN-02).
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    iconStart,
    iconEnd,
    loading = false,
    fullWidth = false,
    type = 'button',
    className,
    children,
    onClick,
    ...rest
  },
  ref,
) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={cx(
        'fw-button',
        `fw-button--${variant}`,
        `fw-button--${size}`,
        fullWidth && 'fw-button--full',
        className,
      )}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={handleClick}
    >
      {loading ? (
        <span className="fw-button__spinner" aria-hidden="true" />
      ) : iconStart ? (
        <span className="fw-button__icon" aria-hidden="true">
          {iconStart}
        </span>
      ) : null}
      <span>{children}</span>
      {iconEnd && !loading ? (
        <span className="fw-button__icon" aria-hidden="true">
          {iconEnd}
        </span>
      ) : null}
    </button>
  );
});
