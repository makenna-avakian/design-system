import type { ContrastResult } from '../../scripts/lib/contrast-pairs.mjs';
import { Alert } from '../components/Alert/Alert';
import { Badge } from '../components/Badge/Badge';
import { Card } from '../components/Card/Card';
import { Checkbox } from '../components/Checkbox/Checkbox';
import { CheckCircleIcon, ErrorIcon } from '../icons';

const describe = (r: ContrastResult) =>
  `${r.pair.fg} on ${r.pair.bg}: ${r.ratio === null ? 'cannot compute' : `${r.ratio.toFixed(2)}:1`}, needs ${r.required}:1`;

/** Slim status chip for the header. */
export function ContrastChip({ results }: { results: ContrastResult[] }) {
  const failing = results.filter((r) => !r.pass).length;
  return failing === 0 ? (
    <Badge tone="success">
      <CheckCircleIcon />
      All {results.length} contrast pairs pass
    </Badge>
  ) : (
    <Badge tone="danger">
      <ErrorIcon />
      {failing} of {results.length} contrast pairs fail
    </Badge>
  );
}

export interface ContrastSummaryProps {
  results: ContrastResult[];
  /** Only shown when something fails and there are changes to propose. */
  override?: { checked: boolean; onChange: (checked: boolean) => void };
}

/** Compact summary beside the live preview. */
export function ContrastSummary({ results, override }: ContrastSummaryProps) {
  const failing = results.filter((r) => !r.pass);
  if (failing.length === 0) {
    return <Alert tone="success" title={`All ${results.length} contrast pairs pass WCAG 2.1 AA`} />;
  }
  return (
    // role="status": announced politely on each edit instead of interrupting typing.
    <Alert tone="danger" role="status" title={`${failing.length} of ${results.length} contrast pairs fail`}>
      <ul className="fw-studio__list">
        {failing.map((r) => (
          <li key={`${r.pair.fg}|${r.pair.bg}`}>
            {describe(r)} ({r.rule})
          </li>
        ))}
      </ul>
      <p className="fw-studio__alert-note">
        The tokens behind these pairs are flagged in the editor. CI would block this change from merging.
      </p>
      {override ? (
        <Checkbox
          label="I know this fails contrast"
          description="Lets you propose it anyway, for example to discuss it in the pull request. CI will still fail until every pair passes."
          checked={override.checked}
          onChange={(event) => override.onChange(event.target.checked)}
        />
      ) : null}
    </Alert>
  );
}

/** Every declared pair with its ratio, recomputed on each edit. Failing pairs first. */
export function ContrastReport({ results }: { results: ContrastResult[] }) {
  const ordered = [...results].sort((a, b) => Number(a.pass) - Number(b.pass));
  return (
    <Card
      as="section"
      headingLevel={2}
      title="Contrast pairs"
      description="Every pair declared in tokens.json, checked with the same code CI runs (scripts/lib/contrast-pairs.mjs)."
    >
      <table className="fw-studio__table">
        <colgroup>
          <col className="fw-studio__col-result" />
          <col />
          <col className="fw-studio__col-ratio" />
          <col className="fw-studio__col-rule" />
        </colgroup>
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
                <span className="fw-studio__pair">
                  <span className="fw-studio__sample" style={{ color: r.fgValue, background: r.bgValue }} aria-hidden="true">
                    Aa
                  </span>
                  <span className="fw-studio__pair-text">
                    <span>
                      <code className="fw-studio__code">{r.pair.fg}</code> on <code className="fw-studio__code">{r.pair.bg}</code>
                    </span>
                    {r.pair.usage ? <span className="fw-studio__muted">{r.pair.usage}</span> : null}
                  </span>
                </span>
              </th>
              <td>
                <span className="fw-studio__ratio">{r.ratio === null ? '—' : `${r.ratio.toFixed(2)}:1`}</span>
                <span className="fw-studio__muted">{r.ratio === null ? r.error : `needs ${r.required}:1`}</span>
              </td>
              <td>
                <code className="fw-studio__code">{r.rule}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
