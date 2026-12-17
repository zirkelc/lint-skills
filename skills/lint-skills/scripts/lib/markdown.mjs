// Markdown and frontmatter parsing for the rules. No dependencies, so that the skill runs with plain Node.

import { readFileSync } from 'node:fs';

// Lines of a file without a BOM, with LF or CRLF line ends, and without the empty line after the final newline.
export function readLines(file) {
  const lines = readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  return lines;
}

// Parses the frontmatter. end is the index of the closing --- line, or -1 when there is no frontmatter.
// Each field has its value, its first line number and all its line numbers.
export function parseFrontmatter(lines) {
  const result = { fields: new Map(), end: -1, error: undefined };
  if (lines[0]?.trimEnd() !== '---') {
    result.error = 'SKILL.md must start with a YAML frontmatter block between two --- lines';
    return result;
  }
  let key;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trimEnd() === '---') {
      result.end = i;
      return result;
    }
    const m = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/.exec(line);
    if (m) {
      key = m[1];
      result.fields.set(key, { value: yamlScalar(m[2] ?? ''), line: i + 1, lines: [i + 1] });
    } else if (key && /^\s+\S/.test(line)) {
      const field = result.fields.get(key);
      field.value = [field.value.replace(/^[>|][-+]?$/, ''), line.trim()].filter(Boolean).join(' ');
      field.lines.push(i + 1);
    } else if (line.trim() !== '' && !(line.startsWith('#') && lines[i - 1].trim() !== '')) {
      // A line that is not YAML, or a "#" line after a blank line (a Markdown heading), means that the closing --- is missing.
      break;
    }
  }
  result.fields = new Map();
  result.error = 'the frontmatter has no closing --- line';
  return result;
}

function yamlScalar(raw) {
  const v = raw.trim();
  const quoted = /^(["'])(.*)\1$/.exec(v);
  if (quoted) return quoted[2];
  return v.replace(/\s+#.*$/, '');
}

// The lines of a file for the text checks. code is true for lines that are not prose: fenced and
// indented code, HTML comments and the frontmatter. In text, inline code is blanked out. The values of
// description and when_to_use stay text, so that the link rules check the links in them.
export function proseLines(lines, frontmatter) {
  const fmText = new Set(['description', 'when_to_use'].flatMap((key) => frontmatter?.fields.get(key)?.lines ?? []));
  const fmEnd = frontmatter?.end ?? -1;
  let fence;
  let comment = false;
  let prevBlank = true;
  let prevCodeOrList = false;
  return lines.map((raw, i) => {
    const n = i + 1;
    const line = { n, raw, text: '', code: true, frontmatter: i <= fmEnd };
    if (i <= fmEnd) {
      if (fmText.has(n)) line.text = raw;
      return line;
    }
    if (fence) {
      if (new RegExp(`^ {0,3}${fence.char === '`' ? '`' : '~'}{${fence.length},}\\s*$`).test(raw)) fence = undefined;
      return line;
    }
    const open = /^ {0,3}(`{3,}|~{3,})/.exec(raw);
    if (open) {
      fence = { char: open[1][0], length: open[1].length };
      return line;
    }
    const blank = raw.trim() === '';
    const indentedCode = /^( {4}|\t)/.test(raw) && prevBlank && !prevCodeOrList && !blank;
    if (!blank) prevCodeOrList = indentedCode || /^\s*([-*+]|\d+[.)])\s/.test(raw) || /^( {2,}|\t)/.test(raw);
    prevBlank = blank;
    if (indentedCode) return line;

    let text = raw;
    if (comment) {
      const end = text.indexOf('-->');
      if (end === -1) return line;
      text = ' '.repeat(end + 3) + text.slice(end + 3);
      comment = false;
    }
    text = text.replace(/<!--.*?-->/g, (m) => ' '.repeat(m.length));
    const start = text.indexOf('<!--');
    if (start !== -1) {
      text = text.slice(0, start);
      comment = true;
    }
    line.text = text.replace(/(`+)(.+?)\1/g, (m) => ' '.repeat(m.length));
    line.code = false;
    return line;
  });
}

// GitHub heading anchors: the text without Markdown, lowercase, without punctuation, spaces as hyphens.
export function slug(heading) {
  const stripEmphasis = (text) =>
    text
      .replace(/(^|[^\p{L}\p{N}])[*_]+(?=[\p{L}\p{N}])/gu, '$1')
      .replace(/([\p{L}\p{N}])[*_]+(?=[^\p{L}\p{N}]|$)/gu, '$1');
  // Code spans keep their text, also underscores and asterisks.
  return heading
    .trim()
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .split(/(`+[^`]*`+)/)
    .map((part, i) => (i % 2 === 1 ? part.replace(/`/g, '') : stripEmphasis(part)))
    .join('')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

const anchorCache = new Map();

// The anchors of a Markdown file: ATX and setext headings (with -1, -2 for duplicates) and id or name attributes.
export function anchors(file) {
  if (!anchorCache.has(file)) {
    const seen = new Map();
    const set = new Set();
    const add = (base) => {
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      set.add(count === 0 ? base : `${base}-${count}`);
    };
    const lines = readLines(file);
    const prose = proseLines(lines, file.endsWith('SKILL.md') ? parseFrontmatter(lines) : undefined);
    prose.forEach((line, i) => {
      if (line.code) return;
      const atx = /^ {0,3}#{1,6}\s+(.*?)(\s+#+)?\s*$/.exec(line.raw);
      if (atx) add(slug(atx[1]));
      const next = prose[i + 1];
      if (!atx && next && !next.code && /^ {0,3}(=+|-+)\s*$/.test(next.raw) && line.raw.trim() !== '' && !/^\s*([-*+]|\d+[.)])\s/.test(line.raw)) {
        add(slug(line.raw));
      }
      for (const m of line.raw.matchAll(/\b(?:id|name)=["']([^"']+)["']/g)) set.add(m[1]);
    });
    anchorCache.set(file, set);
  }
  return anchorCache.get(file);
}

// The link targets of the prose lines: inline links, images and reference definitions.
export function linkTargets(prose) {
  const targets = [];
  for (const { n, text, frontmatter } of prose) {
    if (frontmatter) continue;
    for (const m of text.matchAll(/(?:^|[^\w\]])!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) targets.push({ line: n, href: m[1] });
    for (const m of text.matchAll(/^ {0,3}\[[^\]]+\]:\s+(\S+)/g)) targets.push({ line: n, href: m[1] });
  }
  return targets;
}

export function hasTableOfContents(lines) {
  const top = lines.slice(0, 40);
  if (top.some((l) => /^\s*(#{1,6}\s+)?(\*\*|__)?(table of )?contents(\*\*|__)?:?\s*$/i.test(l))) return true;
  return top.filter((l) => /^\s*([-*+]|\d+[.)])\s+\[[^\]]+\]\(#/.test(l)).length >= 3;
}
