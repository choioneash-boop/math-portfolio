import { ArrowUpRight } from 'lucide-react';
import { PROFILE } from '../data/profile';
import { ALL_NOTES } from '../lib/notes';
import { renderInlineMarkdown } from '../lib/markdown';

export function HomePage() {
  const recentNotes = ALL_NOTES.slice(0, 4);

  return (
    <div>
      <section className="hero">
        <h1 className="hero-name">{PROFILE.name}</h1>
        <p className="hero-subtitle">
          {PROFILE.tagline} &middot; {PROFILE.location}
        </p>

        <div className="hero-bio">
          {PROFILE.bio.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <div className="link-row">
          <a href="#/notes" className="inline-link">
            <span>Study Notes &amp; Proofs ({ALL_NOTES.length})</span>
          </a>
          {PROFILE.links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="inline-link"
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noreferrer' : undefined}
            >
              <span>{link.label}</span>
              {link.external && <ArrowUpRight size={13} />}
            </a>
          ))}
        </div>
      </section>

      {recentNotes.length > 0 && (
        <section className="resume-section">
          <div className="section-heading-row">
            <h2 className="section-heading">Recent Notes</h2>
            <a href="#/notes" className="section-action-link">
              All notes &rarr;
            </a>
          </div>
          <div className="home-note-list">
            {recentNotes.map((note) => (
              <a
                key={note.slug}
                href={`#/notes/${note.slug}`}
                className="home-note-row"
              >
                <div className="home-note-main">
                  <span
                    className="home-note-title"
                    dangerouslySetInnerHTML={{
                      __html: renderInlineMarkdown(note.title),
                    }}
                  />
                  <span className="home-note-subject">{note.subject}</span>
                </div>
                {note.date && (
                  <span className="proof-row-date">{note.date}</span>
                )}
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="resume-section">
        <h2 className="section-heading">Education</h2>
        <div className="entry-list">
          {PROFILE.education.map((edu) => (
            <div key={edu.institution}>
              <div className="entry-header">
                <h3 className="entry-title">
                  {edu.institution} &mdash; {edu.degree}
                </h3>
                <span className="entry-period">{edu.period}</span>
              </div>
              <p className="entry-sub">
                {edu.unit} &middot; {edu.location}
              </p>
              {edu.details.length > 0 && (
                <ul className="entry-details">
                  {edu.details.map((detail, idx) => (
                    <li key={idx}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="resume-section">
        <h2 className="section-heading">Competitions &amp; Honors</h2>
        <div className="entry-list">
          {PROFILE.honors.map((honor) => (
            <div key={honor.title}>
              <div className="entry-header">
                <h3 className="entry-title">{honor.title}</h3>
                <span className="entry-period">{honor.year}</span>
              </div>
              <p className="entry-sub">{honor.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="resume-section">
        <h2 className="section-heading">Focus &amp; Skills</h2>
        <div className="skills-grid">
          {PROFILE.skills.map((group) => (
            <div key={group.category}>
              <h3 className="skill-group-title">{group.category}</h3>
              <p className="skill-group-items">{group.items.join(' · ')}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
