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

function RowName({ id, path, prefix, state }: { id: string; path: string; prefix: string; state: RowState }) {
  const rules = [...new Set((state.failing ?? []).map((r) => r.rule))];
  return (
    <div className="fw-studio__name">
      <code className="fw-studio__code" id={id}>
        {path.slice(prefix.length)}
      </code>
      {state.value !== state.original ? <Badge tone="info">Edited</Badge> : null}
      {rules.length ? <Badge tone="danger">Fails {rules.join(', ')}</Badge> : null}
    </div>
  );
}

function rowClass(state: RowState) {
  return cx(
    state.failing?.length ? 'fw-studio__row--failing' : state.value !== state.original && 'fw-studio__row--changed',
  );
}

// ---- Palette ---------------------------------------------------------------

function ColorRow({ path, state, headers, onChange }: { path: string; state: RowState; headers: { picker: string; hex: string }; onChange: (v: string) => void }) {
  const nameId = useId();
  const errorId = useId();
  const [text, setText] = useState(state.value);
  useEffect(() => setText(state.value), [state.value]);
  const valid = isHexColor(text);

  return (
    <tr className={rowClass(state)}>
      <th scope="row">
        <RowName id={nameId} path={path} prefix="color.palette." state={state} />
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
          className="fw-input fw-studio__input-narrow"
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
  state,
  flat,
  options,
  headers,
  onChange,
}: {
  path: string;
  state: RowState;
  flat: Map<string, string>;
  options: string[];
  headers: { points: string };
  onChange: (v: string) => void;
}) {
  const nameId = useId();
  const resolved = tryResolve(path, flat);
  return (
    <tr className={rowClass(state)}>
      <th scope="row">
        <RowName id={nameId} path={path} prefix="color." state={state} />
      </th>
      <td>
        <select
          className="fw-input fw-studio__input-narrow"
          value={state.value}
          aria-labelledby={`${nameId} ${headers.points}`}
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
  headers,
  onChange,
}: {
  path: string;
  prefix: string;
  state: RowState;
  headers: { value: string };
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
    <tr className={rowClass(state)}>
      <th scope="row">
        <RowName id={nameId} path={path} prefix={prefix} state={state} />
      </th>
      <td>
        <span className="fw-studio__inline">
          <input
            type="number"
            className="fw-input fw-studio__input-number"
            value={text}
            min={0}
            step={unit === 'px' ? 1 : 0.125}
            inputMode="decimal"
            aria-labelledby={`${nameId} ${headers.value} ${unitId}`}
            onChange={(event) => {
              setText(event.target.value);
              const n = Number(event.target.value);
              if (event.target.value !== '' && Number.isFinite(n) && n >= 0) onChange(formatLength(n, unit));
            }}
          />
          <span className="fw-studio__unit" id={unitId}>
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

function HeaderCell({ id, children }: { id: string; children: ReactNode }) {
  return (
    <th scope="col" id={id}>
      {children}
    </th>
  );
}

export function TokenEditor({ groups, original, flat, failing, onChange }: TokenEditorProps) {
  const ids = {
    paletteName: useId(),
    picker: useId(),
    hex: useId(),
    semanticName: useId(),
    points: useId(),
    resolved: useId(),
  };
  const scaleHeaderBase = useId();
  const stateOf = (path: string): RowState => ({
    value: flat.get(path) ?? '',
    original: original.get(path) ?? '',
    failing: failing.get(path),
  });
  const paletteOptions = groups.palette.map((p) => `{${p}}`);

  // Group semantic tokens by their job: "color.action.primary.bg" -> "action.primary".
  const semanticGroups = new Map<string, string[]>();
  for (const path of groups.semantic) {
    const key = path.split('.').slice(1, -1).join('.');
    semanticGroups.set(key, [...(semanticGroups.get(key) ?? []), path]);
  }

  return (
    <div className="fw-studio__stack">
      <Card
        as="section"
        headingLevel={2}
        title="Palette"
        description="The raw paint box. Changing one here changes every semantic color that points at it."
      >
        <div className="fw-studio__table-wrap">
          <table className="fw-studio__table">
            <thead>
              <tr>
                <HeaderCell id={ids.paletteName}>Token</HeaderCell>
                <HeaderCell id={ids.picker}>Color</HeaderCell>
                <HeaderCell id={ids.hex}>Hex</HeaderCell>
              </tr>
            </thead>
            <tbody>
              {groups.palette.map((path) => (
                <ColorRow
                  key={path}
                  path={path}
                  state={stateOf(path)}
                  headers={{ picker: ids.picker, hex: ids.hex }}
                  onChange={(v) => onChange(path, v)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        as="section"
        headingLevel={2}
        title="Semantic colors"
        description="What components use. Pick which palette color each job points at."
      >
        {[...semanticGroups].map(([group, paths]) => (
          <div key={group} className="fw-studio__table-wrap">
            <h3 className="fw-studio__subhead">color.{group}</h3>
            <table className="fw-studio__table">
              <thead>
                <tr>
                  <HeaderCell id={`${ids.semanticName}-${group}`}>Token</HeaderCell>
                  <HeaderCell id={`${ids.points}-${group}`}>Points at</HeaderCell>
                  <HeaderCell id={`${ids.resolved}-${group}`}>Resolves to</HeaderCell>
                </tr>
              </thead>
              <tbody>
                {paths.map((path) => (
                  <ReferenceRow
                    key={path}
                    path={path}
                    state={stateOf(path)}
                    flat={flat}
                    options={paletteOptions}
                    headers={{ points: `${ids.points}-${group}` }}
                    onChange={(v) => onChange(path, v)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </Card>

      {groups.scales.map((scale, index) => {
        const valueHeader = `${scaleHeaderBase}-${index}`;
        return (
          <Card key={scale.prefix} as="section" headingLevel={2} title={scale.title}>
            <div className="fw-studio__table-wrap">
              <table className="fw-studio__table">
                <thead>
                  <tr>
                    <th scope="col">Token</th>
                    <HeaderCell id={valueHeader}>Value</HeaderCell>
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
                      headers={{ value: valueHeader }}
                      onChange={(v) => onChange(path, v)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
