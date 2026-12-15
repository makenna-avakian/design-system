import { useMemo, useState } from 'react';
import { checkContrastPairs, tokensInFailingPairs } from '../../scripts/lib/contrast-pairs.mjs';
import { validateGuidelines } from '../../scripts/lib/guidelines.mjs';
import { Alert } from '../components/Alert/Alert';
import { Badge } from '../components/Badge/Badge';
import { Button } from '../components/Button/Button';
import { Tabs } from '../components/Tabs/Tabs';
import { CheckCircleIcon, WarningIcon } from '../icons';
import { ChangesBar } from './ChangesBar';
import { ContrastChip, ContrastReport, ContrastSummary } from './ContrastReport';
import { FileActions } from './FileActions';
import { GuidelinesEditor } from './GuidelinesEditor';
import { LivePreview } from './LivePreview';
import {
  applyTokenEdits,
  cssVariables,
  diffLineCounts,
  flatWithEdits,
  groupTokens,
  guidelinesPullRequestSummary,
  ruleIdChanges,
  summarizeTokenChanges,
  tokensPullRequestSummary,
} from './model';
import { contrastPairs, guidelinesSource, originalFlat, tokensSource } from './sources';
import { TokenEditor } from './TokenEditor';
import { useDraft } from './useDraft';
import './studio.css';

const GROUPS = groupTokens(originalFlat);
const ORIGINAL_RULE_IDS = validateGuidelines(guidelinesSource).ids;

type TabId = 'tokens' | 'guidelines';

/**
 * One-click example edits for first-time visitors (and anyone demoing the studio).
 * They only change the local draft, like any other edit, and Reset undoes them.
 */
const EXAMPLES: Array<{ label: string; edits: Record<string, string> }> = [
  {
    label: 'Try a rebrand: make primary buttons blue',
    edits: {
      'color.action.primary.bg': '{color.palette.lagoon.600}',
      'color.action.primary.bgHover': '{color.palette.lagoon.700}',
    },
  },
  {
    label: 'Try breaking it: lighten muted text',
    edits: { 'color.text.muted': '{color.palette.ink.400}' },
  },
];

/**
 * The Design Studio: edit the two design-owned files (tokens.json and GUIDELINES.md)
 * with live previews and the same checks CI runs, then propose the change on GitHub.
 */
export function DesignStudio() {
  const draft = useDraft();
  const [tab, setTab] = useState<TabId>('tokens');
  const [contrastOverride, setContrastOverride] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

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
  const contrastBlocks = failingCount > 0 && !contrastOverride;
  const blockedReason = `Propose is off because ${failingCount} contrast pair${
    failingCount === 1 ? ' fails' : 's fail'
  }. Fix the flagged tokens, or tick “I know this fails contrast” to propose it for discussion.`;
  const tokensSummary = useMemo(() => tokensPullRequestSummary(tokenChanges, results), [tokenChanges, results]);

  // ---- Guidelines ----
  const guidelineCheck = useMemo(() => validateGuidelines(draft.guidelines), [draft.guidelines]);
  const lineDiff = useMemo(() => diffLineCounts(guidelinesSource, draft.guidelines), [draft.guidelines]);
  const idChanges = ruleIdChanges(ORIGINAL_RULE_IDS, guidelineCheck.ids);
  const guidelineChangeCount = lineDiff.added + lineDiff.removed;
  const issueCount = guidelineCheck.issues.length;
  const guidelinesSummary = guidelinesPullRequestSummary(lineDiff, idChanges);

  const resetTokens = () => {
    draft.resetTokens();
    setContrastOverride(false);
  };

  const tokensTab = (
    <div className="fw-studio__stack">
      <ChangesBar
        file="tokens"
        changeCount={tokenChanges.length}
        emptyActions={
          <>
            <span className="fw-studio__muted">New here?</span>
            {EXAMPLES.map((example) => (
              <Button
                key={example.label}
                variant="secondary"
                onClick={() => Object.entries(example.edits).forEach(([path, value]) => draft.setToken(path, value))}
              >
                {example.label}
              </Button>
            ))}
          </>
        }
      >
        <ul className="fw-studio__list" aria-label="Token changes">
          {tokenChanges.map((change) => (
            <li key={change.path}>
              <code className="fw-studio__code">{change.path}</code>: <del>{change.from}</del> → <ins>{change.to}</ins>
            </li>
          ))}
        </ul>
      </ChangesBar>
      <div className="fw-studio__body">
        <div className="fw-studio__stack">
          <TokenEditor groups={GROUPS} original={originalFlat} flat={flat} failing={failing} onChange={draft.setToken} />
          <ContrastReport results={results} />
        </div>
        <aside className="fw-studio__side" aria-label="Live preview and contrast">
          <ContrastSummary
            results={results}
            override={
              failingCount > 0 && tokenChanges.length > 0
                ? { checked: contrastOverride, onChange: setContrastOverride }
                : undefined
            }
          />
          <LivePreview variables={previewVariables} />
        </aside>
      </div>
    </div>
  );

  const guidelinesTab = (
    <div className="fw-studio__stack">
      <ChangesBar file="guidelines" changeCount={guidelineChangeCount}>
        <ul className="fw-studio__list" aria-label="Guideline changes">
          <li>
            {lineDiff.added} line{lineDiff.added === 1 ? '' : 's'} added, {lineDiff.removed} line
            {lineDiff.removed === 1 ? '' : 's'} removed
          </li>
          {idChanges.added.length ? <li>New rules: {idChanges.added.join(', ')}</li> : null}
          {idChanges.removed.length ? (
            <li>Removed rules: {idChanges.removed.join(', ')} (code checks or stories that cite them will need updating)</li>
          ) : null}
        </ul>
      </ChangesBar>
      <GuidelinesEditor
        value={draft.guidelines}
        onChange={draft.setGuidelines}
        ruleCount={guidelineCheck.ids.length}
        issues={guidelineCheck.issues}
      />
    </div>
  );

  const statusChip =
    tab === 'tokens' ? (
      <ContrastChip results={results} />
    ) : issueCount === 0 ? (
      <Badge tone="success">
        <CheckCircleIcon />
        {guidelineCheck.ids.length} rules, all IDs unique
      </Badge>
    ) : (
      <Badge tone="warning">
        <WarningIcon />
        {issueCount} heading problem{issueCount === 1 ? '' : 's'}
      </Badge>
    );

  const showRestored = draft.restored && !noticeDismissed;
  const showStale = draft.guidelinesDraftIsStale || draft.tokensDraftIsStale;

  return (
    // sb-unstyled: if this is ever placed on a docs page, keep docs typography out.
    <main className="fw-studio sb-unstyled">
      <header className="fw-studio__topbar">
        <div className="fw-studio__intro">
          <div className="fw-studio__title-row">
            <h1 className="fw-studio__title">Design Studio</h1>
            {statusChip}
          </div>
          <p className="fw-studio__lede">
            Edit the two files design owns, watch real components and contrast results update as you type, then propose
            the change on GitHub. Nothing here changes the live system: every change, even design’s own, goes through a
            pull request and the same checks.
          </p>
        </div>
        {tab === 'tokens' ? (
          <FileActions
            key="tokens"
            file="tokens"
            changeCount={tokenChanges.length}
            newText={newTokensText}
            onReset={resetTokens}
            proposeBlocked={contrastBlocks}
            blockedReason={blockedReason}
            summary={tokensSummary}
          />
        ) : (
          <FileActions
            key="guidelines"
            file="guidelines"
            changeCount={guidelineChangeCount}
            newText={draft.guidelines}
            onReset={draft.resetGuidelines}
            summary={guidelinesSummary}
          />
        )}
      </header>

      {showRestored || showStale ? (
        <div className="fw-studio__notices">
          {showRestored ? (
            <Alert
              tone="info"
              role="status"
              title="Your draft is back. We saved your changes in this browser."
              onDismiss={() => setNoticeDismissed(true)}
              dismissLabel="Dismiss draft notice"
            />
          ) : null}
          {showStale ? (
            <Alert tone="warning" role="status" title="The published files changed since you started this draft">
              {draft.guidelinesDraftIsStale
                ? 'Your guidelines draft is based on an older version and would overwrite newer edits. Reset the guidelines to start from the latest version. '
                : ''}
              {draft.tokensDraftIsStale ? 'Your token edits were re-applied to the latest tokens; check them before proposing.' : ''}
            </Alert>
          ) : null}
        </div>
      ) : null}

      <Tabs
        label="Design files"
        value={tab}
        onChange={(id) => setTab(id as TabId)}
        items={[
          {
            id: 'tokens',
            label: 'Tokens',
            badge: failingCount ? (
              <Badge tone="danger">{failingCount} failing</Badge>
            ) : tokenChanges.length ? (
              <Badge tone="info">{tokenChanges.length}</Badge>
            ) : undefined,
            content: tokensTab,
          },
          {
            id: 'guidelines',
            label: 'Guidelines',
            badge: issueCount ? (
              <Badge tone="warning">{issueCount} to fix</Badge>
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
