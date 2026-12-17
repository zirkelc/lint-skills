import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const CHECK = join(import.meta.dirname, '..', 'skills/lint-skills/scripts/check.mjs');

let dir;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'lint-skills-test-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

// Writes a file below the test directory, with its parent directories.
function write({ path, text }) {
  const file = join(dir, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

// Writes a skill with a valid name and description, plus the given frontmatter lines.
function writeSkill({ root, name, frontmatter = [] }) {
  const lines = ['---', `name: ${name}`, 'description: Deploys the app. Use when the user asks for a deployment.', ...frontmatter, '---', '', `# ${name}`, ''];
  write({ path: `${root}/${name}/SKILL.md`, text: lines.join('\n') });
}

// Runs the script in the test directory, with only PATH and the given variables in the environment.
function check({ args, env = {} }) {
  const result = spawnSync(process.execPath, [CHECK, ...args], { cwd: dir, encoding: 'utf8', env: { PATH: process.env.PATH, ...env } });
  const findings = result.stdout
    .split('\n')
    .filter((line) => /^\S+:\d+: \[/.test(line))
    .map((line) => line.replace(/\. Fix: .*$/, ''));
  const summary = result.stdout.split('\n').find((line) => / skill\(s\) in /.test(line));
  return { status: result.status, findings, summary, stderr: result.stderr };
}

describe('frontmatter/unique-name', () => {
  it('reports each skill that has the name of another skill', () => {
    // Arrange
    writeSkill({ root: 'a/skills', name: 'deploy' });
    writeSkill({ root: 'b/skills', name: 'deploy' });

    // Act
    const result = check({ args: ['--all', '--root', 'a/skills', '--root', 'b/skills', '--no-rules'] });

    // Assert
    expect(result.findings).toEqual([
      'a/skills/deploy/SKILL.md:2: [frontmatter/unique-name] warning: b/skills/deploy also has the name "deploy"',
      'b/skills/deploy/SKILL.md:2: [frontmatter/unique-name] warning: a/skills/deploy also has the name "deploy"',
    ]);
  });
});

describe('codex harness', () => {
  it('is the harness when CODEX_THREAD_ID is set', () => {
    // Arrange
    writeSkill({ root: 'skills', name: 'deploy' });

    // Act
    const result = check({ args: ['--all', '--root', 'skills', '--no-rules'], env: { CODEX_THREAD_ID: 'thread' } });

    // Assert
    expect(result.summary).toBe('1 skill(s) in skills, mode full, harness codex, rules file none');
  });
});

describe('codex/location', () => {
  it('reports a skill in .claude/skills that .agents/skills does not contain', () => {
    // Arrange
    writeSkill({ root: '.claude/skills', name: 'deploy' });

    // Act
    const result = check({ args: ['--all', '--no-rules', '--harness', 'codex'] });

    // Assert
    expect(result.findings).toEqual(['.claude/skills/deploy/SKILL.md:1: [codex/location] warning: Codex does not read .claude/skills, and .agents/skills does not contain deploy']);
  });

  it('accepts a skill in .claude/skills when .agents/skills links to it', () => {
    // Arrange
    writeSkill({ root: '.claude/skills', name: 'deploy' });
    mkdirSync(join(dir, '.agents'));
    symlinkSync('../.claude/skills', join(dir, '.agents/skills'));

    // Act
    const result = check({ args: ['--all', '--no-rules', '--harness', 'codex'] });

    // Assert
    expect(result.findings).toEqual([]);
    expect(result.status).toBe(0);
  });
});

describe('codex/location with a copy or a link of one skill', () => {
  it('accepts a skill in .claude/skills when .agents/skills has a copy of it', () => {
    // Arrange
    writeSkill({ root: '.claude/skills', name: 'deploy' });
    writeSkill({ root: '.agents/skills', name: 'deploy' });

    // Act
    const result = check({ args: ['--all', '--root', '.claude/skills', '--no-rules', '--harness', 'codex'] });

    // Assert
    expect(result.findings).toEqual([]);
    expect(result.status).toBe(0);
  });

  it('checks a skill once when .agents/skills links to it', () => {
    // Arrange
    writeSkill({ root: '.claude/skills', name: 'deploy', frontmatter: ['when_to_use: Before a release.'] });
    mkdirSync(join(dir, '.agents/skills'), { recursive: true });
    symlinkSync('../../.claude/skills/deploy', join(dir, '.agents/skills/deploy'));

    // Act
    const result = check({ args: ['--all', '--no-rules', '--harness', 'codex'] });

    // Assert
    expect(result.findings).toEqual(['.claude/skills/deploy/SKILL.md:4: [codex/ignored-keys] suggestion: Codex ignores the key "when_to_use"']);
    expect(result.summary).toBe('1 skill(s) in .claude/skills, .agents/skills, mode full, harness codex, rules file none');
  });
});

describe('codex/ignored-keys', () => {
  it('reports each key that Codex ignores, as a suggestion', () => {
    // Arrange
    writeSkill({ root: '.agents/skills', name: 'deploy', frontmatter: ['license: MIT', 'when_to_use: Before a release.'] });

    // Act
    const result = check({ args: ['--all', '--no-rules', '--harness', 'codex'] });

    // Assert
    expect(result.findings).toEqual(['.agents/skills/deploy/SKILL.md:5: [codex/ignored-keys] suggestion: Codex ignores the key "when_to_use"']);
    expect(result.status).toBe(0);
  });

  it('names the agents/openai.yaml setting for disable-model-invocation', () => {
    // Arrange
    writeSkill({ root: '.agents/skills', name: 'deploy', frontmatter: ['disable-model-invocation: true'] });

    // Act
    const result = check({ args: ['--all', '--no-rules', '--harness', 'codex'] });

    // Assert
    expect(result.findings).toEqual([
      '.agents/skills/deploy/SKILL.md:4: [codex/ignored-keys] suggestion: Codex ignores the key "disable-model-invocation", set policy.allow_implicit_invocation to false in agents/openai.yaml',
    ]);
  });

  it('accepts disable-model-invocation when agents/openai.yaml turns off implicit invocation', () => {
    // Arrange
    writeSkill({ root: '.agents/skills', name: 'deploy', frontmatter: ['disable-model-invocation: true'] });
    write({ path: '.agents/skills/deploy/agents/openai.yaml', text: 'policy:\n  allow_implicit_invocation: false\n' });

    // Act
    const result = check({ args: ['--all', '--no-rules', '--harness', 'codex'] });

    // Assert
    expect(result.findings).toEqual([]);
    expect(result.status).toBe(0);
  });
});

describe('project rules file', () => {
  it('stops with exit code 2 for the Scope field', () => {
    // Arrange
    writeSkill({ root: 'skills', name: 'deploy' });
    write({ path: 'skill-rules.md', text: '# Rules\n\n## Rules\n\n### acme/tone\n\n- **Scope:** changed\n' });

    // Act
    const result = check({ args: ['--all', '--root', 'skills'] });

    // Assert
    expect(result.status).toBe(2);
    expect(result.stderr).toBe('check.mjs: skill-rules.md:7: unknown field Scope, use Severity, Source, Fix\n');
  });

  it('stops with exit code 2 for the Pattern field', () => {
    // Arrange
    writeSkill({ root: 'skills', name: 'deploy' });
    write({ path: 'skill-rules.md', text: '# Rules\n\n## Rules\n\n### acme/name\n\n- **Pattern:** `/Acme app/`\n' });

    // Act
    const result = check({ args: ['--all', '--root', 'skills'] });

    // Assert
    expect(result.status).toBe(2);
    expect(result.stderr).toBe('check.mjs: skill-rules.md:7: unknown field Pattern, use Severity, Source, Fix\n');
  });
});
