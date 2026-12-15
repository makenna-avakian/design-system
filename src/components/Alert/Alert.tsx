import type { HTMLAttributes, ReactNode } from 'react';
import type { FeedbackTone } from '../../tokens';
import { CheckCircleIcon, CloseIcon, ErrorIcon, InfoIcon, WarningIcon } from '../../icons';
import { cx } from '../../utils/cx';
import { IconButton } from '../IconButton/IconButton';
import './Alert.css';

export type AlertTone = FeedbackTone;

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * `danger` for errors, `warning` for risks, `success` for "it worked",
   * `info` and `neutral` for everything else (FBK-01).
   */
  tone?: AlertTone;
  /** One short sentence. What happened? */
  title?: ReactNode;
  /** Detail: why it matters and what to do next (FRM-02). */
  children?: ReactNode;
  /** An optional follow-up action, usually a ghost or secondary Button. */
  action?: ReactNode;
  /** Shows a dismiss button when provided. */
  onDismiss?: () => void;
  /** Accessible label for the dismiss button. */
  dismissLabel?: string;
}

const ICONS: Record<AlertTone, typeof InfoIcon> = {
  neutral: InfoIcon,
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: WarningIcon,
  danger: ErrorIcon,
};

/**
 * A message about the page or a task. Always has an icon and text, never only color (A11Y-05).
 * Errors use role="alert" so screen readers announce them immediately; others use role="status".
 */
export function Alert({
  tone = 'info',
  title,
  children,
  action,
  onDismiss,
  dismissLabel = 'Dismiss message',
  className,
  ...rest
}: AlertProps) {
  const Icon = ICONS[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      {...rest}
      className={cx('fw-alert', `fw-alert--${tone}`, className)}
    >
      <span className="fw-alert__icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="fw-alert__content">
        {title ? <p className="fw-alert__title">{title}</p> : null}
        {children ? <div className="fw-alert__body">{children}</div> : null}
        {action ? <div className="fw-alert__action">{action}</div> : null}
      </div>
      {onDismiss ? (
        <IconButton
          className="fw-alert__dismiss"
          variant="ghost"
          label={dismissLabel}
          icon={<CloseIcon />}
          showTooltip={false}
          onClick={onDismiss}
        />
      ) : null}
    </div>
  );
}
