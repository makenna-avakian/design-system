import { useMemo, useState } from 'react';
import { checkContrastPairs, tokensInFailingPairs } from '../../scripts/lib/contrast-pairs.mjs';
import { validateGuidelines } from '../../scripts/lib/guidelines.mjs';
import { Alert } from '../components/Alert/Alert';
import { Badge } from '../components/Badge/Badge';
import { Tabs } from '../components/Tabs/Tabs';
import { ChangesPanel } from './ChangesPanel';
import { ContrastReport, ContrastSummary } from './ContrastReport';
import { GuidelinesEditor } from './GuidelinesEditor';
import { LivePreview } from './LivePreview';
import {
  applyTokenEdits,
  cssVariables,
  diffLineCounts,
  flatWithEdits,
  groupTokens,
  ruleIdChanges,
  summarizeTokenChanges,
} from './model';
import { contrastPairs, guidelinesSource, originalFlat, tokensSource } from './sources';
import { TokenEditor } from './TokenEditor';
import { useDraft } from './useDraft';
import './studio.css';

const GROUPS = groupTokens(originalFlat);
const ORIGINAL_RULE_IDS = validateGuidelines(guidelinesSource).ids;

/**
 * The Design Studio: edit the two design-owned files (tokens.json and GUIDELINES.md)
 * with live previews and the same checks CI runs, then propose the change on GitHub.
 */
export function DesignStudio() {
  const draft = useDraft();
  const [tab, setTab] = useState('tokens');

  // ---- Tokens ----
  const flat = useMemo(() => flatWithEdits(originalFlat, draft.tokenEdits), [draft.tokenEdits]);
  const results = useMemo(() => checkContrastPairs(contrastPairs, flat), [flat]);
  const failing = useMemo(() => tokensInFailingPairs(results, flat), [results, flat]);
  const previewVariables = useMemo(() => {
    const all = cssVariables(flat);
    // Leave motion alone so the reduced-motion setting in base.css still applies.
    return Object.fromEntries(Object.entries(all).filter(([name]) => !name.startsWith('--fw-motion-')));
  }, [flat]);
  const tokenChanges = useMemo(() => summarizeTokenChanges(originalFlat, draft.tokenEdits), [draft.tokenEdits]);
  const newTokensText = useMemo(() => applyTokenEdits(tokensSource, draft.tokenEdits), [draft.tokenEdits]);
  const failingCount = results.filter((r) => !r.pass).length;

  // ---- Guidelines ----
  const guidelineCheck = useMemo(() => validateGuidelines(draft.guidelines), [draft.guidelines]);
  const lineDiff = useMemo(() => diffLineCounts(guidelinesSource, draft.guidelines), [draft.guidelines]);
  const idChanges = ruleIdChanges(ORIGINAL_RULE_IDS, guidelineCheck.ids);
  const guidelineChangeCount = lineDiff.added + lineDiff.removed;

  const tokensTab = (
    <div className="fw-studio__stack">
      <ContrastSummary results={results} />
      <ChangesPanel
        file="tokens"
        changeCount={tokenChanges.length}
        newText={newTokensText}
        onReset={draft.resetTokens}
        blockingProblem={
          failingCount > 0
            ? `${failingCount} contrast pair${failingCount === 1 ? '' : 's'} fall below WCAG 2.1 AA, so the design-rules check will fail.`
            : undefined
        }
        summary={
          <ul className="fw-studio__changes" aria-label="Token changes">
            {tokenChanges.map((change) => (
              <li key={change.path}>
                <code className="fw-studio__code">{change.path}</code>: <del>{change.from}</del> → <ins>{change.to}</ins>
              </li>
            ))}
          </ul>
        }
      />
      <div className="fw-studio__columns">
        <TokenEditor groups={GROUPS} original={originalFlat} flat={flat} failing={failing} onChange={draft.setToken} />
        <aside className="fw-studio__side" aria-label="Preview and contrast">
          <LivePreview variables={previewVariables} />
          <ContrastReport results={results} />
        </aside>
      </div>
    </div>
  );

  const guidelinesTab = (
    <div className="fw-studio__stack">
      <ChangesPanel
        file="guidelines"
        changeCount={guidelineChangeCount}
        newText={draft.guidelines}
        onReset={draft.resetGuidelines}
        summary={
          <ul className="fw-studio__changes" aria-label="Guideline changes">
            <li>
              {lineDiff.added} line{lineDiff.added === 1 ? '' : 's'} added, {lineDiff.removed} line
              {lineDiff.removed === 1 ? '' : 's'} removed
            </li>
            {idChanges.added.length ? <li>New rules: {idChanges.added.join(', ')}</li> : null}
            {idChanges.removed.length ? (
              <li>Removed rules: {idChanges.removed.join(', ')} (code checks or stories that cite them will need updating)</li>
            ) : null}
            {guidelineCheck.issues.length ? (
              <li>
                {guidelineCheck.issues.length} heading problem{guidelineCheck.issues.length === 1 ? '' : 's'} (see below)
              </li>
            ) : null}
          </ul>
        }
      />
      <GuidelinesEditor
        value={draft.guidelines}
        onChange={draft.setGuidelines}
        ruleCount={guidelineCheck.ids.length}
        issues={guidelineCheck.issues}
      />
    </div>
  );

  return (
    <main className="fw-studio">
      <header className="fw-studio__header">
        <h1 className="fw-studio__title">Design Studio</h1>
        <p className="fw-studio__lede">
          Edit the two files design owns, tokens and guidelines, and see the effect on real components straight
          away. Nothing here changes the live system: when you are happy, propose the change on GitHub, where the
          same checks and the AI reviewer run on it.
        </p>
      </header>

      {draft.restored ? (
        <Alert tone="info" role="status" title="Your draft is back">
          We saved your changes in this browser and restored them. Use Reset to start over.
        </Alert>
      ) : null}
      {draft.guidelinesDraftIsStale || draft.tokensDraftIsStale ? (
        <Alert tone="warning" role="status" title="The published files changed since you started this draft">
          {draft.guidelinesDraftIsStale
            ? 'Your guidelines draft is based on an older version and would overwrite newer edits. Reset the guidelines to start from the latest version. '
            : ''}
          {draft.tokensDraftIsStale ? 'Your token edits were re-applied to the latest tokens; check them before proposing.' : ''}
        </Alert>
      ) : null}

      <Tabs
        label="Design files"
        value={tab}
        onChange={setTab}
        items={[
          {
            id: 'tokens',
            label: 'Tokens',
            badge: tokenChanges.length ? <Badge tone="info">{tokenChanges.length} edited</Badge> : failingCount ? <Badge tone="danger">{failingCount} failing</Badge> : undefined,
            content: tokensTab,
          },
          {
            id: 'guidelines',
            label: 'Guidelines',
            badge: guidelineCheck.issues.length ? (
              <Badge tone="warning">{guidelineCheck.issues.length} to fix</Badge>
            ) : guidelineChangeCount ? (
              <Badge tone="info">Edited</Badge>
            ) : undefined,
            content: guidelinesTab,
          },
        ]}
      />
    </main>
  );
}
