// The two design-owned files, bundled as text so the studio can edit them in place.
import guidelinesSource from '../../guidelines/GUIDELINES.md?raw';
import tokensSource from '../../tokens/tokens.json?raw';
import type { ContrastPair } from '../../scripts/lib/contrast-pairs.mjs';
import { flattenTokens } from './model';

export { guidelinesSource, tokensSource };

const tokenTree = JSON.parse(tokensSource) as Record<string, unknown> & {
  $contrastPairs?: ContrastPair[];
};

/** Flat token map of the published tokens.json: path -> raw value. */
export const originalFlat: Map<string, string> = flattenTokens(tokenTree);

/** The foreground/background pairs design has declared for the contrast check. */
export const contrastPairs: ContrastPair[] = tokenTree.$contrastPairs ?? [];

const REPO_EDIT_URL = 'https://github.com/makenna-avakian/design-system/edit/main';

export const FILES = {
  tokens: {
    path: 'tokens/tokens.json',
    downloadName: 'tokens.json',
    mimeType: 'application/json',
    editUrl: `${REPO_EDIT_URL}/tokens/tokens.json`,
  },
  guidelines: {
    path: 'guidelines/GUIDELINES.md',
    downloadName: 'GUIDELINES.md',
    mimeType: 'text/markdown',
    editUrl: `${REPO_EDIT_URL}/guidelines/GUIDELINES.md`,
  },
} as const;

export type FileKey = keyof typeof FILES;
