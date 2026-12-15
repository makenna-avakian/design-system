import { useId } from 'react';
import type { ContrastResult } from '../../scripts/lib/contrast-pairs.mjs';
import { Alert } from '../components/Alert/Alert';
import { Badge } from '../components/Badge/Badge';

/** One-line summary, shown at the top of the Tokens tab. */
export function ContrastSummary({ results }: { results: ContrastResult[] }) {
  const failing = results.filter((r) => !r.pass);
  if (failing.length === 0) {
    return (
      <Alert tone="success" title={`All ${results.length} contrast pairs pass`}>
        Every declared text and control color meets WCAG 2.1 AA (A11Y-01, A11Y-02).
      </Alert>
    );
  }
  return (
    // role="status": re-announced politely on each edit instead of interrupting.
    <Alert tone="danger" role="status" title={`${failing.length} of ${results.length} contrast pairs fail`}>
      {failing
        .map((r) => `${r.pair.fg} on ${r.pair.bg} (${r.ratio === null ? 'cannot compute' : `${r.ratio.toFixed(2)}:1`}, needs ${r.required}:1, ${r.rule})`)
        .join('; ')}
      . Tokens that feed these pairs are flagged in the editor. CI would block this change.
    </Alert>
  );
}

/** Every declared pair with its ratio, recomputed on each edit. */
export function ContrastReport({ results }: { results: ContrastResult[] }) {
  const headingId = useId();
  const ordered = [...results].sort((a, b) => Number(a.pass) - Number(b.pass));
  return (
    <section aria-labelledby={headingId} className="fw-studio__stack">
      <h2 className="fw-studio__section-title" id={headingId}>
        Contrast check
      </h2>
      <p className="fw-studio__note">
        The same check CI runs (scripts/lib/contrast-pairs.mjs). Failing pairs are listed first.
      </p>
      <div className="fw-studio__table-wrap">
        <table className="fw-studio__table">
          <thead>
            <tr>
              <th scope="col">Result</th>
              <th scope="col">Pair</th>
              <th scope="col">Ratio</th>
              <th scope="col">Rule</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((r) => (
              <tr key={`${r.pair.fg}|${r.pair.bg}`} className={r.pass ? undefined : 'fw-studio__row--failing'}>
                <td>{r.pass ? <Badge tone="success">Pass</Badge> : <Badge tone="danger">Fail</Badge>}</td>
                <th scope="row">
                  <span className="fw-studio__inline">
                    <span className="fw-studio__sample" style={{ color: r.fgValue, background: r.bgValue }} aria-hidden="true">
                      Aa
                    </span>
                    <span>
                      <code className="fw-studio__code">{r.pair.fg}</code> on <code className="fw-studio__code">{r.pair.bg}</code>
                      {r.pair.usage ? <span className="fw-studio__note"> · {r.pair.usage}</span> : null}
                    </span>
                  </span>
                </th>
                <td className="fw-studio__ratio">
                  {r.ratio === null ? r.error : `${r.ratio.toFixed(2)}:1`}
                  <span className="fw-studio__note"> (needs {r.required}:1)</span>
                </td>
                <td>
                  <code className="fw-studio__code">{r.rule}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
