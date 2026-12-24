# math-portfolio

Project-specific instructions for agents working in `math-portfolio`.
(Global engineering defaults are inherited from `~/.gemini/config/AGENTS.md`.)

## Overview
- **Goal**: Personal academic/technical portfolio & LaTeX-rendered study archive (CV + distilled proofs, review notes, and problem write-ups across math and CS/applied subjects).
- **Stack**: Vite, React 19, TypeScript, `markdown-it`, `katex`, `lucide-react`.

## Commands
- **Install**: `npm install`
- **Dev / Run**: `npm run dev`
- **Build**: `npm run build`
- **Preview**: `npm run preview`
- **Typecheck**: `npm run typecheck`
- **Create a new note**: `npm run new -- <subject-folder> "<Title>" [note|proof|problem]`

## Architecture & Conventions
- **Profile & Resume data**: Edit `src/data/profile.ts` to update bio, education, honors, coursework, skills, contact links, and resume PDF URL.
- **Adding a new note or proof**: Create a `.md` file inside `src/content/notes/<subject>/` (e.g., `real-analysis/`, `numerical-analysis/`, `algorithms/`). Vite auto-discovers all `src/content/notes/**/*.md` files via `import.meta.glob` (ignoring `README.md` and files/folders prefixed with `_` or `.`).
  - **Zero-boilerplate option**: YAML frontmatter is completely optional. If omitted, the folder name becomes `subject`, the first `# Heading` (or filename) becomes `title`, `kind` (`proof` | `note` | `problem`) is inferred from callout blocks, and `summary` is auto-extracted from the first prose paragraph.
  - **Full frontmatter**: Supports `title`, `subject` (or `course`), `date`, `kind`, `source`, `tags` (inline `[a, b]` or Obsidian multi-line `- a`), and `summary`.
- **Math, proof & code syntax**: Supports `$...$`, `$$...$$`, `\(...\)`, `\[...\]` via KaTeX (with macros `\R`, `\Q`, `\N`, `\Z`, `\C`, `\F`, `\E`, `\P`, `\O`, `\eps`, `\abs`, `\norm`, `\inner`, `\fl`, `\cond`), academic callouts (`:::theorem`, `:::lemma`, `:::proposition`, `:::corollary`, `:::definition`, `:::proof`, `:::problem`, `:::solution`, `:::algorithm`, `:::intuition`, `:::remark`, `:::example`), GFM tables, and syntax-highlighted fenced code blocks (`python`, `cpp`, `ts`, `pseudo`).
- **Routing & Deployment**: Hash-based routing (`#/`, `#/notes`, `#/notes/<subject>/<slug>`, with legacy `#/proofs` aliases) and GitHub Actions Pages workflow (`.github/workflows/deploy.yml`) for zero-cost static hosting.
