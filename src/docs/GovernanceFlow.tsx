import './docs.css';

const STEPS = [
  { who: 'Designer', what: 'Edits tokens/tokens.json or guidelines/GUIDELINES.md, in the Design Studio or a code editor, and opens a pull request.' },
  { who: 'CODEOWNERS', what: 'Design must approve changes to those two files. Engineers can propose; design decides.' },
  { who: 'Merge', what: 'Tokens regenerate. Every component, story and product using Fernwick UI picks up the change.' },
  { who: 'Product PRs', what: 'Code checks fail clear violations (contrast, hardcoded colors, off-scale spacing).' },
  { who: 'AI reviewer', what: 'Comments on judgment calls (one primary button, verb labels, error wording), citing rule IDs. Advisory only.' },
  { who: 'Designer', what: 'Spends review time on the hard questions, and turns repeat AI findings into new rules or components.' },
];

/** The ownership loop: six numbered steps in an evenly sized grid. */
export function GovernanceFlow() {
  return (
    // sb-unstyled: Storybook's docs list styles would otherwise shift the first card.
    <div className="sb-unstyled fw-docs-block fw-docs-block--wide">
      <ol className="fw-flow" aria-label="How a design decision reaches every product">
        {STEPS.map((step, index) => (
          <li className="fw-flow__step" key={step.what}>
            <span className="fw-flow__head">
              <span className="fw-flow__number" aria-hidden="true">
                {index + 1}
              </span>
              <span className="fw-flow__who">{step.who}</span>
            </span>
            <p className="fw-flow__what">{step.what}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
