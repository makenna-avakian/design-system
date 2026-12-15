import { useState } from 'react';
import { Alert } from '../components/Alert/Alert';
import { Button } from '../components/Button/Button';
import { ConfirmDialog } from '../components/ConfirmDialog/ConfirmDialog';
import { copyText, downloadText } from './browser';
import { FILES, type FileKey } from './sources';

export interface FileActionsProps {
  file: FileKey;
  changeCount: number;
  /** The full new file. */
  newText: string;
  onReset: () => void;
  /** True when CI would fail and the designer has not ticked the override. */
  proposeBlocked?: boolean;
  /** Why Propose is off, in plain words. Shown under the buttons while blocked. */
  blockedReason?: string;
  /** Suggested pull request description (Markdown) summarizing the change. */
  summary?: string;
}

/**
 * The header actions for the file in the open tab. The studio never commits:
 * "Propose" hands the new file to GitHub's editor, so it becomes a pull request.
 */
export function FileActions({
  file,
  changeCount,
  newText,
  onReset,
  proposeBlocked = false,
  blockedReason,
  summary,
}: FileActionsProps) {
  const info = FILES[file];
  const [confirmReset, setConfirmReset] = useState(false);
  const [status, setStatus] = useState('');
  const [proposed, setProposed] = useState(false);
  const hasChanges = changeCount > 0;

  const copySummary = () => {
    if (!summary) return;
    void copyText(summary).then((ok) =>
      setStatus(ok ? 'Copied the pull request description.' : 'Your browser blocked copying. Write a short description instead.'),
    );
  };

  const copy = () => {
    void copyText(newText).then((ok) =>
      setStatus(ok ? `Copied the full ${info.path}.` : 'Your browser blocked copying. Use “Download” instead.'),
    );
  };

  const download = () => {
    downloadText(info.downloadName, newText, info.mimeType);
    setStatus(`Downloaded ${info.downloadName}.`);
  };

  const propose = () => {
    // Start the copy while the click still counts as a user action, then open GitHub.
    const copying = copyText(newText);
    window.open(info.editUrl, '_blank', 'noopener,noreferrer');
    setProposed(true);
    void copying.then((ok) =>
      setStatus(
        ok
          ? `Copied the new ${info.path} and opened GitHub in a new tab.`
          : `GitHub is open, but copying was blocked. Use “Download”, then paste the file into ${info.path} on GitHub.`,
      ),
    );
  };

  const idleStatus = !hasChanges
    ? ''
    : proposeBlocked && blockedReason
      ? blockedReason
      : `Propose copies the new ${info.path} and opens it on GitHub. CI and the AI reviewer run on the pull request.`;

  return (
    <div className="fw-studio__toolbar">
      <div className="fw-studio__actions" role="group" aria-label={`Actions for ${info.path}`}>
        <Button variant="ghost" disabled={!hasChanges} onClick={() => setConfirmReset(true)}>
          Reset
        </Button>
        <Button variant="ghost" onClick={copy}>
          Copy file
        </Button>
        <Button variant="secondary" onClick={download}>
          Download
        </Button>
        <Button
          variant="primary"
          disabled={!hasChanges || proposeBlocked}
          title={proposeBlocked ? blockedReason : undefined}
          onClick={propose}
        >
          Propose on GitHub
        </Button>
      </div>
      <p className="fw-studio__status" role="status" aria-live="polite">
        {status || idleStatus}
      </p>
      {proposed && hasChanges ? (
        <Alert
          className="fw-studio__handoff"
          tone="info"
          title="Finish your pull request on GitHub"
          onDismiss={() => setProposed(false)}
          dismissLabel="Hide GitHub steps"
        >
          <ol className="fw-studio__steps">
            <li>
              In GitHub’s editor, select everything in <code className="fw-studio__code">{info.path}</code> and paste.
              Lost the copy?{' '}
              <button type="button" className="fw-studio__link-button" onClick={copy}>
                Copy the file again
              </button>
              .
            </li>
            <li>
              Select <strong>Commit changes</strong>, then choose <strong>Create a new branch for this commit and start a
              pull request</strong>. Without write access, GitHub offers to fork the repository instead; that works too.
            </li>
            <li>
              Say what changed and why.{' '}
              {summary ? (
                <>
                  <button type="button" className="fw-studio__link-button" onClick={copySummary}>
                    Copy a description
                  </button>{' '}
                  to start from, then add your reason.
                </>
              ) : null}
            </li>
            <li>CI runs the same contrast and rule checks you saw here, and the AI reviewer leaves one advisory comment. Design approves the merge.</li>
          </ol>
        </Alert>
      ) : null}
      <ConfirmDialog
        open={confirmReset}
        title={`Discard your changes to ${info.path}?`}
        description={`The ${changeCount} change${changeCount === 1 ? '' : 's'} in this draft will be lost. The published file is not affected.`}
        confirmLabel="Discard changes"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onReset();
          setStatus('Changes discarded.');
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
