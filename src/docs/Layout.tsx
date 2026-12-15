import type { CSSProperties, ReactNode } from 'react';
import { vars, type SpaceToken } from '../tokens';
import './docs.css';

interface LayoutProps {
  gap?: SpaceToken;
  align?: CSSProperties['alignItems'];
  children: ReactNode;
}

/** Horizontal, wrapping row for story layouts. Docs helper, not a public component. */
export function Row({ gap = '3', align = 'center', children }: LayoutProps) {
  return (
    <div className="fw-docs-row" style={{ gap: vars.space[gap], alignItems: align }}>
      {children}
    </div>
  );
}

/** Vertical stack for story layouts. Docs helper, not a public component. */
export function Stack({ gap = '4', align = 'stretch', children }: LayoutProps) {
  return (
    <div className="fw-docs-stack" style={{ gap: vars.space[gap], alignItems: align }}>
      {children}
    </div>
  );
}
