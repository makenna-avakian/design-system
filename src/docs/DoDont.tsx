import type { ReactNode } from 'react';
import { Badge } from '../components/Badge/Badge';
import { CheckIcon, CloseIcon } from '../icons';
import './docs.css';

export interface DoDontProps {
  /** Guideline IDs this example illustrates, e.g. ['BTN-01']. */
  rules: string[];
  doExample: ReactNode;
  doCaption: ReactNode;
  dontExample: ReactNode;
  dontCaption: ReactNode;
}

function Rules({ rules }: { rules: string[] }) {
  return (
    <span className="fw-dodont__rules">
      <span>Guideline{rules.length > 1 ? 's' : ''}</span>
      {rules.map((id) => (
        <code key={id} className="fw-rule-chip">
          {id}
        </code>
      ))}
    </span>
  );
}

function Panel({ kind, example, caption, rules }: { kind: 'do' | 'dont'; example: ReactNode; caption: ReactNode; rules: string[] }) {
  const isDo = kind === 'do';
  return (
    <figure className={`fw-dodont__panel fw-dodont__panel--${kind}`}>
      <div className="fw-dodont__head">
        <Badge tone={isDo ? 'success' : 'danger'}>
          {isDo ? <CheckIcon /> : <CloseIcon />}
          {isDo ? 'Do' : 'Don’t'}
        </Badge>
      </div>
      <div className="fw-dodont__example" aria-label={isDo ? undefined : 'Example of what not to do'}>
        {example}
      </div>
      <figcaption className="fw-dodont__caption">
        <span>{caption}</span>
        <Rules rules={rules} />
      </figcaption>
    </figure>
  );
}

/** Side-by-side "Do" and "Don't" examples that cite guideline IDs. */
export function DoDont({ rules, doExample, doCaption, dontExample, dontCaption }: DoDontProps) {
  return (
    // sb-unstyled: keep Storybook's docs typography out of the examples.
    <div className="fw-dodont sb-unstyled">
      <Panel kind="do" example={doExample} caption={doCaption} rules={rules} />
      <Panel kind="dont" example={dontExample} caption={dontCaption} rules={rules} />
    </div>
  );
}
