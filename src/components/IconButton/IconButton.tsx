import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import '../Button/Button.css';
import './IconButton.css';

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> {
  /**
   * Required (BTN-03). Read aloud by screen readers and shown as a tooltip.
   * Start with a verb: "Delete task", not "Trash".
   */
  label: string;
  /** The icon. It is hidden from screen readers because `label` already names the action. */
  icon: ReactNode;
  variant?: 'secondary' | 'ghost' | 'destructive';
  /** Show the label as a tooltip on hover and focus. On by default. */
  showTooltip?: boolean;
}

/**
 * A square, 44 by 44 px button with just an icon (A11Y-06).
 * Use it for compact, repeated actions such as row actions in a list.
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, variant = 'ghost', showTooltip = true, type = 'button', className, ...rest },
  ref,
) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      aria-label={label}
      data-tooltip={showTooltip ? label : undefined}
      className={cx('fw-button', `fw-button--${variant}`, 'fw-icon-button', className)}
    >
      <span className="fw-button__icon" aria-hidden="true">
        {icon}
      </span>
    </button>
  );
});
