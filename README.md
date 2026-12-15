# Fernwick UI

**A design system where the designer owns the standards, and code enforces them everywhere.**

[**Live Storybook →**](https://makenna-avakian.github.io/design-system/) &nbsp;·&nbsp; [Design Studio](https://makenna-avakian.github.io/design-system/?path=/story/design-studio--design-studio) &nbsp;·&nbsp; [Case study](./CASE_STUDY.md) &nbsp;·&nbsp; [Guidelines](./guidelines/GUIDELINES.md)

[![CI](https://github.com/makenna-avakian/design-system/actions/workflows/ci.yml/badge.svg)](https://github.com/makenna-avakian/design-system/actions/workflows/ci.yml)
[![Deploy Storybook](https://github.com/makenna-avakian/design-system/actions/workflows/deploy-storybook.yml/badge.svg)](https://github.com/makenna-avakian/design-system/actions/workflows/deploy-storybook.yml)

> Fernwick is a fictional project-planning product, invented for this portfolio piece.
> All brand names, teams and example content are made up.

**Five minutes?** Open the [live Storybook](https://makenna-avakian.github.io/design-system/):
the Introduction page has a short guided tour. Then read the [case study](./CASE_STUDY.md) for
the problem, decisions, trade-offs and how I'd measure success.

---

## The idea

One designer supporting many product teams cannot review every screen. So instead of
reviewing screens, the designer owns **two files**:

| File | What it holds |
| --- | --- |
| [`tokens/tokens.json`](./tokens/tokens.json) | Colors, type, spacing, radius, shadow, motion, plus the text/background pairs that must pass WCAG contrast. |
| [`guidelines/GUIDELINES.md`](./guidelines/GUIDELINES.md) | Plain-language rules, each with an ID like `BTN-01` ("one primary button per view"). |

Everything else reads from those files:

- **Components** use only tokens, so a token change reaches every product.
- **Deterministic checks** (`npm run check`) fail the build on clear-cut rules: hardcoded colors, off-scale spacing, contrast below 4.5:1.
- **An AI reviewer** comments on each pull request about judgment calls (one primary button, verb labels, helpful error messages), citing rule IDs. It is advisory and never blocks a merge.
- **Storybook** renders the guidelines, tokens and Do / Don't examples, so the docs can't drift from the source.

## Design Studio

[**Open the Design Studio →**](https://makenna-avakian.github.io/design-system/?path=/story/design-studio--design-studio)

A page inside the published Storybook where the designer edits those two files without
touching code:

- **Tokens tab.** Palette colors with a color picker and hex field; semantic colors as a
  dropdown of palette colors, with the resolved swatch; spacing, type sizes and radius as
  number inputs.
- **Live preview.** Real Fernwick components (buttons, text field, alerts, badges, card,
  tabs) restyled as you type. The edited values are applied as CSS variables on the preview
  container only, so nothing else in Storybook changes.
- **Live contrast.** Every `$contrastPairs` entry is re-checked on each edit, with the same
  code CI runs (`scripts/lib/contrast-pairs.mjs`). Failing pairs, and the tokens that feed
  them, are flagged with their rule ID (`A11Y-01`, `A11Y-02`).
- **Guidelines tab.** A Markdown editor with a rendered preview, warning about duplicate
  rule IDs or rule headings without an ID.
- **Changes panel.** What changed (`token: old → new`, lines added/removed), plus Reset,
  Copy file, Download file and **Propose on GitHub**. Propose copies the whole new file,
  opens it in GitHub's editor and shows a short checklist: paste, choose "Create a new branch
  for this commit and start a pull request", and add a description (the studio drafts one
  from your changes). CI and the AI reviewer then run on it as usual. If contrast fails,
  Propose stays off, with the reason shown, until you tick "I know this fails contrast".
- **Example edits.** With no changes yet, two buttons apply a sample edit: a rebrand that
  passes, and a lighter muted text that fails contrast. Handy for a first look or a demo.

The studio deliberately **cannot commit**. Every change, even the designer's own, goes
through a pull request and the same checks. Drafts are saved in the browser
(`localStorage`), so a refresh doesn't lose work; Reset clears them. The edited files keep
their exact formatting: only the changed values differ, so the PR diff is easy to review.

A studio PR changes only `tokens/tokens.json`, so CI regenerates `src/tokens/` for each run
instead of failing on stale generated files (it leaves a notice). The committed copies catch up
the next time someone runs `npm run tokens`.

## Governance model

```mermaid
flowchart LR
    D["Designer"] -->|edits| T["tokens/tokens.json"]
    D -->|edits| G["guidelines/GUIDELINES.md"]
    T -->|npm run tokens| C["Components<br/>(tokens only)"]
    T --> K["Code checks<br/>tokens + WCAG contrast"]
    G --> K
    G --> AI["AI reviewer<br/>judgment calls"]
    G --> SB["Storybook docs"]
    C --> SB
    PR["Product team PR"] --> K
    PR --> AI
    K -->|"blocks on errors"| M{"Merge"}
    AI -.->|"advisory comment"| M
    AI -.->|"repeat findings become new rules"| D
```

| Layer | Catches | Blocks merge? |
| --- | --- | --- |
| Component APIs | Missing labels, unconfirmed destructive actions, small touch targets | Yes (won't compile or can't be built wrong) |
| `npm run check` | Hardcoded colors, off-scale px, raw font sizes / shadows / durations, raw palette use, missing alt, contrast | Yes |
| AI reviewer | Button hierarchy, label wording, error message quality, tone, keyboard access in custom code | No, advisory |
| Human design review | Everything else | When requested |

`CODEOWNERS` requires design approval for changes to `tokens/`, `guidelines/` and the AI
prompt. Anyone can propose a rule change; design decides.

## What's inside

```
tokens/tokens.json            Design tokens + contrast pairs (design owns)
guidelines/GUIDELINES.md      Plain-language rules with IDs (design owns)
scripts/
  build-tokens.mjs            tokens.json -> src/tokens/tokens.css + src/tokens/index.ts
  check-design-rules.mjs      Code scan + WCAG contrast check (no dependencies)
  ai-design-review.mjs        PR diff + guidelines -> Anthropic API -> PR comment
  review-prompt.md            The AI prompt, readable and editable by design
  lib/                        Contrast math and pairs, token helpers, rule checks,
                              guideline parsing (shared by CI and the Design Studio)
src/
  components/                 Button, IconButton, TextField, Select, Checkbox, Card,
                              Badge, Alert, Modal, ConfirmDialog, Tabs
  docs/                       Storybook pages: Introduction, Governance, Guidelines, Tokens
  studio/                     Design Studio: edit tokens and guidelines in Storybook
  tokens/                     Generated. Do not edit by hand.
tests/                        Vitest: contrast math, token resolution, rule checks, studio logic
.github/workflows/            CI, AI review, Storybook deploy to GitHub Pages
```

## Run it locally

Requires Node 22 (see `.nvmrc`).

```bash
npm install
npm run tokens        # generate src/tokens/* from tokens/tokens.json
npm run storybook     # http://localhost:6006
npm run check         # token files up to date + design rules + WCAG contrast
npm test              # unit tests
npm run typecheck
```

Other scripts:

| Script | What it does |
| --- | --- |
| `npm run check:rules` | Only the code scan |
| `npm run check:contrast` | Only the contrast check |
| `npm run build-storybook` | Static build into `storybook-static/` |
| `npm run review:ai -- --dry-run` | Run the AI reviewer against `origin/main` and print the result instead of posting it (needs `ANTHROPIC_API_KEY`) |
| `npm run ci` | Everything CI runs, in order |

### Try the enforcement

1. In `tokens/tokens.json`, change `color.text.muted` to `{color.palette.ink.400}`.
2. Run `npm run tokens && npm run check`. The contrast check fails and lists every pair
   that dropped below 4.5:1, citing `A11Y-01`.
3. Add `padding: 13px;` to any component CSS file and run `npm run check:rules`. It fails
   with `TOK-02` and lists the spacing scale.

### Exceptions

Rules can be broken on purpose, but the reason must be written down (`GOV-01`):

```css
/* design-rules-ignore-next-line TOK-02 -- the standard visually-hidden pattern needs a 1px box */
width: 1px; height: 1px; margin: -1px;
```

## Set up on GitHub

### 1. Publish Storybook to GitHub Pages

1. Push to `main`.
2. Go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The **Deploy Storybook to GitHub Pages** workflow runs on every push to `main`
   (or run it by hand from the Actions tab).

The site is published at **https://makenna-avakian.github.io/design-system/**. Storybook's
static build uses relative paths, so it works under the `/design-system/` sub-path with no
extra configuration. (If you ever need an absolute base, set `STORYBOOK_BASE_PATH`; see
`.storybook/main.ts`.)

### 2. Turn on the AI reviewer

1. Get an API key from the [Anthropic Console](https://console.anthropic.com/).
2. Go to **Settings → Secrets and variables → Actions → New repository secret**.
   Name: `ANTHROPIC_API_KEY`.
3. Optional: under the **Variables** tab, add `AI_REVIEW_MODEL` to choose a different
   model. The default is `claude-sonnet-5-5`.

Without the secret, the workflow skips with a notice instead of failing. Pull requests
from forks don't receive secrets, so they're skipped too.

### 3. Protect `main` (recommended)

**Settings → Branches → Add rule** for `main`: require the **CI** check to pass and
require review from code owners. Don't make the AI review a required check; it's
advisory by design.

## How the AI reviewer works

1. Diffs the PR against its base branch (generated token files and the lockfile are left out).
2. Sends the diff, the full guidelines and [`scripts/review-prompt.md`](./scripts/review-prompt.md)
   to the Anthropic Messages API, with a tool schema that forces structured JSON:
   `rule_id`, `file`, `line`, `severity`, `issue`, `suggestion`.
3. Drops any finding that cites a rule ID not in `GUIDELINES.md`, or a file not in the diff.
4. Posts **one** PR comment (and updates it on later pushes) with links to the exact lines
   and to each rule.
5. Always exits successfully. It's a second pair of eyes, not a gate.

The prompt tells the model to skip anything the deterministic checks already cover, so the
two layers don't duplicate each other.

## Tech

React 18, TypeScript 5, Storybook 8 (Vite, Essentials, a11y addon), Vitest. The token
build, design checks and AI reviewer are plain Node ESM scripts with **no dependencies**,
so they run anywhere.

## License

[MIT](./LICENSE) © Makenna Avakian
