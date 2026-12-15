import type { HTMLAttributes, ReactNode } from 'react';
import type { FeedbackTone } from '../../tokens';
import { cx } from '../../utils/cx';
import './Badge.css';

export type BadgeTone = FeedbackTone;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Match the tone to the meaning (FBK-01). The text must make sense without the color (A11Y-05). */
  tone?: BadgeTone;
  /** Show a small dot before the text, e.g. for live status. */
  dot?: boolean;
  /** Short status text: one or two words, sentence case (CNT-01). */
  children: ReactNode;
}

/** A short, non-interactive status label: "Draft", "On track", "Overdue". */
export function Badge({ tone = 'neutral', dot = false, className, children, ...rest }: BadgeProps) {
  return (
    <span {...rest} className={cx('fw-badge', `fw-badge--${tone}`, className)}>
      {dot ? <span className="fw-badge__dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
