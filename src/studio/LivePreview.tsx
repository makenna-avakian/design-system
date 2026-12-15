import { useId, type CSSProperties } from 'react';
import { Alert } from '../components/Alert/Alert';
import { Badge } from '../components/Badge/Badge';
import { Button } from '../components/Button/Button';
import { Card } from '../components/Card/Card';
import { Tabs } from '../components/Tabs/Tabs';
import { TextField } from '../components/TextField/TextField';

export interface LivePreviewProps {
  /** CSS custom properties built from the edited tokens, named exactly as in src/tokens/tokens.css. */
  variables: Record<string, string>;
}

/**
 * Real Fernwick components, styled by the edited tokens. The variables are set on this
 * container only, so the rest of Storybook keeps the published tokens.
 */
export function LivePreview({ variables }: LivePreviewProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="fw-studio__stack fw-studio__stack--tight">
      <div className="fw-studio__section-head">
        <h2 className="fw-studio__section-title" id={headingId}>
          Live preview
        </h2>
        <span className="fw-studio__muted">Real components, your tokens</span>
      </div>
      <div className="fw-studio__preview" style={variables as CSSProperties}>
        <div className="fw-studio__preview-row">
          <Button variant="primary">Create project</Button>
          <Button variant="secondary">Save draft</Button>
          <Button variant="ghost">Preview</Button>
          <Button variant="destructive">Delete project</Button>
        </div>
        <div className="fw-studio__preview-row">
          <Badge>Draft</Badge>
          <Badge tone="info">In review</Badge>
          <Badge tone="success">On track</Badge>
          <Badge tone="warning">At risk</Badge>
          <Badge tone="danger">Overdue</Badge>
        </div>
        <TextField
          label="Due date"
          hint="When the launch post goes live."
          defaultValue="Yesterday"
          error="Pick a due date after today."
        />
        <Alert tone="success" title="Invite sent" />
        <Alert tone="danger" title="We could not save your changes">
          Check your connection, then select “Try again”.
        </Alert>
        <Card
          compact
          eyebrow="Project"
          title="Spring launch"
          actions={
            <>
              <Button variant="ghost">Share</Button>
              <Button variant="primary">Open project</Button>
            </>
          }
        >
          Twelve tasks, three of them overdue.
        </Card>
        <Tabs
          label="Preview sections"
          items={[
            { id: 'overview', label: 'Overview', content: '9 of 12 tasks are done.' },
            { id: 'tasks', label: 'Tasks', badge: <Badge tone="warning">3 overdue</Badge>, content: 'Write launch post · Review pricing page' },
            { id: 'files', label: 'Files', content: 'No files yet.' },
          ]}
        />
      </div>
    </section>
  );
}
