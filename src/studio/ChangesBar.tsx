import type { ReactNode } from 'react';
import { Badge } from '../components/Badge/Badge';
import { ChevronDownIcon } from '../icons';
import { FILES, type FileKey } from './sources';

export interface ChangesBarProps {
  file: FileKey;
  changeCount: number;
  /** Readable list of what changed. Shown when the bar is expanded. */
  children: ReactNode;
  /** Optional suggestions shown while nothing has changed, e.g. one-click example edits. */
  emptyActions?: ReactNode;
}

/** One slim line when nothing changed; a collapsible list once something has. */
export function ChangesBar({ file, changeCount, children, emptyActions }: ChangesBarProps) {
  const path = FILES[file].path;
  if (changeCount === 0) {
    return (
      <div className="fw-studio__changesbar fw-studio__changesbar--empty">
        <p className="fw-studio__changesbar-text">
          No changes to <code className="fw-studio__code">{path}</code> yet. Edit any value below and it shows up here.
        </p>
        {emptyActions ? <div className="fw-studio__try">{emptyActions}</div> : null}
      </div>
    );
  }
  return (
    <details className="fw-studio__changesbar">
      <summary className="fw-studio__changesbar-summary">
        <Badge tone="info">
          {changeCount} change{changeCount === 1 ? '' : 's'}
        </Badge>
        <span>
          to <code className="fw-studio__code">{path}</code>
        </span>
        <span className="fw-studio__changesbar-toggle">
          Details
          <ChevronDownIcon className="fw-studio__chevron" />
        </span>
      </summary>
      <div className="fw-studio__changesbar-body">{children}</div>
    </details>
  );
}
