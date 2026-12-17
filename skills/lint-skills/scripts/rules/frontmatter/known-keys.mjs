// The keys of the Agent Skills spec and of each known harness. An agent ignores any other key.
const KEYS = [
  // Spec
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
  // Claude Code
  'when_to_use',
  'argument-hint',
  'arguments',
  'disable-model-invocation',
  'user-invocable',
  'disallowed-tools',
  'model',
  'effort',
  'context',
  'agent',
  'background',
  'hooks',
  'paths',
  'shell',
];

export function check(skill) {
  return [...skill.frontmatter.fields]
    .filter(([key]) => !KEYS.includes(key))
    .map(([key, field]) => ({ file: skill.skillFile, line: field.line, message: `unknown frontmatter key "${key}"` }));
}
