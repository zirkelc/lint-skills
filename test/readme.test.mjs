import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseRulesFile } from '../skills/lint-skills/scripts/lib/rules-file.mjs';

const ROOT = join(import.meta.dirname, '..');
const RULES_MD = join(ROOT, 'skills/lint-skills/RULES.md');
const README = join(ROOT, 'README.md');

// The names of the sources of a rule, without the section in parentheses: "Spec (must), Anthropic" gives "Spec, Anthropic".
const sourceNames = (source) =>
  source
    .split(/,(?![^(]*\))/)
    .map((s) => s.trim().replace(/\s*\(.*\)$/, ''))
    .join(', ');

// The rows of the rule tables in the "## Rules" section of the README.
function readmeRules() {
  const text = readFileSync(README, 'utf8');
  const section = text.slice(text.indexOf('\n## Rules\n'), text.indexOf('\n## ', text.indexOf('\n## Rules\n') + 1));
  return section
    .split('\n')
    .filter((line) => /^\| `[a-z0-9-]+\/[a-z0-9-]+` \|/.test(line))
    .map((line) => {
      const [rule, severity, checkedBy, sources] = line
        .split(/(?<!\\)\|/)
        .slice(1, 5)
        .map((cell) => cell.trim());
      return { rule: rule.replaceAll('`', ''), severity, checkedBy, sources };
    });
}

describe('README', () => {
  it('lists each rule of RULES.md with its severity, checker and sources', () => {
    // Arrange
    const expected = parseRulesFile(RULES_MD).rules.map((rule) => ({
      rule: rule.id,
      severity: rule.severity,
      checkedBy: rule.section === 'agent rules' ? 'agent' : 'script',
      sources: sourceNames(rule.source),
    }));

    // Act
    const actual = readmeRules();

    // Assert
    const byRule = (a, b) => a.rule.localeCompare(b.rule);
    expect(actual.toSorted(byRule)).toEqual(expected.toSorted(byRule));
  });
});
