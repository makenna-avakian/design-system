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
      {issues.length === 0 ? (
        <Alert tone="success" title={`${ruleCount} rules, each with its own ID`}>
          The code checks, the AI reviewer and the Do / Don&apos;t stories can all cite them.
        </Alert>
      ) : (
        <Alert tone="warning" role="status" title={`${issues.length} rule heading${issues.length === 1 ? '' : 's'} need attention`}>
          <ul className="fw-studio__changes">
            {issues.map((issue) => (
              <li key={`${issue.line}-${issue.kind}`}>
                Line {issue.line}: {issue.message}
              </li>
            ))}
          </ul>
        </Alert>
      )}
      <div className="fw-studio__columns fw-studio__columns--even">
        <div className="fw-studio__stack">
          <label className="fw-studio__label" htmlFor={editorId}>
            guidelines/GUIDELINES.md
          </label>
          <p className="fw-studio__note" id={hintId}>
            Markdown. Each rule is a level-3 heading that starts with its ID, like “### BTN-01 One primary button per view”.
          </p>
          <textarea
            id={editorId}
            className="fw-studio__textarea"
            value={value}
            spellCheck
            aria-describedby={hintId}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
        <div className="fw-studio__stack">
          <span className="fw-studio__label">Preview</span>
          <p className="fw-studio__note">How the guidelines read in Storybook and on GitHub.</p>
          <MarkdownView markdown={value} headingIssues={headingIssues} label="Guidelines preview" />
        </div>
      </div>
    </div>
  );
}
