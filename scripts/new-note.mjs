#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const NOTES_ROOT = path.resolve(process.cwd(), 'src/content/notes');

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/\$[^$]*\$/g, '')
    .replace(/[^a-z0-9\uac00-\ud7a3]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled-note';
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function listExistingSubjects() {
  if (!fs.existsSync(NOTES_ROOT)) return [];
  return fs
    .readdirSync(NOTES_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && !entry.name.startsWith('_'))
    .map((entry) => entry.name)
    .sort();
}

async function main() {
  const args = process.argv.slice(2);
  let subjectSlug = args[0];
  let title = args[1];
  let kind = args[2];

  if (!subjectSlug || !title) {
    const rl = readline.createInterface({ input, output });
    try {
      const existing = listExistingSubjects();
      if (existing.length > 0) {
        console.log(`Existing subjects: ${existing.join(', ')}`);
      }
      if (!subjectSlug) {
        subjectSlug = (await rl.question('Subject folder (e.g. real-analysis, numerical-analysis, algorithms): ')).trim();
      }
      if (!title) {
        title = (await rl.question('Note title: ')).trim();
      }
      if (!kind) {
        kind = (await rl.question('Kind [note / proof / problem] (default: note): ')).trim();
      }
    } finally {
      rl.close();
    }
  }

  if (!subjectSlug || !title) {
    console.error('Usage: npm run new -- <subject-folder> "<Note Title>" [note|proof|problem]');
    process.exit(1);
  }

  const normalizedSubject = slugify(subjectSlug);
  const normalizedKind = ['proof', 'note', 'problem'].includes((kind || '').toLowerCase())
    ? kind.toLowerCase()
    : 'note';
  const fileSlug = slugify(title);
  const dir = path.join(NOTES_ROOT, normalizedSubject);
  const filePath = path.join(dir, `${fileSlug}.md`);

  if (fs.existsSync(filePath)) {
    console.error(`File already exists: ${path.relative(process.cwd(), filePath)}`);
    process.exit(1);
  }

  fs.mkdirSync(dir, { recursive: true });

  const starterBody =
    normalizedKind === 'proof'
      ? `:::theorem ${title}\nStatement here.\n:::\n\n:::proof\nArgument here.\n:::\n`
      : normalizedKind === 'problem'
        ? `:::problem\nProblem statement here.\n:::\n\n:::solution\nSolution here.\n:::\n`
        : `## Key Idea\n\nWrite your distilled review note here.\n`;

  const content = `---
title: "${title.replace(/"/g, '\\"')}"
date: "${todayISO()}"
kind: ${normalizedKind}
tags: []
---

${starterBody}`;

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Created ${path.relative(process.cwd(), filePath)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
