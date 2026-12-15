import { useCallback, useEffect, useState } from 'react';
import { readStoredDraft, writeStoredDraft } from './browser';
import { fingerprint, parseDraft, pruneEdits, type TokenEdits } from './model';
import { guidelinesSource, originalFlat, tokensSource } from './sources';

const TOKENS_BASE = fingerprint(tokensSource);
const GUIDELINES_BASE = fingerprint(guidelinesSource);

/**
 * The designer's work in progress, saved to localStorage on every change so a
 * refresh does not lose it.
 */
export function useDraft() {
  const [stored] = useState(() => parseDraft(readStoredDraft()));
  const [tokenEdits, setTokenEdits] = useState<TokenEdits>(() =>
    stored ? pruneEdits(originalFlat, stored.tokenEdits) : {},
  );
  const [guidelines, setGuidelines] = useState<string>(() => stored?.guidelines ?? guidelinesSource);

  const restored = Boolean(stored && (Object.keys(stored.tokenEdits).length > 0 || stored.guidelines !== null));
  // The published guidelines changed after this draft was started: the draft would overwrite them.
  const guidelinesDraftIsStale = Boolean(stored && stored.guidelines !== null && stored.guidelinesBase !== GUIDELINES_BASE);
  const tokensDraftIsStale = Boolean(stored && Object.keys(stored.tokenEdits).length > 0 && stored.tokensBase !== TOKENS_BASE);

  useEffect(() => {
    const hasTokenEdits = Object.keys(tokenEdits).length > 0;
    const hasGuidelineEdits = guidelines !== guidelinesSource;
    if (!hasTokenEdits && !hasGuidelineEdits) {
      writeStoredDraft(null);
      return;
    }
    writeStoredDraft(
      JSON.stringify({
        version: 1,
        tokenEdits,
        guidelines: hasGuidelineEdits ? guidelines : null,
        tokensBase: TOKENS_BASE,
        guidelinesBase: GUIDELINES_BASE,
      }),
    );
  }, [tokenEdits, guidelines]);

  const setToken = useCallback((path: string, value: string) => {
    setTokenEdits((prev) => pruneEdits(originalFlat, { ...prev, [path]: value }));
  }, []);

  const resetTokens = useCallback(() => setTokenEdits({}), []);
  const resetGuidelines = useCallback(() => setGuidelines(guidelinesSource), []);

  return {
    tokenEdits,
    setToken,
    resetTokens,
    guidelines,
    setGuidelines,
    resetGuidelines,
    restored,
    tokensDraftIsStale,
    guidelinesDraftIsStale,
  };
}
