import { useId, useState, type ReactNode } from 'react';
import { Alert } from '../components/Alert/Alert';
import { Button } from '../components/Button/Button';
import { Card } from '../components/Card/Card';
import { Checkbox } from '../components/Checkbox/Checkbox';
import { ConfirmDialog } from '../components/ConfirmDialog/ConfirmDialog';
import { copyText, downloadText } from './browser';
import { FILES, type FileKey } from './sources';

export interface ChangesPanelProps {
  file: FileKey;
  /** Number of changes; 0 disables Reset and Propose. */
  changeCount: number;
  /** Readable summary of what changed. */
  summary: ReactNode;
  /** The full new file. */
  newText: string;
  onReset: () => void;
  /** Set when CI would fail on this change (e.g. contrast). Propose then needs an explicit override. */
  blockingProblem?: string;
}

/**
 * What changed, plus the ways to get the change out of the browser. The studio never
 * commits: changes go to GitHub as a pull request, where the same checks run.
 */
export function ChangesPanel({ file, changeCount, summary, newText, onReset, blockingProblem }: ChangesPanelProps) {
  const info = FILES[file];
  const [confirmReset, setConfirmReset] = useState(false);
  const [override, setOverride] = useState(false);
  const [status, setStatus] = useState('');
  const stepsId = useId();

  const hasChanges = changeCount > 0;
  const blocked = Boolean(blockingProblem) && !override;

  const copy = () => {
    void copyText(newText).then((ok) =>
      setStatus(ok ? `Copied the full ${info.path}.` : 'Your browser blocked copying. Use “Download file” instead.'),
    );
  };

  const download = () => {
    downloadText(info.downloadName, newText, info.mimeType);
    setStatus(`Downloaded ${info.downloadName}.`);
  };

  const propose = () => {
    // Start the copy first, while the click still counts as a user action, then open GitHub.
    const copying = copyText(newText);
    window.open(info.editUrl, '_blank', 'noopener,noreferrer');
    void copying.then((ok) =>
      setStatus(
        ok
          ? `Copied. In the GitHub tab, select all the text in ${info.path}, paste, then choose “Create a new branch and start a pull request”.`
          : `GitHub is open, but your browser blocked copying. Use “Download file”, then paste its contents into ${info.path} on GitHub.`,
      ),
    );
  };

  return (
    <Card
      as="section"
      headingLevel={2}
      variant="elevated"
      eyebrow="Changes"
      title={info.path}
      description={hasChanges ? `${changeCount} change${changeCount === 1 ? '' : 's'} from the published version` : 'No changes yet. Edit a value below and it shows up here.'}
      actions={
        <>
          <Button variant="ghost" disabled={!hasChanges} onClick={() => setConfirmReset(true)}>
            Reset
          </Button>
          <Button variant="secondary" onClick={copy}>
            Copy file
          </Button>
          <Button variant="secondary" onClick={download}>
            Download file
          </Button>
          <Button variant="primary" disabled={!hasChanges || blocked} aria-describedby={stepsId} onClick={propose}>
            Propose this change on GitHub
          </Button>
        </>
      }
    >
      <div className="fw-studio__stack">
        {hasChanges ? summary : null}
        {hasChanges && blockingProblem ? (
          <Alert tone="danger" role="status" title="CI will block this change">
            {blockingProblem}
            <Checkbox
              label="I know this fails contrast"
              description="Propose it anyway, for example to discuss it in the pull request."
              checked={override}
              onChange={(event) => setOverride(event.target.checked)}
            />
          </Alert>
        ) : null}
        <ol className="fw-studio__steps" id={stepsId}>
          <li>“Propose this change on GitHub” copies the new file and opens {info.path} in GitHub’s editor.</li>
          <li>Select all the text there, paste, then choose “Create a new branch and start a pull request”.</li>
          <li>CI checks and the AI reviewer run on the pull request. Design approval merges it.</li>
        </ol>
        <p className="fw-studio__note fw-studio__status" role="status" aria-live="polite">
          {status}
        </p>
      </div>
      <ConfirmDialog
        open={confirmReset}
        title={`Discard your changes to ${info.path}?`}
        description={`The ${changeCount} change${changeCount === 1 ? '' : 's'} in this draft will be lost. The published file is not affected.`}
        confirmLabel="Discard changes"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onReset();
          setOverride(false);
          setStatus('Changes discarded.');
          setConfirmReset(false);
        }}
      />
    </Card>
  );
}
