import type { ReactNode } from 'react';
import { Badge } from '../components/Badge/Badge';
import { isSafeHref, parseMarkdown, type Inline } from './markdown';

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((node, i) => {
    switch (node.type) {
      case 'text':
        return node.text;
      case 'code':
        return <code key={i}>{node.text}</code>;
      case 'strong':
        return <strong key={i}>{renderInline(node.children)}</strong>;
      case 'em':
        return <em key={i}>{renderInline(node.children)}</em>;
      case 'link':
        return isSafeHref(node.href) ? (
          <a key={i} href={node.href} target="_blank" rel="noopener noreferrer">
            {renderInline(node.children)}
          </a>
        ) : (
          <span key={i}>{renderInline(node.children)}</span>
        );
      default:
        return null;
    }
  });
}

export interface MarkdownViewProps {
  markdown: string;
  /** Line number -> problem label, shown next to that heading. */
  headingIssues?: Map<number, string>;
  label: string;
}

/**
 * Renders Markdown as React elements. All text goes through React, so it is escaped;
 * links are limited to http(s), mailto, anchors and relative paths.
 */
export function MarkdownView({ markdown, headingIssues, label }: MarkdownViewProps) {
  const blocks = parseMarkdown(markdown);
  return (
    <div className="fw-studio__markdown" role="region" aria-label={label} tabIndex={0}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'heading': {
            const Tag = `h${Math.min(block.level + 1, 6)}` as 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
            const issue = headingIssues?.get(block.line);
            return (
              <Tag key={i}>
                {renderInline(block.children)}
                {issue ? <Badge tone="warning">{issue}</Badge> : null}
              </Tag>
            );
          }
          case 'paragraph':
            return <p key={i}>{renderInline(block.children)}</p>;
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </List>
            );
          }
          case 'table':
            return (
              <div key={i} className="fw-studio__table-wrap">
                <table className="fw-studio__table">
                  <thead>
                    <tr>
                      {block.header.map((cell, j) => (
                        <th key={j} scope="col">
                          {renderInline(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, j) => (
                      <tr key={j}>
                        {row.map((cell, k) => (
                          <td key={k}>{renderInline(cell)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'quote':
            return <blockquote key={i}>{renderInline(block.children)}</blockquote>;
          case 'code':
            return (
              <pre key={i}>
                <code>{block.text}</code>
              </pre>
            );
          case 'rule':
            return <hr key={i} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
