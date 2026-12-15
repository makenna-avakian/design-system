// A tiny Markdown parser for the guidelines preview. It understands the subset
// GUIDELINES.md uses (headings, paragraphs, lists, tables, quotes, code, rules,
// bold, italic, inline code, links) and returns plain data. The renderer turns that
// into React elements, so text is always escaped: no raw HTML is ever injected.

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'code'; text: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'em'; children: Inline[] }
  | { type: 'link'; href: string; children: Inline[] };

export type Block =
  | { type: 'heading'; level: number; line: number; children: Inline[] }
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
  | { type: 'table'; header: Inline[][]; rows: Inline[][][] }
  | { type: 'quote'; children: Inline[] }
  | { type: 'code'; text: string }
  | { type: 'rule' };

const INLINE_PATTERNS: Array<{ re: RegExp; make: (m: RegExpExecArray) => Inline }> = [
  { re: /`([^`]+)`/, make: (m) => ({ type: 'code', text: m[1]! }) },
  { re: /\*\*(.+?)\*\*/, make: (m) => ({ type: 'strong', children: parseInline(m[1]!) }) },
  { re: /\[([^\]]+)\]\(([^)\s]+)\)/, make: (m) => ({ type: 'link', href: m[2]!, children: parseInline(m[1]!) }) },
  { re: /(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])/, make: (m) => ({ type: 'em', children: parseInline(m[1]!) }) },
  { re: /(?<!\w)_(?!\s)(.+?)(?<!\s)_(?!\w)/, make: (m) => ({ type: 'em', children: parseInline(m[1]!) }) },
];

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    let best: { index: number; length: number; node: Inline } | null = null;
    for (const { re, make } of INLINE_PATTERNS) {
      const m = re.exec(rest);
      if (m && (best === null || m.index < best.index)) best = { index: m.index, length: m[0].length, node: make(m) };
    }
    if (!best) {
      out.push({ type: 'text', text: rest });
      break;
    }
    if (best.index > 0) out.push({ type: 'text', text: rest.slice(0, best.index) });
    out.push(best.node);
    rest = rest.slice(best.index + best.length);
  }
  return out;
}

/** Only allow links that cannot run script. */
export function isSafeHref(href: string): boolean {
  return /^(https?:\/\/|mailto:|#|\/|\.{1,2}\/)/i.test(href) || /^[\w./-]+$/.test(href);
}

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => parseInline(cell.trim().replace(/\\\|/g, '|')));

export function parseMarkdown(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  const isBlockStart = (line: string) =>
    /^(#{1,6})\s/.test(line) || /^\s*([-*]|\d+\.)\s/.test(line) || /^>\s?/.test(line) || /^(```|~~~)/.test(line) || /^\s*(-{3,}|\*{3,})\s*$/.test(line) || line.trim().startsWith('|');

  while (i < lines.length) {
    const line = lines[i]!;

    if (!line.trim()) {
      i++;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1]!.length, line: i + 1, children: parseInline(heading[2]!) });
      i++;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push({ type: 'rule' });
      i++;
      continue;
    }

    if (/^(```|~~~)/.test(line)) {
      const fence = line.slice(0, 3);
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.startsWith(fence)) code.push(lines[i++]!);
      i++; // closing fence
      blocks.push({ type: 'code', text: code.join('\n') });
      continue;
    }

    if (line.trim().startsWith('|') && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) {
      const header = splitRow(line);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.trim().startsWith('|')) rows.push(splitRow(lines[i++]!));
      blocks.push({ type: 'table', header, rows });
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i]!)) quote.push(lines[i++]!.replace(/^>\s?/, ''));
      blocks.push({ type: 'quote', children: parseInline(quote.join(' ')) });
      continue;
    }

    const listItem = /^\s*([-*]|\d+\.)\s+(.*)$/.exec(line);
    if (listItem) {
      const ordered = /\d/.test(listItem[1]!);
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i]!;
        const item = /^\s*([-*]|\d+\.)\s+(.*)$/.exec(current);
        if (item) items.push(item[2]!);
        else if (/^\s{2,}\S/.test(current) && items.length) items[items.length - 1] += ` ${current.trim()}`;
        else break;
        i++;
      }
      blocks.push({ type: 'list', ordered, items: items.map(parseInline) });
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length && lines[i]!.trim() && (paragraph.length === 0 || !isBlockStart(lines[i]!))) {
      paragraph.push(lines[i++]!.trim());
    }
    blocks.push({ type: 'paragraph', children: parseInline(paragraph.join(' ')) });
  }

  return blocks;
}
