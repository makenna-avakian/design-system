# Fernwick UI guidelines

**Owner:** Design. **Last reviewed:** 12/1/2026

These are the rules every product built with Fernwick UI follows. They are written
for people, not for machines: if a rule is hard to understand, it is a bad rule
and we should fix the wording.

Each rule has an ID (like `BTN-01`). The code checks, the AI reviewer and the people
reviewing pull requests all cite these IDs, so you can always find the "why" here.

## How rules are enforced

| Enforced by | What it means | Blocks a merge? |
| --- | --- | --- |
| **Code check** | `npm run check` finds it automatically, every time. | Yes |
| **Component** | The component makes the wrong thing impossible or awkward (for example, a required prop). | Yes (it will not compile) |
| **AI reviewer** | An AI reads the pull request and leaves a comment that cites the rule. | No, it is advice |
| **Human review** | A designer looks at it. | When requested |

Rule of thumb: if a rule can be checked with a yes/no question about the code, it
becomes a code check. If it takes judgment ("is this the *main* action?"), the AI
reviewer flags it and a person decides.

## Changing these rules

1. Edit this file (or `tokens/tokens.json`) and open a pull request.
2. Design approves it (see `CODEOWNERS`).
3. When it merges, the checks, the AI reviewer and the Storybook docs all use the new
   version. Nobody has to update anything else.

Want an exception for one line of code? Add a comment with the rule ID **and a reason**:
`/* design-rules-ignore-next-line TOK-02 -- why this is needed */`.
An exception without a reason fails the check (`GOV-01`).

---

## Tokens

Design tokens are the named values (colors, spacing, type sizes) that live in
`tokens/tokens.json`. Using a token instead of a raw value means that when design
changes the value, every product changes with it.

### TOK-01 Colors come from semantic color tokens
Use colors named for their job (`color.text.muted`, `color.action.primary.bg`), never
a hex code or `rgb()` value.
*Why:* a raw hex code will not follow a rebrand, dark mode or a contrast fix.
*Enforced by:* Code check.

### TOK-02 Spacing, sizes and radii come from the scale
Spacing uses the scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px. Other sizes
(touch targets, icon sizes, corner radius) use their size tokens.
*Why:* a shared rhythm makes different teams' screens feel like one product.
*Enforced by:* Code check. Values off the scale fail; raw values that happen to be on
the scale get a warning asking for the token.

### TOK-03 Type uses the type scale
Font sizes, weights and families come from `font.*` tokens. Body text is `font.size.md`
(16 px). Do not go below `font.size.xs` (12 px), and only use it for supporting labels.
*Enforced by:* Code check.

### TOK-04 Components use semantic tokens, not the raw palette
The palette (`color.palette.*`) is the paint box design uses to build semantic tokens.
Components use the semantic tokens. If no semantic token fits, ask design for one.
*Why:* if a component uses `fern.700` directly, design cannot change what "primary"
means without hunting through code.
*Enforced by:* Code check.

### TOK-05 Shadows come from elevation tokens
Use `shadow.sm` (resting cards), `shadow.md` (menus, popovers) or `shadow.lg` (dialogs).
*Enforced by:* Code check.

### TOK-06 Motion uses motion tokens and respects reduced motion
Transitions use `motion.duration.*` and `motion.easing.*`. These tokens drop to zero
for people who turn on "reduce motion" in their system settings. Nothing important
should only be communicated through animation.
*Enforced by:* Code check (durations), AI reviewer (meaning).

---

## Accessibility

We aim for [WCAG 2.1](https://www.w3.org/TR/WCAG21/) level AA everywhere.

### A11Y-01 Text contrast is at least 4.5:1
Text must have a contrast ratio of at least **4.5:1** against its background
(**3:1** for large text: 24 px regular or 19 px bold and up). WCAG 2.1 SC 1.4.3.
*Enforced by:* Code check. Every text color token is paired with the backgrounds it
sits on in `tokens.json` (`$contrastPairs`), and the check computes the ratio. If you
add a text color, add its pairs.

### A11Y-02 Controls and focus rings are at least 3:1
Input borders, checkbox outlines, focus rings and meaningful icons need **3:1** against
their background. WCAG 2.1 SC 1.4.11.
*Enforced by:* Code check (token pairs).

### A11Y-03 Everything works with a keyboard, and focus is always visible
Anything you can click, you can reach with Tab and use with Enter or Space. Focus
always shows a visible ring. Do not remove outlines without a replacement.
*Enforced by:* Component (all Fernwick components), AI reviewer (custom code).

### A11Y-04 Images have alt text
Describe what the image tells the user. If it is decorative, use `alt=""` so screen
readers skip it.
*Enforced by:* Code check.

### A11Y-05 Do not rely on color alone
Pair color with text or an icon. A red border is not an error message; "Enter a date
after today" is.
*Enforced by:* Component (Alert and Badge always show text), AI reviewer.

### A11Y-06 Touch targets are at least 44 by 44 px
Anything tappable is at least 44 by 44 CSS pixels, even when it looks smaller.
*Enforced by:* Component (`size.touchTarget` token in Button, IconButton, Checkbox, Tabs),
AI reviewer (custom code).

---

## Buttons

### BTN-01 One primary button per view
Each screen, dialog or card has at most **one** primary button: the thing most people
came to do. Everything else is secondary or ghost.
*Why:* when everything is loud, nothing is. People should never have to guess the
main path.
*Enforced by:* AI reviewer.

### BTN-02 Button labels are verbs
Say what will happen: "Save changes", "Send invite", "Delete project". Avoid "OK",
"Yes", "Submit" or "Click here".
*Enforced by:* AI reviewer.

### BTN-03 Icon-only buttons have a text label
Icon-only buttons need a label for screen readers, and it shows as a tooltip.
*Enforced by:* Component (`IconButton` requires `label`).

---

## Destructive actions

### DST-01 Destructive actions ask for confirmation
Anything that deletes, removes access or cannot be undone uses the `destructive`
button variant **and** asks for confirmation (use `ConfirmDialog`). If the action can
be undone, an "Undo" option is better than a confirmation.
*Enforced by:* Component (`ConfirmDialog`), AI reviewer.

### DST-02 Confirmations name the thing and the consequence
The title says what will happen to what ("Delete *Spring launch*?"). The body says
what it means ("Its 12 tasks will be deleted too. This cannot be undone."). The
confirm button repeats the verb ("Delete project"), never "OK" or "Yes".
*Enforced by:* AI reviewer.

### DST-03 Big, irreversible actions ask you to type the name
For actions that destroy a lot of work (deleting a workspace), ask people to type the
name to confirm.
*Enforced by:* Component (`ConfirmDialog` `confirmationText`), AI reviewer.

---

## Forms

### FRM-01 Every field has a visible label
Placeholders disappear when you type, so they are not labels. Use them for examples
only ("e.g. Spring launch").
*Enforced by:* Component (`label` is required on TextField, Select and Checkbox).

### FRM-02 Error messages say what happened and how to fix it
Good: "Enter a due date after today." Bad: "Invalid date." Do not blame the user, and
do not use error codes on their own.
*Enforced by:* AI reviewer.

### FRM-03 Mark required fields the same way everywhere
Use the `required` prop, which adds "(required)" to the label. Do not use a lone
asterisk.
*Enforced by:* Component, AI reviewer.

---

## Content and feedback

### CNT-01 Use sentence case
"Create project", not "Create Project". Proper nouns keep their capitals.
*Enforced by:* AI reviewer.

### CNT-02 Plain, friendly language
Short sentences. Everyday words. Say "you" to the user. No jargon, no blame.
*Enforced by:* AI reviewer.

### FBK-01 Match the alert tone to its meaning
`danger` only for errors and failures, `warning` for "this might go wrong",
`success` for "it worked", `info` for anything else. Every alert has text, not just
a color (A11Y-05).
*Enforced by:* AI reviewer.

---

## Governance

### GOV-01 Exceptions are written down
Breaking a rule is sometimes right. When you do, leave a `design-rules-ignore` comment
with the rule ID and a reason so the next person knows it was on purpose.
*Enforced by:* Code check.
