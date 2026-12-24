export type NoteKind = 'proof' | 'note' | 'problem';

export interface NoteMeta {
  slug: string;
  title: string;
  subject: string;
  subjectSlug: string;
  kind: NoteKind;
  date?: string;
  source?: string;
  tags: string[];
  summary: string;
}

export interface NoteEntry extends NoteMeta {
  body: string;
  plainText: string;
}

const rawModules = import.meta.glob('../content/notes/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const SUBJECT_DISPLAY_NAMES: Record<string, string> = {
  'real-analysis': 'Real Analysis',
  'numerical-analysis': 'Numerical Analysis',
  'numerical-algorithms': 'Numerical Algorithms',
  'linear-algebra': 'Linear Algebra',
  probability: 'Probability',
  statistics: 'Statistics',
  optimization: 'Optimization',
  algorithms: 'Algorithms',
  'data-structures': 'Data Structures',
  'machine-learning': 'Machine Learning',
  ml: 'Machine Learning',
  systems: 'Systems',
  cs: 'Computer Science',
  'discrete-math': 'Discrete Math',
  'differential-equations': 'Differential Equations',
  pde: 'PDEs',
  ode: 'ODEs',
};

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed
      .slice(1, -1)
      .replace(/\\\\/g, '\\')
      .replace(/\\"/g, '"');
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

function humanizeSlug(slug: string): string {
  return slug
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function subjectNameFromFolder(folderSlug: string): string {
  if (!folderSlug) return 'General';
  return SUBJECT_DISPLAY_NAMES[folderSlug.toLowerCase()] ?? humanizeSlug(folderSlug);
}

function parseFrontmatter(raw: string): {
  data: Record<string, string | string[]>;
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, body: raw.trim() };
  }

  const [, frontmatterBlock, body] = match;
  const data: Record<string, string | string[]> = {};
  const lines = frontmatterBlock.split(/\r?\n/);

  let currentArrayKey: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    // Multi-line YAML list item (Obsidian default format)
    if (currentArrayKey && /^-\s+/.test(trimmed)) {
      const item = stripQuotes(trimmed.replace(/^-\s+/, ''));
      if (item) {
        const arr = Array.isArray(data[currentArrayKey])
          ? (data[currentArrayKey] as string[])
          : [];
        arr.push(item);
        data[currentArrayKey] = arr;
      }
      continue;
    }

    currentArrayKey = null;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    const rawValue = trimmed.slice(colonIdx + 1).trim();

    if (rawValue === '') {
      // Potentially followed by indented "- item" lines
      data[key] = [];
      currentArrayKey = key;
    } else if (rawValue.startsWith('[') && rawValue.endsWith(']')) {
      data[key] = rawValue
        .slice(1, -1)
        .split(',')
        .map((item) => stripQuotes(item))
        .filter(Boolean);
    } else {
      data[key] = stripQuotes(rawValue);
    }
  }

  return { data, body: body.trim() };
}

function parsePathInfo(path: string): {
  relativeSlug: string;
  folderSlug: string;
  filenameSlug: string;
  shouldIgnore: boolean;
} {
  const normalized = path.replace(/^\.\.\/content\/notes\//, '');
  const segments = normalized.split('/');
  const filename = segments[segments.length - 1] ?? normalized;
  const filenameSlug = filename.replace(/\.md$/i, '');

  const shouldIgnore =
    segments.some((seg) => seg.startsWith('_') || seg.startsWith('.')) ||
    filename.toLowerCase() === 'readme.md';

  const folderSlug = segments.length > 1 ? segments[0] : '';
  const relativeSlug = normalized.replace(/\.md$/i, '');

  return { relativeSlug, folderSlug, filenameSlug, shouldIgnore };
}

function extractTitleAndCleanBody(
  frontmatterTitle: string | undefined,
  body: string,
  filenameSlug: string,
): { title: string; body: string } {
  const h1Match = body.match(/^#\s+(.+?)\r?\n([\s\S]*)$/);
  const h1OnlyMatch = !h1Match ? body.match(/^#\s+(.+)$/) : null;
  const leadingH1 = h1Match?.[1]?.trim() ?? h1OnlyMatch?.[1]?.trim();

  if (frontmatterTitle) {
    // Avoid duplicating the title if the markdown starts with an identical # Heading
    if (
      leadingH1 &&
      leadingH1.toLowerCase() === frontmatterTitle.trim().toLowerCase()
    ) {
      return {
        title: frontmatterTitle,
        body: (h1Match ? h1Match[2] : '').trim(),
      };
    }
    return { title: frontmatterTitle, body };
  }

  if (leadingH1) {
    return {
      title: leadingH1,
      body: (h1Match ? h1Match[2] : '').trim(),
    };
  }

  return { title: humanizeSlug(filenameSlug), body };
}

function inferKind(rawKind: unknown, body: string): NoteKind {
  if (typeof rawKind === 'string') {
    const normalized = rawKind.trim().toLowerCase();
    if (normalized === 'proof' || normalized === 'note' || normalized === 'problem') {
      return normalized;
    }
  }
  if (/^:::(problem|solution)\b/m.test(body)) return 'problem';
  if (/^:::(proof|theorem|lemma|proposition)\b/m.test(body)) return 'proof';
  return 'note';
}

function truncatePreservingMath(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  let cut = text.slice(0, maxLen);

  // If we cut inside an inline $...$ span, back up before the unmatched opening $
  let inMath = false;
  let lastOpenDollar = -1;
  for (let i = 0; i < cut.length; i += 1) {
    if (cut[i] === '$' && cut[i - 1] !== '\\') {
      if (!inMath) {
        inMath = true;
        lastOpenDollar = i;
      } else {
        inMath = false;
      }
    }
  }
  if (inMath && lastOpenDollar > 0) {
    cut = cut.slice(0, lastOpenDollar);
  }

  cut = cut.replace(/\s+\S*$/, '').trim();
  return cut ? `${cut}…` : `${text.slice(0, maxLen).trim()}…`;
}

function extractAutoSummary(body: string): string {
  const lines = body.split(/\r?\n/);
  let inCodeFence = false;
  let inMathBlock = false;
  const paragraphLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    if (trimmed.startsWith('$$') || trimmed.startsWith('\\[')) {
      const closesSameLine =
        (trimmed.startsWith('$$') && trimmed.length > 2 && trimmed.endsWith('$$')) ||
        (trimmed.startsWith('\\[') && trimmed.endsWith('\\]'));
      if (!closesSameLine) inMathBlock = !inMathBlock;
      continue;
    }
    if (inMathBlock) continue;

    if (!trimmed) {
      if (paragraphLines.length > 0) break;
      continue;
    }
    if (
      trimmed.startsWith(':::') ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('|') ||
      trimmed.startsWith('---')
    ) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    paragraphLines.push(trimmed.replace(/^[-*+]\s+/, '').replace(/^>\s+/, ''));
  }

  const joined = paragraphLines
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return truncatePreservingMath(joined, 185);
}

function toPlainSearchText(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^:::.*$/gm, ' ')
    .replace(/[#*_`>|[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export const ALL_NOTES: NoteEntry[] = Object.entries(rawModules)
  .map(([path, raw]): NoteEntry | null => {
    const pathInfo = parsePathInfo(path);
    if (pathInfo.shouldIgnore) return null;

    const { data, body: rawBody } = parseFrontmatter(raw);
    const fmTitle =
      typeof data.title === 'string' && data.title ? data.title : undefined;
    const { title, body } = extractTitleAndCleanBody(
      fmTitle,
      rawBody,
      pathInfo.filenameSlug,
    );

    const fmSubject =
      (typeof data.subject === 'string' && data.subject) ||
      (typeof data.course === 'string' && data.course) ||
      '';
    const subject = fmSubject || subjectNameFromFolder(pathInfo.folderSlug);
    const subjectSlug =
      pathInfo.folderSlug ||
      subject
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    const date =
      typeof data.date === 'string' && data.date.trim()
        ? data.date.trim()
        : undefined;
    const source =
      typeof data.source === 'string' && data.source.trim()
        ? data.source.trim()
        : undefined;
    const tags = Array.isArray(data.tags)
      ? data.tags.map((t) => t.replace(/^#/, '').trim()).filter(Boolean)
      : [];
    const summary =
      typeof data.summary === 'string' && data.summary.trim()
        ? data.summary.trim()
        : extractAutoSummary(body);
    const kind = inferKind(data.kind, body);

    return {
      slug: pathInfo.relativeSlug,
      title,
      subject,
      subjectSlug,
      kind,
      date,
      source,
      tags,
      summary,
      body,
      plainText: toPlainSearchText(body),
    };
  })
  .filter((entry): entry is NoteEntry => entry !== null)
  .sort((a, b) => {
    if (a.date && b.date) {
      const cmp = b.date.localeCompare(a.date);
      if (cmp !== 0) return cmp;
    } else if (a.date) {
      return -1;
    } else if (b.date) {
      return 1;
    }
    return a.title.localeCompare(b.title);
  });

export function getNoteBySlug(slug: string): NoteEntry | undefined {
  const exact = ALL_NOTES.find((entry) => entry.slug === slug);
  if (exact) return exact;
  // Backwards-friendly fallback if someone links by filename only
  return ALL_NOTES.find((entry) => entry.slug.endsWith(`/${slug}`));
}

export function getAllSubjects(): string[] {
  return Array.from(new Set(ALL_NOTES.map((entry) => entry.subject))).sort();
}

export function getAllTags(): string[] {
  return Array.from(new Set(ALL_NOTES.flatMap((entry) => entry.tags))).sort();
}

export function getAllKinds(): NoteKind[] {
  const order: NoteKind[] = ['proof', 'note', 'problem'];
  const present = new Set(ALL_NOTES.map((entry) => entry.kind));
  return order.filter((k) => present.has(k));
}
