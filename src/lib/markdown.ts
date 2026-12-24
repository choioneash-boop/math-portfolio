import MarkdownIt from 'markdown-it';
import type StateBlock from 'markdown-it/lib/rules_block/state_block.mjs';
import type StateInline from 'markdown-it/lib/rules_inline/state_inline.mjs';
import katex from 'katex';

const KATEX_MACROS: Record<string, string> = {
  '\\R': '\\mathbb{R}',
  '\\Q': '\\mathbb{Q}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\C': '\\mathbb{C}',
  '\\F': '\\mathbb{F}',
  '\\E': '\\mathbb{E}',
  '\\P': '\\mathbb{P}',
  '\\O': '\\mathcal{O}',
  '\\eps': '\\varepsilon',
  '\\fl': '\\operatorname{fl}',
  '\\cond': '\\operatorname{cond}',
  '\\sign': '\\operatorname{sign}',
  '\\argmax': '\\operatorname*{arg\\,max}',
  '\\argmin': '\\operatorname*{arg\\,min}',
  '\\abs': '\\left|#1\\right|',
  '\\norm': '\\left\\|#1\\right\\|',
  '\\inner': '\\left\\langle #1, #2 \\right\\rangle',
};

function renderLatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      macros: { ...KATEX_MACROS },
    });
  } catch {
    return `<code class="math-error">${escapeHtml(tex)}</code>`;
  }
}

function isValidInlineDelim(state: StateInline, pos: number) {
  const max = state.posMax;
  const prevChar = pos > 0 ? state.src.charCodeAt(pos - 1) : -1;
  const nextChar = pos + 1 <= max ? state.src.charCodeAt(pos + 1) : -1;

  let canOpen = true;
  let canClose = true;

  if (
    prevChar === 0x20 /* space */ ||
    prevChar === 0x09 /* tab */ ||
    (nextChar >= 0x30 && nextChar <= 0x39) /* digit after closing $ */
  ) {
    canClose = false;
  }
  if (nextChar === 0x20 || nextChar === 0x09) {
    canOpen = false;
  }

  return { canOpen, canClose };
}

function mathInline(state: StateInline, silent: boolean): boolean {
  const src = state.src;
  const pos = state.pos;

  // Support \( ... \)
  if (src.charCodeAt(pos) === 0x5c /* \ */ && src.charCodeAt(pos + 1) === 0x28 /* ( */) {
    const end = src.indexOf('\\)', pos + 2);
    if (end === -1) return false;
    if (!silent) {
      const token = state.push('math_inline', 'math', 0);
      token.markup = '\\(';
      token.content = src.slice(pos + 2, end);
    }
    state.pos = end + 2;
    return true;
  }

  if (src.charCodeAt(pos) !== 0x24 /* $ */) return false;
  if (src.charCodeAt(pos + 1) === 0x24) return false;

  const first = isValidInlineDelim(state, pos);
  if (!first.canOpen) {
    if (!silent) state.pending += '$';
    state.pos += 1;
    return true;
  }

  let match = pos + 1;
  while ((match = src.indexOf('$', match)) !== -1) {
    let backslashes = match - 1;
    while (backslashes >= 0 && src.charCodeAt(backslashes) === 0x5c) {
      backslashes -= 1;
    }
    if ((match - backslashes) % 2 === 1) break;
    match += 1;
  }

  if (match === -1) {
    if (!silent) state.pending += '$';
    state.pos += 1;
    return true;
  }

  if (match - pos - 1 === 0) {
    if (!silent) state.pending += '$$';
    state.pos = match + 1;
    return true;
  }

  const close = isValidInlineDelim(state, match);
  if (!close.canClose) {
    if (!silent) state.pending += '$';
    state.pos += 1;
    return true;
  }

  if (!silent) {
    const token = state.push('math_inline', 'math', 0);
    token.markup = '$';
    token.content = src.slice(pos + 1, match);
  }

  state.pos = match + 1;
  return true;
}

function mathBlock(
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean,
): boolean {
  let pos = state.bMarks[startLine] + state.tShift[startLine];
  let max = state.eMarks[startLine];

  const openSlice = state.src.slice(pos, pos + 2);
  let closeDelim = '';
  if (openSlice === '$$') {
    closeDelim = '$$';
  } else if (openSlice === '\\[') {
    closeDelim = '\\]';
  } else {
    return false;
  }

  pos += 2;
  let firstLine = state.src.slice(pos, max);
  let found = false;
  let nextLine = startLine;
  let lastLine = '';

  if (firstLine.trim().endsWith(closeDelim)) {
    firstLine = firstLine.trim().slice(0, -closeDelim.length);
    found = true;
  }

  while (!found) {
    nextLine += 1;
    if (nextLine >= endLine) break;

    pos = state.bMarks[nextLine] + state.tShift[nextLine];
    max = state.eMarks[nextLine];

    if (pos < max && state.tShift[nextLine] < state.blkIndent) break;

    const lineText = state.src.slice(pos, max).trim();
    if (lineText.endsWith(closeDelim)) {
      const lastPos = state.src.slice(0, max).lastIndexOf(closeDelim);
      lastLine = state.src.slice(pos, lastPos);
      found = true;
    }
  }

  if (!found) return false;
  if (silent) return true;

  state.line = nextLine + 1;

  const token = state.push('math_block', 'math', 0);
  token.block = true;
  token.markup = openSlice;
  token.map = [startLine, state.line];
  token.content =
    (firstLine && firstLine.trim() ? firstLine + '\n' : '') +
    state.getLines(startLine + 1, nextLine, state.tShift[startLine], true) +
    (lastLine && lastLine.trim() ? lastLine : '');

  return true;
}

const CALLOUT_LABELS: Record<string, string> = {
  theorem: 'Theorem',
  lemma: 'Lemma',
  proposition: 'Proposition',
  corollary: 'Corollary',
  definition: 'Definition',
  remark: 'Remark',
  example: 'Example',
  intuition: 'Intuition',
  problem: 'Problem',
  solution: 'Solution',
  algorithm: 'Algorithm',
  proof: 'Proof',
};

function calloutBlock(
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean,
): boolean {
  const startPos = state.bMarks[startLine] + state.tShift[startLine];
  const startMax = state.eMarks[startLine];
  const line = state.src.slice(startPos, startMax).trim();

  const match = line.match(/^:::([a-zA-Z]+)(?:\s+(.*))?$/);
  if (!match) return false;

  const kind = match[1].toLowerCase();
  if (!(kind in CALLOUT_LABELS)) return false;

  const title = match[2]?.trim() ?? '';

  let nextLine = startLine + 1;
  let found = false;
  while (nextLine < endLine) {
    const pos = state.bMarks[nextLine] + state.tShift[nextLine];
    const max = state.eMarks[nextLine];
    if (state.src.slice(pos, max).trim() === ':::') {
      found = true;
      break;
    }
    nextLine += 1;
  }

  if (!found) return false;
  if (silent) return true;

  const oldParent = state.parentType;
  const oldLineMax = state.lineMax;
  state.parentType = 'container' as typeof state.parentType;
  state.lineMax = nextLine;

  const openToken = state.push('math_callout_open', 'div', 1);
  openToken.block = true;
  openToken.meta = { kind, title };
  openToken.map = [startLine, nextLine];

  state.md.block.tokenize(state, startLine + 1, nextLine);

  const closeToken = state.push('math_callout_close', 'div', -1);
  closeToken.block = true;
  closeToken.meta = { kind };

  state.parentType = oldParent;
  state.lineMax = oldLineMax;
  state.line = nextLine + 1;
  return true;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function slugifyHeading(text: string): string {
  return text
    .replace(/\$[^$]*\$/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9\uac00-\ud7a3]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';
}

export interface HeadingItem {
  id: string;
  level: number;
  text: string;
}

interface HighlightProfile {
  comment: RegExp;
  keywords: Set<string>;
}

const PYTHON_KEYWORDS = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
  'del', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass',
  'raise', 'return', 'True', 'try', 'while', 'with', 'yield',
]);

const C_LIKE_KEYWORDS = new Set([
  'auto', 'bool', 'break', 'case', 'catch', 'char', 'class', 'const', 'continue',
  'default', 'do', 'double', 'else', 'enum', 'export', 'extends', 'false', 'float',
  'for', 'function', 'if', 'import', 'in', 'inline', 'int', 'interface', 'let',
  'long', 'namespace', 'new', 'null', 'nullptr', 'private', 'public', 'return',
  'short', 'signed', 'sizeof', 'static', 'struct', 'switch', 'template', 'this',
  'throw', 'true', 'try', 'type', 'typedef', 'typename', 'unsigned', 'using',
  'var', 'virtual', 'void', 'while',
]);

const PSEUDO_KEYWORDS = new Set([
  'algorithm', 'and', 'do', 'elif', 'else', 'end', 'false', 'for', 'function',
  'if', 'in', 'input', 'not', 'or', 'output', 'procedure', 'repeat', 'return',
  'then', 'to', 'true', 'until', 'while',
]);

function getHighlightProfile(lang: string): HighlightProfile | null {
  const normalized = lang.toLowerCase();
  if (normalized === 'python' || normalized === 'py') {
    return { comment: /^#[^\n]*/, keywords: PYTHON_KEYWORDS };
  }
  if (
    normalized === 'cpp' ||
    normalized === 'c++' ||
    normalized === 'c' ||
    normalized === 'ts' ||
    normalized === 'typescript' ||
    normalized === 'js' ||
    normalized === 'javascript'
  ) {
    return { comment: /^\/\/[^\n]*|^\/\*[\s\S]*?\*\//, keywords: C_LIKE_KEYWORDS };
  }
  if (normalized === 'pseudo' || normalized === 'pseudocode') {
    return { comment: /^\/\/[^\n]*|^#[^\n]*/, keywords: PSEUDO_KEYWORDS };
  }
  return null;
}

function highlightCode(code: string, lang: string): string {
  const profile = getHighlightProfile(lang);
  if (!profile) return escapeHtml(code);

  const tokenRegex = new RegExp(
    `(${profile.comment.source.replace(/\^/g, '')})|` +
      `("""[\\s\\S]*?"""|'''[\\s\\S]*?'''|"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*')|` +
      `(\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b)|` +
      `(\\b[A-Za-z_][A-Za-z0-9_]*\\b)`,
    'g',
  );

  let result = '';
  let lastIndex = 0;

  for (const match of code.matchAll(tokenRegex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      result += escapeHtml(code.slice(lastIndex, idx));
    }

    const [full, comment, str, num, ident] = match;
    if (comment) {
      result += `<span class="tok-comment">${escapeHtml(comment)}</span>`;
    } else if (str) {
      result += `<span class="tok-string">${escapeHtml(str)}</span>`;
    } else if (num) {
      result += `<span class="tok-number">${escapeHtml(num)}</span>`;
    } else if (ident) {
      const lookup = lang.toLowerCase().startsWith('pseudo')
        ? ident.toLowerCase()
        : ident;
      if (profile.keywords.has(lookup)) {
        result += `<span class="tok-keyword">${escapeHtml(ident)}</span>`;
      } else {
        result += escapeHtml(ident);
      }
    } else {
      result += escapeHtml(full);
    }

    lastIndex = idx + full.length;
  }

  if (lastIndex < code.length) {
    result += escapeHtml(code.slice(lastIndex));
  }

  return result;
}

function createMarkdownRenderer(): MarkdownIt {
  const md = new MarkdownIt({
    html: false,
    linkify: true,
    typographer: true,
  });

  md.inline.ruler.after('escape', 'math_inline', mathInline);
  md.block.ruler.after('blockquote', 'math_block', mathBlock, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  });
  md.block.ruler.before('fence', 'math_callout', calloutBlock, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  });

  md.renderer.rules.math_inline = (tokens, idx) =>
    renderLatex(tokens[idx].content, false);

  md.renderer.rules.math_block = (tokens, idx) =>
    `<div class="math-display">${renderLatex(tokens[idx].content, true)}</div>`;

  md.renderer.rules.math_callout_open = (tokens, idx) => {
    const { kind, title } = tokens[idx].meta as { kind: string; title: string };
    const label = CALLOUT_LABELS[kind] ?? kind;
    const titleHtml = title
      ? ` <span class="callout-subtitle">(${md.renderInline(title)})</span>`
      : '';
    return `<section class="math-callout math-callout--${escapeHtml(kind)}"><div class="math-callout-header"><span class="callout-label">${escapeHtml(label)}</span>${titleHtml}</div><div class="math-callout-body">`;
  };

  md.renderer.rules.math_callout_close = (tokens, idx) => {
    const { kind } = tokens[idx].meta as { kind: string };
    const qed =
      kind === 'proof'
        ? '<div class="qed-mark" aria-label="End of proof">&#9633;</div>'
        : '';
    return `</div>${qed}</section>`;
  };

  md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const inlineToken = tokens[idx + 1];
    const rawText = inlineToken?.content ?? '';
    const seen = (env.headingCounts ??= new Map<string, number>()) as Map<
      string,
      number
    >;
    const baseId = slugifyHeading(rawText);
    const count = seen.get(baseId) ?? 0;
    seen.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
    token.attrSet('id', id);
    return self.renderToken(tokens, idx, options);
  };

  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const lang = token.info.trim().split(/\s+/)[0] ?? '';
    const code = token.content.replace(/\n$/, '');
    const highlighted = highlightCode(code, lang);
    const langClass = lang ? ` class="language-${escapeHtml(lang)}"` : '';
    const header = lang
      ? `<div class="code-block-header"><span class="code-lang">${escapeHtml(lang)}</span></div>`
      : '';
    return `<div class="code-block">${header}<pre><code${langClass}>${highlighted}</code></pre></div>`;
  };

  return md;
}

const renderer = createMarkdownRenderer();

export function renderMarkdown(source: string): string {
  return renderer.render(source, {});
}

export function renderInlineMarkdown(source: string): string {
  return renderer.renderInline(source, {});
}

export function extractHeadings(source: string): HeadingItem[] {
  const tokens = renderer.parse(source, {});
  const headings: HeadingItem[] = [];
  const seen = new Map<string, number>();

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type === 'heading_open' && (token.tag === 'h2' || token.tag === 'h3')) {
      const level = token.tag === 'h2' ? 2 : 3;
      const inlineToken = tokens[i + 1];
      const text = inlineToken?.content.trim() ?? '';
      if (!text) continue;
      const baseId = slugifyHeading(text);
      const count = seen.get(baseId) ?? 0;
      seen.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
      headings.push({ id, level, text });
    }
  }

  return headings;
}
