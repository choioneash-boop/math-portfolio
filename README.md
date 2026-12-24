# math-portfolio

Personal academic portfolio and LaTeX-rendered archive of distilled study notes, proofs, and problem write-ups (Real Analysis, Numerical Analysis, and future CS/applied math courses).

Built as a 100% static site (Vite + React + TypeScript + `markdown-it` + KaTeX) — zero backend, zero hosting cost via GitHub Pages.

## Adding a Note

Drop any Markdown file into `src/content/notes/<subject>/` — no registration required:

```bash
# Option 1: quick CLI helper
npm run new -- real-analysis "Bolzano-Weierstrass Theorem" proof
npm run new -- numerical-analysis "LU Factorization and Pivoting" note

# Option 2: create a .md file directly (Obsidian / VSCode)
# Folder name automatically becomes the subject (e.g. src/content/notes/algorithms/dijkstra.md -> Algorithms)
```

YAML frontmatter is **optional**. If you skip it and just start with `# My Title`, the site automatically infers the subject (from the folder), title (from `# Heading`), summary, and note type. See [`src/content/notes/_template.md`](src/content/notes/_template.md) for all options and callout blocks (`:::theorem`, `:::proof`, `:::problem`, `:::solution`, `:::algorithm`, `:::intuition`, etc.).

## Commands

```bash
npm run dev        # local dev server
npm run typecheck  # TypeScript check
npm run build      # production build into dist/
npm run preview    # preview production build
```

## Deploying (GitHub Pages — Free)

`.github/workflows/deploy.yml` automatically builds and publishes `dist/` on every push to `main`.
In your GitHub repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
