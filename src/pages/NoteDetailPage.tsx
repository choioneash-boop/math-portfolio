import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Link as LinkIcon } from 'lucide-react';
import { ALL_NOTES, getNoteBySlug, type NoteKind } from '../lib/notes';
import {
  extractHeadings,
  renderInlineMarkdown,
  renderMarkdown,
} from '../lib/markdown';

const KIND_LABELS: Record<NoteKind, string> = {
  proof: 'Proof',
  note: 'Note',
  problem: 'Problem',
};

interface NoteDetailPageProps {
  slug: string;
}

export function NoteDetailPage({ slug }: NoteDetailPageProps) {
  const [copied, setCopied] = useState(false);

  const note = useMemo(() => getNoteBySlug(slug), [slug]);
  const renderedHtml = useMemo(
    () => (note ? renderMarkdown(note.body) : ''),
    [note],
  );
  const headings = useMemo(
    () => (note ? extractHeadings(note.body) : []),
    [note],
  );

  const { prev, next } = useMemo(() => {
    if (!note) return { prev: undefined, next: undefined };
    const idx = ALL_NOTES.findIndex((entry) => entry.slug === note.slug);
    return {
      prev: idx > 0 ? ALL_NOTES[idx - 1] : undefined,
      next:
        idx >= 0 && idx < ALL_NOTES.length - 1 ? ALL_NOTES[idx + 1] : undefined,
    };
  }, [note]);

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      });
    }
  };

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!note) {
    return (
      <div>
        <div className="detail-topbar">
          <a href="#/notes" className="back-link">
            <ArrowLeft size={15} />
            <span>All notes</span>
          </a>
        </div>
        <div className="empty-state">Note not found.</div>
      </div>
    );
  }

  return (
    <article>
      <div className="detail-topbar">
        <a href="#/notes" className="back-link">
          <ArrowLeft size={15} />
          <span>All notes</span>
        </a>

        <button
          type="button"
          className="copy-link-btn"
          onClick={handleCopyLink}
        >
          {copied ? <Check size={13} /> : <LinkIcon size={13} />}
          <span>{copied ? 'Copied' : 'Copy link'}</span>
        </button>
      </div>

      <header className="proof-header">
        <h1
          className="proof-title"
          dangerouslySetInnerHTML={{
            __html: renderInlineMarkdown(note.title),
          }}
        />
        <div className="proof-meta-line">
          <span className={`kind-badge kind-badge--${note.kind}`}>
            {KIND_LABELS[note.kind]}
          </span>
          <a
            href={`#/notes?subject=${encodeURIComponent(note.subject)}`}
            className="course-badge course-badge-link"
          >
            {note.subject}
          </a>
          {note.source && (
            <>
              <span className="meta-dot">&middot;</span>
              <span>{note.source}</span>
            </>
          )}
          {note.date && (
            <>
              <span className="meta-dot">&middot;</span>
              <span className="proof-row-date">{note.date}</span>
            </>
          )}
        </div>

        {note.tags.length > 0 && (
          <div className="tag-row">
            {note.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </header>

      {headings.length >= 3 && (
        <nav className="note-toc" aria-label="Contents">
          <div className="note-toc-label">Contents</div>
          <ul className="note-toc-list">
            {headings.map((heading) => (
              <li
                key={heading.id}
                className={heading.level === 3 ? 'toc-nested' : undefined}
              >
                <button
                  type="button"
                  className="note-toc-btn"
                  onClick={() => scrollToHeading(heading.id)}
                  dangerouslySetInnerHTML={{
                    __html: renderInlineMarkdown(heading.text),
                  }}
                />
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div
        className="proof-prose"
        dangerouslySetInnerHTML={{ __html: renderedHtml }}
      />

      {(prev || next) && (
        <nav className="proof-pager" aria-label="Adjacent notes">
          {prev ? (
            <a href={`#/notes/${prev.slug}`} className="pager-item">
              <span className="pager-label">&larr; Newer</span>
              <span
                className="pager-title"
                dangerouslySetInnerHTML={{
                  __html: renderInlineMarkdown(prev.title),
                }}
              />
            </a>
          ) : (
            <div />
          )}

          {next ? (
            <a href={`#/notes/${next.slug}`} className="pager-item next">
              <span className="pager-label">Older &rarr;</span>
              <span
                className="pager-title"
                dangerouslySetInnerHTML={{
                  __html: renderInlineMarkdown(next.title),
                }}
              />
            </a>
          ) : (
            <div />
          )}
        </nav>
      )}
    </article>
  );
}
