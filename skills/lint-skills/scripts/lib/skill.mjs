// Loads one skill for the rules: its files, their prose lines, and the resolved links of each file.

import { existsSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { anchors, linkTargets, parseFrontmatter, proseLines, readLines } from './markdown.mjs';

/**
 * A skill as the rules see it:
 * - dir, skillFile (the actual name, also when it is not SKILL.md), lines and frontmatter of SKILL.md
 * - files: each Markdown file of the skill with its lines, prose lines and links
 * - referenced(file): SKILL.md links the file or names its relative path
 */
export function loadSkill(dir) {
  // On a case-insensitive file system, a check for SKILL.md also finds skill.md, so the actual name is read.
  const skillFile = join(dir, readdirSync(dir).find((name) => name.toLowerCase() === 'skill.md'));
  const lines = readLines(skillFile);
  const frontmatter = parseFrontmatter(lines);

  const files = new Map();
  const markdown = readdirSync(dir, { recursive: true })
    .map((rel) => join(dir, rel))
    .filter((file) => file.endsWith('.md') && statSync(file).isFile() && file !== skillFile);
  for (const file of [skillFile, ...markdown]) {
    const fileLines = file === skillFile ? lines : readLines(file);
    const prose = proseLines(fileLines, file === skillFile ? frontmatter : undefined);
    files.set(file, { lines: fileLines, prose, links: linkTargets(prose).map((link) => resolveLink({ dir, file, ...link })) });
  }

  const skillText = lines.join('\n');
  const fromSkill = new Set(files.get(skillFile).links.map((link) => link.target).filter(Boolean));
  const referenced = (file) => fromSkill.has(file) || skillText.includes(relative(dir, file));
  return { dir, skillFile, lines, frontmatter, files, referenced };
}

function decode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

// A link with its problem, if any: backslash, invalid (the path cannot be decoded), missing (no such file)
// or missingAnchor. URLs and template paths are skipped.
function resolveLink({ dir, file, line, href: raw }) {
  const href = raw.replace(/^<|>$/g, '');
  const link = { line, href };
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.includes('$')) return { ...link, external: true };
  if (href.includes('\\')) return { ...link, backslash: true };
  const [path, anchor] = href.split('#');
  const decodedPath = decode(path);
  if (decodedPath === undefined) return { ...link, invalid: true, path };
  const target = path === '' ? file : resolve(dirname(file), decodedPath);
  if (path !== '' && !existsSync(target)) return { ...link, missing: true, path };
  const decodedAnchor = anchor === undefined ? undefined : (decode(anchor) ?? anchor);
  if (decodedAnchor !== undefined && target.endsWith('.md') && !anchors(target).has(decodedAnchor)) {
    return { ...link, target, missingAnchor: anchor, targetName: relative(dir, target) || basename(target) };
  }
  return { ...link, target };
}
