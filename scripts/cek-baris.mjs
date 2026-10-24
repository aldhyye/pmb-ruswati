#!/usr/bin/env node
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import process from 'node:process';

const MAX_LINES = 300;
const SRC_DIR = join(process.cwd(), 'src');
const GENERATED_DIR = join(SRC_DIR, 'generated');
const VALID_EXTENSIONS = new Set(['.ts', '.tsx', '.css']);

function getAllFiles(dir) {
  let results = [];
  const entries = readdirSync(dir);
  for (const entry of entries) {
    const fullPath = join(dir, entry);
    if (fullPath === GENERATED_DIR || fullPath.startsWith(GENERATED_DIR + '/')) {
      continue;
    }
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results = results.concat(getAllFiles(fullPath));
    } else if (stat.isFile() && VALID_EXTENSIONS.has(extname(fullPath))) {
      results.push(fullPath);
    }
  }
  return results;
}

function countLines(filePath) {
  const content = readFileSync(filePath, 'utf8');
  if (content.length === 0) return 0;
  const lines = content.split('\n');
  return content.endsWith('\n') ? lines.length - 1 : lines.length;
}

const files = getAllFiles(SRC_DIR);
const violations = [];

for (const file of files) {
  const lineCount = countLines(file);
  if (lineCount > MAX_LINES) {
    violations.push({
      file: relative(process.cwd(), file),
      lines: lineCount,
    });
  }
}

violations.sort((a, b) => b.lines - a.lines);

if (violations.length > 0) {
  console.error(`Ditemukan ${violations.length} file melebihi batas ${MAX_LINES} baris:`);
  for (const v of violations) {
    console.error(`  ${String(v.lines).padStart(5, ' ')} baris: ${v.file}`);
  }
  process.exit(1);
} else {
  console.log(`Semua file di src (${files.length} file) berada dalam batas maksimal ${MAX_LINES} baris.`);
  process.exit(0);
}
