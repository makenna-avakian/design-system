import { tokens, vars } from '../tokens';
import './docs.css';

type Nested = { [key: string]: string | Nested };

function flatten(node: Nested, prefix: string): Array<[string, string]> {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string' ? [[`${prefix}.${key}`, value] as [string, string]] : flatten(value, `${prefix}.${key}`),
  );
}

function cssVar(path: string) {
  return `--fw-${path.split('.').map((p) => p.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()).join('-')}`;
}

/** Semantic color tokens (the ones components use), grouped by job. */
export function SemanticColorSwatches() {
  const { palette: _palette, ...semantic } = tokens.color;
  const groups = Object.entries(semantic as unknown as Nested);
  return (
    <div className="sb-unstyled">
      {groups.map(([group, node]) => (
        <section key={group}>
          <h3 className="fw-docs-swatch-heading">color.{group}</h3>
          <div className="fw-swatches">
            {flatten(node as Nested, `color.${group}`).map(([path, value]) => (
              <div className="fw-swatch" key={path}>
                <span className="fw-swatch__chip" style={{ background: `var(${cssVar(path)})` }} />
                <span className="fw-swatch__meta">
                  <span className="fw-swatch__name">{path}</span>
                  <code className="fw-docs-code">{value}</code>
                </span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Raw palette. Shown for reference only: components must not use it (TOK-04). */
export function PaletteSwatches() {
  // design-rules-ignore-next-line TOK-04 -- this docs page exists to display the palette
  const palette = tokens.color.palette as unknown as Nested;
  return (
    <div className="fw-swatches sb-unstyled">
      {flatten(palette, 'color.palette').map(([path, value]) => (
        <div className="fw-swatch" key={path}>
          <span className="fw-swatch__chip" style={{ background: `var(${cssVar(path)})` }} />
          <span className="fw-swatch__meta">
            <span className="fw-swatch__name">{path}</span>
            <code className="fw-docs-code">{value}</code>
          </span>
        </div>
      ))}
    </div>
  );
}

/** The spacing scale as bars. */
export function SpacingScale() {
  return (
    <div className="fw-scale sb-unstyled">
      {Object.entries(vars.space).map(([key, ref]) => (
        <div className="fw-scale__row" key={key}>
          <code className="fw-docs-code">
            space.{key} ({tokens.space[key as keyof typeof tokens.space]})
          </code>
          <span className="fw-scale__bar" style={{ width: ref }} />
        </div>
      ))}
    </div>
  );
}

/** The type scale, rendered at each size. */
export function TypeScale() {
  return (
    <div className="fw-scale sb-unstyled">
      {Object.entries(vars.font.size).map(([key, ref]) => (
        <div className="fw-scale__row" key={key}>
          <code className="fw-docs-code">
            font.size.{key} ({tokens.font.size[key as keyof typeof tokens.font.size]})
          </code>
          <span style={{ fontSize: ref, color: vars.color.text.default, lineHeight: vars.font.lineHeight.tight }}>
            Plan the spring launch
          </span>
        </div>
      ))}
    </div>
  );
}
