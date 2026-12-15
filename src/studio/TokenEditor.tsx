import { useEffect, useId, useState, type ReactNode } from 'react';
import type { ContrastResult } from '../../scripts/lib/contrast-pairs.mjs';
import { Badge } from '../components/Badge/Badge';
import { Card } from '../components/Card/Card';
import '../components/Field/Field.css';
import { cx } from '../utils/cx';
import {
  formatLength,
  isHexColor,
  parseLength,
  toColorInputValue,
  tryResolve,
  withAlphaOf,
  type TokenGroups,
} from './model';

interface RowState {
  /** Current (possibly edited) raw value. */
  value: string;
  original: string;
  /** Failing contrast results this token takes part in. */
  failing?: ContrastResult[];
}

/** Group paths by one segment: ("color.palette.fern.700", 2) -> "fern". */
function groupBy(paths: string[], label: (path: string) => string): Array<[string, string[]]> {
  const groups = new Map<string, string[]>();
  for (const path of paths) {
    const key = label(path);
    groups.set(key, [...(groups.get(key) ?? []), path]);
  }
  return [...groups];
}

function RowName({ id, name, state }: { id: string; name: string; state: RowState }) {
  const rules = [...new Set((state.failing ?? []).map((r) => r.rule))];
  return (
    <span className="fw-studio__name">
      <code className="fw-studio__code" id={id}>
        {name}
      </code>
      {state.value !== state.original ? <Badge tone="info">Edited</Badge> : null}
      {rules.length ? <Badge tone="danger">Fails {rules.join(', ')}</Badge> : null}
    </span>
  );
}

function rowClass(state: RowState) {
  return cx(
    state.failing?.length ? 'fw-studio__row--failing' : state.value !== state.original && 'fw-studio__row--changed',
  );
}

/** A heading row inside a table, so every group shares the same columns. */
function GroupRow({ label, columns }: { label: string; columns: number }) {
  return (
    <tr className="fw-studio__group">
      <th scope="colgroup" colSpan={columns}>
        {label}
      </th>
    </tr>
  );
}

// ---- Palette ---------------------------------------------------------------

function ColorRow({ path, name, state, headers, onChange }: { path: string; name: string; state: RowState; headers: { picker: string; hex: string }; onChange: (v: string) => void }) {
  const nameId = useId();
  const errorId = useId();
  const [text, setText] = useState(state.value);
  useEffect(() => setText(state.value), [state.value]);
  const valid = isHexColor(text);

  return (
    <tr className={rowClass(state)} data-token={path}>
      <th scope="row">
        <RowName id={nameId} name={name} state={state} />
      </th>
      <td>
        <input
          type="color"
          className="fw-studio__color"
          value={toColorInputValue(state.value)}
          aria-labelledby={`${nameId} ${headers.picker}`}
          onChange={(event) => onChange(withAlphaOf(event.target.value, state.value))}
        />
      </td>
      <td>
        <input
          className="fw-input fw-studio__input"
          value={text}
          spellCheck={false}
          autoComplete="off"
          aria-labelledby={`${nameId} ${headers.hex}`}
          aria-invalid={valid ? undefined : true}
          aria-describedby={valid ? undefined : errorId}
          onChange={(event) => {
            setText(event.target.value);
            if (isHexColor(event.target.value)) onChange(event.target.value.trim());
          }}
        />
        {valid ? null : (
          <p className="fw-field__error" id={errorId}>
            Enter a hex color, like #1B5E33. The last valid color is still in use.
          </p>
        )}
      </td>
    </tr>
  );
}

// ---- Semantic colors -------------------------------------------------------

function ReferenceRow({
  path,
  name,
  state,
  flat,
  options,
  header,
  onChange,
}: {
  path: string;
  name: string;
  state: RowState;
  flat: Map<string, string>;
  options: string[];
  header: string;
  onChange: (v: string) => void;
}) {
  const nameId = useId();
  const resolved = tryResolve(path, flat);
  return (
    <tr className={rowClass(state)} data-token={path}>
      <th scope="row">
        <RowName id={nameId} name={name} state={state} />
      </th>
      <td>
        <select
          className="fw-input fw-studio__input"
          value={state.value}
          aria-labelledby={`${nameId} ${header}`}
          onChange={(event) => onChange(event.target.value)}
        >
          {options.map((ref) => (
            <option key={ref} value={ref}>
              {ref.slice('{color.palette.'.length, -1)}
            </option>
          ))}
        </select>
      </td>
      <td>
        <span className="fw-studio__inline">
          <span className="fw-studio__swatch" style={{ background: resolved }} aria-hidden="true" />
          <code className="fw-studio__code">{resolved ?? 'unresolved'}</code>
        </span>
      </td>
    </tr>
  );
}

// ---- Number scales ---------------------------------------------------------

function LengthRow({
  path,
  prefix,
  state,
  header,
  onChange,
}: {
  path: string;
  prefix: string;
  state: RowState;
  header: string;
  onChange: (v: string) => void;
}) {
  const nameId = useId();
  const unitId = useId();
  const length = parseLength(state.value);
  const unit = length?.unit ?? 'px';
  const [text, setText] = useState(String(length?.value ?? ''));
  useEffect(() => setText(String(parseLength(state.value)?.value ?? '')), [state.value]);

  let sample: ReactNode = null;
  if (prefix === 'space.') sample = <span className="fw-studio__bar" style={{ inlineSize: state.value }} />;
  if (prefix === 'font.size.') sample = <span className="fw-studio__type-sample" style={{ fontSize: state.value }}>Spring launch</span>;
  if (prefix === 'radius.') sample = <span className="fw-studio__radius-sample" style={{ borderRadius: state.value }} />;

  return (
    <tr className={rowClass(state)} data-token={path}>
      <th scope="row">
        <RowName id={nameId} name={path.slice(prefix.length)} state={state} />
      </th>
      <td>
        <span className="fw-studio__inline">
          <input
            type="number"
            className="fw-input fw-studio__input fw-studio__input--number"
            value={text}
            min={0}
            step={unit === 'px' ? 1 : 0.125}
            inputMode="decimal"
            aria-labelledby={`${nameId} ${header} ${unitId}`}
            onChange={(event) => {
              setText(event.target.value);
              const n = Number(event.target.value);
              if (event.target.value !== '' && Number.isFinite(n) && n >= 0) onChange(formatLength(n, unit));
            }}
          />
          <span className="fw-studio__muted" id={unitId}>
            {unit}
          </span>
        </span>
      </td>
      <td aria-hidden="true">{sample}</td>
    </tr>
  );
}

// ---- Editor ----------------------------------------------------------------

export interface TokenEditorProps {
  groups: TokenGroups;
  original: Map<string, string>;
  flat: Map<string, string>;
  failing: Map<string, ContrastResult[]>;
  onChange: (path: string, value: string) => void;
}

export function TokenEditor({ groups, original, flat, failing, onChange }: TokenEditorProps) {
  const ids = {
    picker: useId(),
    hex: useId(),
    points: useId(),
  };
  const scaleHeaderBase = useId();
  const stateOf = (path: string): RowState => ({
    value: flat.get(path) ?? '',
    original: original.get(path) ?? '',
    failing: failing.get(path),
  });
  const paletteOptions = groups.palette.map((p) => `{${p}}`);

  // "color.palette.fern.700" -> family "fern", name "700". A lone color ("color.palette.scrim") goes under "other".
  const paletteFamilies = groupBy(groups.palette, (p) => (p.split('.').length > 3 ? p.split('.')[2]! : 'other'));
  // "color.action.primary.bg" -> group "action.primary", name "bg".
  const semanticGroups = groupBy(groups.semantic, (p) => p.split('.').slice(1, -1).join('.'));
  const lastSegment = (p: string) => p.split('.').pop() ?? p;

  return (
    <div className="fw-studio__stack">
      <Card
        as="section"
        headingLevel={2}
        title="Palette"
        description="The raw paint box. Changing a color here changes every semantic color that points at it."
      >
        <table className="fw-studio__table">
          <colgroup>
            <col className="fw-studio__col-name" />
            <col className="fw-studio__col-picker" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col" id={ids.picker}>
                Color
              </th>
              <th scope="col" id={ids.hex}>
                Hex
              </th>
            </tr>
          </thead>
          {paletteFamilies.map(([family, paths]) => (
            <tbody key={family}>
              <GroupRow label={family} columns={3} />
              {paths.map((path) => (
                <ColorRow
                  key={path}
                  path={path}
                  name={family === 'other' ? lastSegment(path) : `${family}.${lastSegment(path)}`}
                  state={stateOf(path)}
                  headers={{ picker: ids.picker, hex: ids.hex }}
                  onChange={(v) => onChange(path, v)}
                />
              ))}
            </tbody>
          ))}
        </table>
      </Card>

      <Card
        as="section"
        headingLevel={2}
        title="Semantic colors"
        description="What components use. Pick which palette color each job points at."
      >
        <table className="fw-studio__table">
          <colgroup>
            <col className="fw-studio__col-name" />
            <col className="fw-studio__col-control" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col" id={ids.points}>
                Points at
              </th>
              <th scope="col">Resolves to</th>
            </tr>
          </thead>
          {semanticGroups.map(([group, paths]) => (
            <tbody key={group}>
              <GroupRow label={`color.${group}`} columns={3} />
              {paths.map((path) => (
                <ReferenceRow
                  key={path}
                  path={path}
                  name={lastSegment(path)}
                  state={stateOf(path)}
                  flat={flat}
                  options={paletteOptions}
                  header={ids.points}
                  onChange={(v) => onChange(path, v)}
                />
              ))}
            </tbody>
          ))}
        </table>
      </Card>

      {groups.scales.map((scale, index) => {
        const valueHeader = `${scaleHeaderBase}-${index}`;
        return (
          <Card key={scale.prefix} as="section" headingLevel={2} title={scale.title}>
            <table className="fw-studio__table">
              <colgroup>
                <col className="fw-studio__col-name" />
                <col className="fw-studio__col-control" />
                <col />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Token</th>
                  <th scope="col" id={valueHeader}>
                    Value
                  </th>
                  <th scope="col">Preview</th>
                </tr>
              </thead>
              <tbody>
                {scale.paths.map((path) => (
                  <LengthRow
                    key={path}
                    path={path}
                    prefix={scale.prefix}
                    state={stateOf(path)}
                    header={valueHeader}
                    onChange={(v) => onChange(path, v)}
                  />
                ))}
              </tbody>
            </table>
          </Card>
        );
      })}
    </div>
  );
}
