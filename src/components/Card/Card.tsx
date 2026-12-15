import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../utils/cx';
import './Card.css';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Small label above the title, e.g. a category. */
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** Buttons for the footer. One primary at most (BTN-01). */
  actions?: ReactNode;
  /** `elevated` adds a resting shadow (TOK-05). */
  variant?: 'outlined' | 'elevated';
  /** Less padding, for dense layouts. */
  compact?: boolean;
  /** Use `section` or `div` if the card is not a self-contained item. */
  as?: 'article' | 'section' | 'div';
  /** Pick the level that fits the page outline. */
  headingLevel?: 2 | 3 | 4;
  children?: ReactNode;
}

/** Groups related content and actions about one thing. */
export function Card({
  eyebrow,
  title,
  description,
  actions,
  variant = 'outlined',
  compact = false,
  as: Root = 'article',
  headingLevel = 3,
  className,
  children,
  ...rest
}: CardProps) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  const hasHeader = Boolean(eyebrow || title || description);

  return (
    <Root
      {...rest}
      className={cx('fw-card', `fw-card--${variant}`, compact && 'fw-card--compact', className)}
    >
      {hasHeader ? (
        <header className="fw-card__header">
          {eyebrow ? <p className="fw-card__eyebrow">{eyebrow}</p> : null}
          {title ? <Heading className="fw-card__title">{title}</Heading> : null}
          {description ? <p className="fw-card__description">{description}</p> : null}
        </header>
      ) : null}
      {children ? <div className="fw-card__body">{children}</div> : null}
      {actions ? <footer className="fw-card__footer">{actions}</footer> : null}
    </Root>
  );
}
