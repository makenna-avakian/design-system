import { useId } from 'react';
import type { GuidelineIssue } from '../../scripts/lib/guidelines.mjs';
import { Alert } from '../components/Alert/Alert';
import { MarkdownView } from './MarkdownView';

export interface GuidelinesEditorProps {
  value: string;
  onChange: (value: string) => void;
  ruleCount: number;
  issues: GuidelineIssue[];
}

/** Plain-text editor for GUIDELINES.md with a rendered preview beside it. */
export function GuidelinesEditor({ value, onChange, ruleCount, issues }: GuidelinesEditorProps) {
  const editorId = useId();
  const hintId = useId();
  const headingIssues = new Map(
    issues.map((issue) => [issue.line, issue.kind === 'duplicate-id' ? 'Duplicate ID' : 'No rule ID'] as const),
  );

  return (
    <div className="fw-studio__stack">
      {issues.length > 0 ? (
        <Alert tone="warning" role="status" title={`${issues.length} rule heading${issues.length === 1 ? '' : 's'} need attention`}>
          <ul className="fw-studio__list">
            {issues.map((issue) => (
              <li key={`${issue.line}-${issue.kind}`}>
                Line {issue.line}: {issue.message}
              </li>
            ))}
          </ul>
        </Alert>
      ) : null}
      <div className="fw-studio__body fw-studio__body--even">
        <div className="fw-studio__stack fw-studio__stack--tight">
          <label className="fw-studio__section-title" htmlFor={editorId}>
            Edit guidelines/GUIDELINES.md
          </label>
          <p className="fw-studio__muted" id={hintId}>
            Markdown. Each rule is a level-3 heading that starts with its ID, like “### BTN-01 One primary button per view”.
          </p>
          <textarea
            id={editorId}
            className="fw-studio__textarea"
            value={value}
            rows={32}
            spellCheck
            aria-describedby={hintId}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
        <div className="fw-studio__stack fw-studio__stack--tight">
          <h2 className="fw-studio__section-title">Preview</h2>
          <p className="fw-studio__muted">{ruleCount} rules. This is how they read in Storybook and on GitHub.</p>
          <MarkdownView markdown={value} headingIssues={headingIssues} label="Guidelines preview" />
        </div>
      </div>
    </div>
  );
}
