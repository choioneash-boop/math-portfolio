import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  ALL_NOTES,
  getAllKinds,
  getAllSubjects,
  getAllTags,
  type NoteKind,
} from '../lib/notes';
import { renderInlineMarkdown } from '../lib/markdown';

const KIND_LABELS: Record<NoteKind, string> = {
  proof: 'Proof',
  note: 'Note',
  problem: 'Problem',
};

interface NotesPageProps {
  initialSubject?: string;
}

export function NotesPage({ initialSubject }: NotesPageProps) {
  const subjects = useMemo(() => ['All', ...getAllSubjects()], []);
  const kinds = useMemo(() => getAllKinds(), []);
  const tags = useMemo(() => getAllTags(), []);

  const [query, setQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>(() =>
    initialSubject && subjects.includes(initialSubject) ? initialSubject : 'All',
  );
  const [selectedKind, setSelectedKind] = useState<NoteKind | 'all'>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubject && subjects.includes(initialSubject)) {
      setSelectedSubject(initialSubject);
    }
  }, [initialSubject, subjects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_NOTES.filter((note) => {
      if (selectedSubject !== 'All' && note.subject !== selectedSubject) {
        return false;
      }
      if (selectedKind !== 'all' && note.kind !== selectedKind) {
        return false;
      }
      if (selectedTag && !note.tags.includes(selectedTag)) {
        return false;
      }
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.subject.toLowerCase().includes(q) ||
        (note.source?.toLowerCase().includes(q) ?? false) ||
        note.summary.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q)) ||
        note.plainText.includes(q)
      );
    });
  }, [query, selectedSubject, selectedKind, selectedTag]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedSubject !== 'All' ||
    selectedKind !== 'all' ||
    selectedTag !== null;

  const resetFilters = () => {
    setQuery('');
    setSelectedSubject('All');
    setSelectedKind('all');
    setSelectedTag(null);
  };

  return (
    <div>
      <header className="page-header">
        <div className="page-title-row">
          <h1 className="page-title">Notes</h1>
          <span className="page-count">
            {filtered.length} / {ALL_NOTES.length}
          </span>
        </div>
        <p className="page-desc">
          Distilled review notes, proofs, and problem write-ups across analysis,
          numerical algorithms, and computer science.
        </p>
      </header>

      <div className="filter-bar">
        <div className="search-wrap">
          <Search size={15} className="search-icon" />
          <input
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search theorems, notes, algorithms, or keywords..."
            aria-label="Search notes"
          />
          {query && (
            <button
              type="button"
              className="clear-btn"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="pill-row" role="group" aria-label="Filter by subject">
          {subjects.map((subject) => (
            <button
              key={subject}
              type="button"
              className={`pill${selectedSubject === subject ? ' active' : ''}`}
              onClick={() => setSelectedSubject(subject)}
            >
              {subject}
            </button>
          ))}
        </div>

        {kinds.length > 1 && (
          <div className="pill-row" role="group" aria-label="Filter by type">
            <button
              type="button"
              className={`pill kind-filter-pill${selectedKind === 'all' ? ' active' : ''}`}
              onClick={() => setSelectedKind('all')}
            >
              All types
            </button>
            {kinds.map((kind) => (
              <button
                key={kind}
                type="button"
                className={`pill kind-filter-pill${selectedKind === kind ? ' active' : ''}`}
                onClick={() =>
                  setSelectedKind(selectedKind === kind ? 'all' : kind)
                }
              >
                {KIND_LABELS[kind]}
              </button>
            ))}
          </div>
        )}

        {tags.length > 0 && (
          <div className="pill-row" role="group" aria-label="Filter by tag">
            {tags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  className={`pill tag-filter-pill${active ? ' active' : ''}`}
                  onClick={() => setSelectedTag(active ? null : tag)}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>No notes match the current filters.</p>
          {hasActiveFilters && (
            <button
              type="button"
              className="reset-filters-btn"
              onClick={resetFilters}
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="proof-list">
          {filtered.map((note) => (
            <a
              key={note.slug}
              href={`#/notes/${note.slug}`}
              className="proof-row"
            >
              <div className="proof-row-top">
                <h2
                  className="proof-row-title"
                  dangerouslySetInnerHTML={{
                    __html: renderInlineMarkdown(note.title),
                  }}
                />
                {note.date && (
                  <span className="proof-row-date">{note.date}</span>
                )}
              </div>

              <div className="proof-row-meta">
                <span className={`kind-badge kind-badge--${note.kind}`}>
                  {KIND_LABELS[note.kind]}
                </span>
                <span className="course-badge">{note.subject}</span>
                {note.source && (
                  <>
                    <span className="meta-dot">&middot;</span>
                    <span>{note.source}</span>
                  </>
                )}
              </div>

              {note.summary && (
                <p
                  className="proof-row-summary"
                  dangerouslySetInnerHTML={{
                    __html: renderInlineMarkdown(note.summary),
                  }}
                />
              )}

              {note.tags.length > 0 && (
                <div className="tag-row">
                  {note.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
