# Case study: Fernwick UI, design governance that scales past one designer

**Role:** Product lead and engineer (solo portfolio project)
**Timeline:** December 2026 · built with AI-assisted development
**Links:** [Live Storybook](https://makenna-avakian.github.io/design-system/) · [Repository](https://github.com/makenna-avakian/design-system) · [Guidelines](./guidelines/GUIDELINES.md)

---

## TL;DR

A design system where **one designer owns the standards in two plain files** (design tokens
and written guidelines), and automation applies them across every team's code: deterministic
checks block clear violations, and an AI reviewer flags judgment calls as advisory PR comments.
The goal is to let a single designer support many product teams without becoming the
bottleneck or watching the product drift. In regulated products like healthcare, that matters even more: an inconsistent or
inaccessible screen is a compliance risk, not just a polish issue.

- **Core bet:** the designer owns *rules*, not *screens*. Rules with yes/no answers become
  blocking checks; rules that need judgment get an AI second opinion that never blocks.
- **Key trade-off:** even the designer's own changes go through a pull request and the same
  checks. Slower than a save button, but one path for everyone.
- **Status:** a working portfolio project, not measured with real users. Section 6 is how I'd
  measure it; section 8 is what I'd do next.
- **Try it in two minutes:** open the [Design Studio](https://makenna-avakian.github.io/design-system/?path=/story/design-studio--design-studio)
  and select "Try breaking it: lighten muted text".

---

## 1. The problem

**Situation.** This is based on my real work. At my company, I built a design system and
frontend platform that let one designer support every product team shipping in parallel. The
sole designer was responsible for keeping new frontend components on-brand, creating mockups, and doing visual and UX reviews. A system like this lets developers independently
scope and complete work while design standards are still enforced. Fernwick rebuilds that idea from scratch, with an invented brand,
and pushes it further with AI review and a visual editor.

**What goes wrong:**

- **Drift.** Each team makes small, reasonable local decisions: a slightly different gray,
  a 13 px gap, a second "primary" button. Over months the product stops feeling like one product.
- **The designer becomes a queue.** Every screen needs a look. Reviews arrive late, after the
  code is written, when changes are expensive and feel like nitpicks.
- **Rules live in heads and slide decks.** Engineers want to do the right thing but can't find
  the rule, or find three versions of it.
- **Accessibility regresses quietly.** A color tweak drops text below WCAG contrast and nobody
  notices until an audit.

**Problem statement.** *How might one designer set and maintain design standards for many teams,
so that most issues are caught automatically and early, and the designer's time goes to the
decisions that actually need a designer?*

---

## 2. Users and their jobs

| User | Job to be done | What they need from the system |
| --- | --- | --- |
| **Designer** (system owner) | "Set the standard once and trust that it holds." | Edit rules in plain language, see the effect everywhere, spend review time on hard problems. |
| **Product engineer** | "Ship the feature without guessing what design wants." | Components that are hard to misuse, fast and specific feedback in the PR, a clear way to request an exception. |
| **Product manager** | "Keep quality up without slowing the team down." | Confidence that accessibility and consistency are covered; visibility into where the system is being bent. |
| **Engineering lead** | "Don't add flaky gates to CI." | Deterministic, fast checks that only fail for real problems; nothing non-deterministic blocking merges. |

Design needs a non-technical way to keep track of standards. Product management needs tickets to ship without waiting on design time. Engineering needs reusable components that only need new props passed in.

---

## 3. Approach

### The core bet: the designer owns *rules*, not *screens*

Instead of reviewing every screen, the designer owns two files:

1. **`tokens/tokens.json`**: the named values (colors by job, type scale, spacing scale, motion)
   and, importantly, the list of text/background pairs that must meet contrast.
2. **`guidelines/GUIDELINES.md`**: plain-language rules with stable IDs (`BTN-01`, `DST-02`,
   `FRM-02`...), each saying *what*, *why* and *how it's enforced*.

Everything else derives from those files: generated CSS and TypeScript tokens, the components,
the Storybook docs (the guidelines page renders the Markdown file directly), the CI checks and
the AI reviewer's prompt.

### Three layers of enforcement, matched to the kind of rule

| Kind of rule | Example | Mechanism | Blocking? |
| --- | --- | --- | --- |
| Can be designed into an API | "Icon buttons need a label" | Required prop in the component | Yes (won't compile) |
| Yes/no question about the code | "No hardcoded colors", "Text contrast ≥ 4.5:1" | `npm run check` in CI | Yes |
| Needs judgment | "One primary button per view", "Errors say how to fix it" | AI reviewer comment | **No, advisory** |

---

## 4. Key decisions and trade-offs

### Decision 1: Tokens + plain-language rules, not a design-tool plugin or a lint config

- **Why:** the designer must be able to own and edit the source of truth without an engineer.
  JSON with references (`{color.palette.fern.700}`) and a Markdown file are readable, diffable
  and reviewable in a normal pull request.
- **Trade-off:** JSON and Markdown aren't a visual editor. The **Design Studio** closes that
  gap: a page in Storybook where the designer edits both files with color pickers, dropdowns
  and a live preview of real components, and sees contrast results as they type. Its own
  trade-off is deliberate: it can't commit. "Propose this change on GitHub" copies the new
  file and opens GitHub's editor, so even the designer's edits arrive as a pull request and
  pass the same checks. That's one more step than a save button, and the designer still needs
  a GitHub account and a quick tour of the PR screen. But we love our designers and don't
  mind a little co-work.
- **Rule IDs** are the glue: the checks, the AI comments, the Do / Don't stories and human
  reviewers all cite the same IDs, so every piece of feedback links back to the reason.

### Decision 2: Semantic tokens over raw palette (TOK-04)

- Components use `color.action.primary.bg`, never `fern.700`. That lets design change what
  "primary" means in one place.
- **Trade-off:** more tokens to name and maintain, and an extra rule to enforce.

### Decision 3: Contrast is checked on *declared pairs*, not guessed from code

- The designer lists which text colors sit on which backgrounds (`$contrastPairs`). CI computes
  the WCAG 2.1 ratio for each pair and fails below 4.5:1 (3:1 for borders and focus rings).
- A text token with no declared pair produces a warning, so new colors can't skip the check.
- **Trade-off:** it only checks what's declared. It can't see a one-off combination in product
  code; that's partly why hardcoded colors are banned (TOK-01).

### Decision 4: Deterministic checks for clear rules; AI only for judgment calls

- **Why:** CI gates must be predictable. A check that fails differently on the same code destroys
  trust fast. Regex-level checks are dumb but consistent and explainable.
- The AI is used where rules can't be reduced to a pattern: button hierarchy, label wording,
  error message quality, tone.
- The prompt explicitly tells the AI to **skip** what the deterministic checks already cover,
  so the layers don't duplicate each other.

### Decision 5: AI findings are advisory, never blocking

- The AI workflow always exits successfully and posts **one** comment, updated on each push
  instead of piling up.
- Output is forced into a JSON schema (rule ID, file, line, severity, suggestion). Findings that
  cite a non-existent rule or a file outside the diff are **discarded**, so the model can't invent
  rules or wander.
- **Trade-offs:** some real issues will be missed and some comments will be wrong. The comment
  says so plainly and points to the rule, so the engineer can judge. There's also an API cost per
  pull request, though it should be minimal.
- **The feedback loop:** if the AI keeps flagging the same thing, that's a signal to promote the
  rule a layer: into a deterministic check or a component constraint.

### Decision 6: Exceptions are allowed, but must be written down (GOV-01)

- A `design-rules-ignore` comment needs a rule ID **and** a reason, or the check fails.
- **Why:** a system with no escape hatch gets bypassed. A visible, explained exception is
  better than a silent workaround, and it shows design where the rules don't fit reality.

### What I chose not to build (yet)

- Dark mode / multi-brand theming (the token structure supports it; out of scope).
- Visual regression testing.
- A dashboard of findings over time.

---

## 5. What shipped

- **Design tokens** with references, generated to CSS custom properties and typed TypeScript.
- **Plain-language guidelines**: 25 rules across tokens, accessibility, buttons, destructive
  actions, forms, content and governance, each with an ID and enforcement method.
- **11 accessible components** (Button, IconButton, TextField, Select, Checkbox, Card, Badge,
  Alert, Modal, ConfirmDialog, Tabs): keyboard-operable, visible focus, 44 px touch targets,
  each with a Do / Don't story citing the guidelines.
- **Deterministic checks** (zero dependencies): hardcoded colors, off-scale spacing, raw type /
  shadow / motion values, raw palette use, missing alt text, and WCAG contrast for every
  declared token pair, with GitHub annotations and a job summary.
- **AI design reviewer**: diff + guidelines → structured findings → one advisory PR comment.
- **CI/CD**: checks, type check, tests and Storybook build on every PR; Storybook published to
  GitHub Pages on every merge to `main`.
- **Storybook docs**: Introduction, Governance, Guidelines (rendered from the Markdown source)
  and Tokens.
- **Design Studio** (in Storybook): edit tokens and guidelines in the browser, with a live
  component preview, live WCAG contrast results and rule-ID checks. Changes leave as a GitHub
  pull request, never a direct commit, with a step-by-step handoff and a suggested PR
  description.


---

## 6. How I'd measure success

These are the metrics I'd track if this were rolled out to real teams. **No results are claimed
here.** This is a portfolio project and has not been measured with real users.

| Goal | Metric | How to measure |
| --- | --- | --- |
| Catch issues earlier | Guideline violations per merged PR (deterministic) | CI logs: errors per PR over time |
| Reduce designer load | Time from PR opened to design sign-off | PR timestamps for PRs that request design review |
| Focus designer time | Share of design-review comments that are judgment calls vs. mechanical | Tag or sample review comments |
| AI is useful, not noise | AI finding acceptance rate (fixed or acknowledged ÷ total) | Reactions on the comment, or follow-up commits touching flagged lines |
| Rules fit reality | Number of `design-rules-ignore` exceptions, by rule | `grep` in CI; rising counts mean a rule needs rethinking |
| Accessibility holds | Contrast failures reaching `main` | Should be zero, enforced by CI |
| Adoption | Share of UI built from system components vs. custom | Import analysis across product repos |
| *Guardrail:* checks don't slow teams down | CI time added per PR; share of blocking failures engineers dispute | CI timings; exception comments and threads on failed checks |

**Leading indicator I'd watch first:** AI finding acceptance rate. If engineers ignore most
comments in the first few weeks, the prompt or the rules need work before anything else.


---

## 7. Risks and open questions

- **Over-automation feels like policing.** Mitigation: blocking only for clear, objective rules;
  friendly messages that explain *why*; an exception path with no approval required.
- **AI quality varies by model and prompt.** Mitigation: model is configurable; prompt lives in a
  design-owned file; findings are validated against real rule IDs.
- **Regex checks have blind spots** (e.g. a duration split across lines). Mitigation: they're
  documented as heuristics; a later version could parse CSS and TSX properly.
- **Ownership concentration.** If the one designer leaves, the rules remain readable by anyone,
  but someone needs to own them.
- **Designers may not adopt a GitHub-based flow.** The Design Studio removes the code editor, but
  the last step still happens on GitHub. Mitigation: a step-by-step handoff in the Studio and a
  suggested PR description; the open question is whether that's enough, which only testing with
  designers can answer.
- **Generated files can lag.** A Studio PR changes only `tokens.json`. CI regenerates the token
  files for each run, so checks see the real change, but the committed copies in `src/tokens/`
  stay stale until someone runs `npm run tokens`. A bot commit, or not committing generated
  files at all, would close this.
- **PR diffs go to a third party.** The AI reviewer sends PR diffs to a third-party model API. In a
  regulated product that needs security sign-off first, and diffs must never carry real data
  (fixtures, logs). The reviewer is off until the API key is added, so it can be adopted later.

---

## 8. What I'd do next

1. **Test the riskiest assumption first:** that a designer will finish a change through GitHub.
   Run the Design Studio's propose flow with a few designers and watch where they stall.
2. **Pilot with one product team** before rolling out, and watch the AI finding acceptance rate
   (section 6) for the first few weeks.
3. **Close the generated-files gap** above, so `main` never holds stale token files.
4. **Promote repeat AI findings** into deterministic checks or component constraints, as the
   feedback loop in Decision 5 describes.
5. **Replace regex checks with real CSS and TSX parsing** once the rules settle, to remove the
   known blind spots.

---

## 9. What I learned

- **A weakness can become the feature.** My first version admitted a trade-off: no visual editor,
  so designers had to open a pull request or pair with a developer. Building the Design Studio
  turned that weakness into the best demo in the project.
- **Own rules, not screens.** Reviewing every screen doesn't scale. Giving the designer ownership
  of the rules, and letting automation apply them, is what lets one designer support many teams.
- **Let AI advise, and let checks block.** Keeping AI out of anything that can block a merge is
  what makes teams willing to listen to it. Predictable checks earn trust; advisory comments earn
  attention.
