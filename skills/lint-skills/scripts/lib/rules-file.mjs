// Parses a rules file. RULES.md, a project rules file and the template in templates/ share one structure:
//
// - "## Sources": one "- **<name>:** <where>" line for each source that the rules cite.
// - Any other "##" section: one "### <prefix>/<name>" heading for each rule, then its fields and its text.
// - "## Overrides" (project rules only): one "### <rule>" heading for each rule to change, with the fields to change.
//
// Fields: Severity, Source, Fix.

import { readLines } from './markdown.mjs';

export const SEVERITIES = ['error', 'warning', 'suggestion', 'off'];
const FIELDS = ['Severity', 'Source', 'Fix'];

export class RulesFileError extends Error {}

export function parseRulesFile(file) {
  const sources = new Map();
  const rules = [];
  const overrides = [];
  let section;
  let rule;
  let fence = false;
  readLines(file).forEach((line, i) => {
    const where = `${file}:${i + 1}`;
    if (/^ {0,3}(```|~~~)/.test(line)) fence = !fence;
    if (fence) return;

    if (/^#{1,2}\s/.test(line)) {
      section = line.replace(/^#+\s+/, '').trim().toLowerCase();
      rule = undefined;
      return;
    }
    if (/^###\s/.test(line)) {
      const heading = /^###\s+`?([a-z0-9-]+\/[a-z0-9-]+)`?\s*$/.exec(line);
      if (!heading) throw new RulesFileError(`${where}: a rule heading must be "### <prefix>/<name>" in lowercase`);
      const list = section === 'overrides' ? overrides : rules;
      if (list.some((r) => r.id === heading[1])) throw new RulesFileError(`${where}: rule ${heading[1]} exists two times`);
      rule = { id: heading[1], where, section };
      list.push(rule);
      return;
    }
    if (section === 'sources' && !rule) {
      const source = /^-\s+\*\*(.+?):\*\*\s+(.+)$/.exec(line);
      if (source) sources.set(source[1], source[2].trim());
      return;
    }

    const field = rule && /^-\s+\*\*([A-Za-z]+):\*\*\s+(.+)$/.exec(line);
    if (!field) return;
    if (!FIELDS.includes(field[1])) throw new RulesFileError(`${where}: unknown field ${field[1]}, use ${FIELDS.join(', ')}`);
    const value = field[2].trim();
    const plain = value.replace(/^`(.*)`$/, '$1');
    if (field[1] === 'Fix') rule.fix = value.replace(/\.$/, '');
    if (field[1] === 'Source') rule.source = value;
    if (field[1] === 'Severity') {
      rule.severity = plain.toLowerCase();
      if (!SEVERITIES.includes(rule.severity)) throw new RulesFileError(`${where}: Severity must be ${SEVERITIES.join(', ')}`);
    }
  });

  for (const r of [...rules, ...overrides]) {
    if (r.source && sources.size > 0) {
      const names = r.source.split(/,(?![^(]*\))/).map((s) => s.trim().replace(/\s*\(.*\)$/, ''));
      const unknown = names.filter((name) => !sources.has(name));
      if (unknown.length > 0) throw new RulesFileError(`${r.where}: source ${unknown.join(', ')} is not in ## Sources`);
    }
  }
  return { sources, rules, overrides };
}
