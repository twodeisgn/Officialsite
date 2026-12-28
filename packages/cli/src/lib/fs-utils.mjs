import { createHash } from 'node:crypto';
import { access, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';

export const DEFAULT_IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.wrangler',
  '.t2-snap',
  'coverage',
  '.turbo',
  '.cache',
]);

export const UI_EXTENSIONS = new Set([
  '.css',
  '.scss',
  '.sass',
  '.less',
  '.html',
  '.htm',
  '.jsx',
  '.tsx',
  '.vue',
  '.svelte',
  '.astro',
]);

export function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

export async function pathExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function writeFileEnsured(filePath, content) {
  let prev = null;
  try {
    prev = await readFile(filePath, 'utf8');
  } catch {
    prev = null;
  }
  if (prev === content) {
    return { path: filePath, status: 'unchanged' };
  }
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, content, 'utf8');
  return { path: filePath, status: prev === null ? 'created' : 'updated' };
}

export async function collectUiFiles(inputPaths, cwd = process.cwd()) {
  const results = [];
  const seen = new Set();

  async function walk(targetPath) {
    const abs = resolve(cwd, targetPath);
    if (seen.has(abs)) return;
    seen.add(abs);

    const info = await stat(abs);
    if (info.isFile()) {
      if (UI_EXTENSIONS.has(extname(abs).toLowerCase())) {
        results.push(abs);
      }
      return;
    }

    if (info.isDirectory()) {
      const entries = await readdir(abs, { withFileTypes: true });
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (DEFAULT_IGNORE_DIRS.has(entry.name)) continue;
          await walk(join(abs, entry.name));
        } else if (entry.isFile()) {
          const full = join(abs, entry.name);
          if (UI_EXTENSIONS.has(extname(full).toLowerCase())) {
            results.push(full);
          }
        }
      }
    }
  }

  for (const p of inputPaths) {
    await walk(p);
  }

  return results.map((abs) => ({
    abs,
    rel: relative(cwd, abs) || abs,
  }));
}
