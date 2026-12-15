import type { ReactNode } from 'react';
import { Badge } from '../components/Badge/Badge';
import './docs.css';

export interface DoDontProps {
  /** Guideline IDs this example illustrates, e.g. ['BTN-01']. */
  rules: string[];
  doExample: ReactNode;
  doCaption: ReactNode;
  dontExample: ReactNode;
  dontCaption: ReactNode;
}

/** Side-by-side "Do" and "Don't" examples that cite guideline IDs. */
export function DoDont({ rules, doExample, doCaption, dontExample, dontCaption }: DoDontProps) {
  const ruleList = (
    <span className="fw-dodont__rules">
      Guideline{rules.length > 1 ? 's' : ''}:{' '}
      {rules.map((id, i) => (
        <span key={id}>
          {i > 0 ? ', ' : ''}
          <code className="fw-docs-code">{id}</code>
        </span>
      ))}{' '}
      (see Guidelines in the sidebar)
    </span>
  );

  return (
    <div className="fw-dodont">
      <figure className="fw-dodont__panel fw-dodont__panel--do">
        <div className="fw-dodont__example">{doExample}</div>
        <figcaption className="fw-dodont__caption">
          <Badge tone="success">Do</Badge>
          <span>{doCaption}</span>
          {ruleList}
        </figcaption>
      </figure>
      <figure className="fw-dodont__panel fw-dodont__panel--dont">
        <div className="fw-dodont__example" aria-label="Example of what not to do">
          {dontExample}
        </div>
        <figcaption className="fw-dodont__caption">
          <Badge tone="danger">Don&apos;t</Badge>
          <span>{dontCaption}</span>
          {ruleList}
        </figcaption>
      </figure>
    </div>
  );
}
