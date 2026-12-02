#!/usr/bin/env node
/**
 * Copy the platform-agnostic rules package into a Cocos Creator assets folder.
 *
 * Usage:
 *   node scripts/sync-core.mjs apps/minigame-car/assets/scripts/core
 *
 * Cocos cannot resolve files outside `assets/`, so the core package is vendored
 * in as plain TypeScript. Never edit the copied files — edit packages/core/src
 * and re-run this script (or use `pnpm watch:core`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const target = process.argv[2];
if (!target) {
  console.error('Usage: node scripts/sync-core.mjs <path/to/cocos/assets/scripts/core>');
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'packages/core/src');
const destination = path.isAbsolute(target) ? target : path.join(root, target);

if (!fs.existsSync(source)) {
  console.error(`Source not found: ${source}`);
  process.exit(1);
}

// Copy in place: never delete the destination. Cocos watches this folder and
// logs "meta is not exist! will use cache meta" if it disappears even briefly.
fs.mkdirSync(destination, { recursive: true });

const copied = new Set();
const walkSource = (dir, relBase = '') => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.join(relBase, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(path.join(destination, rel), { recursive: true });
      walkSource(full, rel);
      continue;
    }
    if (entry.name.endsWith('.meta')) continue;
    const out = path.join(destination, rel);
    const body = fs.readFileSync(full, 'utf8');
    const header = entry.name.endsWith('.ts')
      ? '/* AUTO-GENERATED from packages/core/src — do not edit here. */\n'
      : '';
    fs.writeFileSync(out, header + body);
    copied.add(rel);
  }
};
walkSource(source);

// Remove only stale .ts files (and their meta), never touch live .meta files.
const walkDest = (dir, relBase = '') => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.join(relBase, entry.name);
    if (entry.isDirectory()) {
      walkDest(full, rel);
      continue;
    }
    if (!entry.name.endsWith('.ts')) continue;
    if (copied.has(rel)) continue;
    fs.rmSync(full, { force: true });
    fs.rmSync(`${full}.meta`, { force: true });
  }
};
walkDest(destination);

console.log(`core -> ${path.relative(process.cwd(), destination)}`);
