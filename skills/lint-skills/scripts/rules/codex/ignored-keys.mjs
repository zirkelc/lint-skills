import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Codex reads name, description and metadata. license and compatibility give information to people, so they give no finding.
const KEYS = ['name', 'description', 'metadata', 'license', 'compatibility'];

// The script has no YAML parser, so it looks for the setting as one line in agents/openai.yaml.
const IMPLICIT_INVOCATION_OFF = /^\s*allow_implicit_invocation:\s*false\s*(#.*)?$/m;

export function check(skill) {
  const openaiYaml = join(skill.dir, 'agents', 'openai.yaml');
  const implicitOff = existsSync(openaiYaml) && IMPLICIT_INVOCATION_OFF.test(readFileSync(openaiYaml, 'utf8'));
  const findings = [];
  for (const [key, field] of skill.frontmatter.fields) {
    if (KEYS.includes(key)) continue;
    if (key === 'disable-model-invocation') {
      if (field.value === 'true' && !implicitOff) {
        const message = 'Codex ignores the key "disable-model-invocation", set policy.allow_implicit_invocation to false in agents/openai.yaml';
        findings.push({ file: skill.skillFile, line: field.line, message });
      }
      continue;
    }
    findings.push({ file: skill.skillFile, line: field.line, message: `Codex ignores the key "${key}"` });
  }
  return findings;
}
