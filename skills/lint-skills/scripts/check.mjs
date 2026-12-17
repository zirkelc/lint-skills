#!/usr/bin/env node
// Checks Agent Skills against the script rules of ../RULES.md. The agent checks all other rules.
//
// Usage: node check.mjs [--all | <skill name or dir>...] [--base <ref>] [--root <dir>]...
//                       [--rules <file> | --no-rules] [--harness <name>]
//
// Skill roots: each of .claude/skills and .agents/skills that exists, or the --root directories.
// Project rules: the first of skill-rules.md, .agents/skill-rules.md and .claude/skill-rules.md that
// exists, or the --rules file. The script validates the file and applies its "## Overrides" section, which
// changes the severity or the fix of any rule. The agent checks the rules of the file.
// Harness: claude-code when CLAUDECODE=1 is set, codex when CODEX_THREAD_ID is set, else none, or the
// --harness value. A rule whose prefix is a harness name runs only in that harness.
// Script rules: each rule of RULES.md outside the "Agent rules" section has a module rules/<prefix>/<name>.mjs
// that exports check(skill, context) and returns its findings. context.skills lists the name of each skill
// in the skill roots.
//
// Output: one line per finding, "<file>:<line>: [<rule>] <severity>: <message>. Fix: <fix>.", then a summary.
// Exit code 0: no error. 1: at least one error. 2: the script could not run.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseFrontmatter, readLines } from './lib/markdown.mjs';
import { parseRulesFile, RulesFileError } from './lib/rules-file.mjs';
import { loadSkill } from './lib/skill.mjs';

const RULES_MD = join(import.meta.dirname, '..', 'RULES.md');
const RULE_MODULES = join(import.meta.dirname, 'rules');
const HARNESSES = ['claude-code', 'codex', 'none'];
const DEFAULT_ROOTS = ['.claude/skills', '.agents/skills'];
const RULES_FILES = ['skill-rules.md', '.agents/skill-rules.md', '.claude/skill-rules.md'];

class UsageError extends Error {}

const cwd = process.cwd();

try {
  await main();
} catch (error) {
  const usage = error instanceof UsageError || error instanceof RulesFileError;
  console.error(`check.mjs: ${usage ? '' : 'internal error: '}${error.message}`);
  process.exit(2);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const harness = args.harness ?? detectHarness();
  if (!HARNESSES.includes(harness)) throw new UsageError(`--harness must be one of ${HARNESSES.join(', ')}`);

  // A root can be a symlink to another root (.agents/skills -> ../.claude/skills), so roots are unique by their real path.
  const rootArgs = args.roots.length > 0 ? args.roots : DEFAULT_ROOTS.filter((dir) => existsSync(dir));
  for (const dir of rootArgs) if (!existsSync(dir)) throw new UsageError(`root ${dir} does not exist`);
  const roots = [...new Set(rootArgs.map((dir) => realpathSync(dir)))];
  if (roots.length === 0) throw new UsageError(`no skills directory (${DEFAULT_ROOTS.join(', ')}), give --root <dir>`);

  if (args.rules && !existsSync(args.rules)) throw new UsageError(`rules file ${args.rules} does not exist`);
  const rulesFile = args.noRules ? undefined : (args.rules ?? RULES_FILES.find((file) => existsSync(file)));
  const rules = await loadRules(rulesFile);

  const diffMode = !args.all && args.skills.length === 0;
  const diff = diffMode ? changedFiles({ base: args.base, roots }) : undefined;
  const allSkillDirs = listSkills(roots);
  const skillDirs = selectSkills({ args, roots, all: allSkillDirs, diff });
  const context = { skills: skillNames(allSkillDirs) };

  const findings = [];
  for (const dir of skillDirs) {
    const skill = loadSkill(dir);
    for (const rule of rules.values()) {
      if (rule.severity === 'off' || (HARNESSES.includes(rule.prefix) && rule.prefix !== harness)) continue;
      const found = rule.module ? rule.module.check(skill, context) : [];
      for (const f of found) findings.push({ ...f, file: relative(cwd, f.file) || '.', line: f.line ?? 1, rule });
    }
  }

  const groupOf = (rule) => (HARNESSES.includes(rule.prefix) ? 1 : 0);
  findings.sort((a, b) => groupOf(a.rule) - groupOf(b.rule) || a.file.localeCompare(b.file) || a.line - b.line);
  for (const f of findings) {
    console.log(`${f.file}:${f.line}: [${f.rule.id}] ${f.rule.severity}: ${f.message}.${f.rule.fix ? ` Fix: ${f.rule.fix}.` : ''}`);
  }

  const count = (group) => {
    const list = findings.filter((f) => groupOf(f.rule) === group);
    const of = (severity) => list.filter((f) => f.rule.severity === severity).length;
    return `${of('error')} error(s), ${of('warning')} warning(s), ${of('suggestion')} suggestion(s)`;
  };
  console.log(
    [
      `\n${skillDirs.length} skill(s) in ${roots.map((r) => relative(cwd, r) || '.').join(', ')}`,
      `mode ${diffMode ? `diff, base ${diff.base}` : 'full'}`,
      `harness ${harness}`,
      `rules file ${rulesFile ?? 'none'}`,
    ].join(', '),
  );
  console.log(`core: ${count(0)}; harness: ${count(1)}`);
  process.exit(findings.some((f) => f.rule.severity === 'error') ? 1 : 0);
}

// The environment variable that each harness sets for the commands that it runs.
function detectHarness() {
  if (process.env.CLAUDECODE === '1') return 'claude-code';
  if (process.env.CODEX_THREAD_ID) return 'codex';
  return 'none';
}

function parseArgs(argv) {
  const out = { all: false, noRules: false, skills: [], roots: [] };
  const value = (i, flag) => {
    if (argv[i] === undefined || argv[i].startsWith('--')) throw new UsageError(`${flag} needs a value`);
    return argv[i];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') out.all = true;
    else if (a === '--base') out.base = value(++i, a);
    else if (a === '--root') out.roots.push(value(++i, a));
    else if (a === '--rules') out.rules = value(++i, a);
    else if (a === '--no-rules') out.noRules = true;
    else if (a === '--harness') out.harness = value(++i, a);
    else if (a === '--help' || a === '-h') throw new UsageError('see the usage at the top of this file');
    else if (a.startsWith('-')) throw new UsageError(`unknown option ${a}`);
    else out.skills.push(a);
  }
  if (out.all && out.skills.length > 0) throw new UsageError('give --all or skill names, not both');
  if (out.rules && out.noRules) throw new UsageError('give --rules or --no-rules, not both');
  return out;
}

// All rules by name: the built-in rules with their modules, the project rules, and the overrides applied.
async function loadRules(rulesFile) {
  const rules = new Map();
  for (const rule of parseRulesFile(RULES_MD).rules) {
    const prefix = rule.id.split('/')[0];
    const byAgent = rule.section === 'agent rules';
    const modulePath = join(RULE_MODULES, `${rule.id}.mjs`);
    if (!byAgent && !existsSync(modulePath)) throw new Error(`rule ${rule.id} has no module ${relative(cwd, modulePath)}`);
    const module = byAgent ? undefined : await import(pathToFileURL(modulePath).href);
    rules.set(rule.id, { severity: 'warning', ...rule, prefix, module });
  }
  if (!rulesFile) return rules;

  const project = parseRulesFile(rulesFile);
  for (const rule of project.rules) {
    if (rules.has(rule.id)) throw new UsageError(`${rule.where}: rule ${rule.id} has the name of a built-in rule, change it in ## Overrides`);
    rules.set(rule.id, { severity: 'warning', ...rule, prefix: rule.id.split('/')[0] });
  }
  for (const override of project.overrides) {
    const rule = rules.get(override.id);
    if (!rule) throw new UsageError(`${override.where}: no rule ${override.id}`);
    if (override.severity) rule.severity = override.severity;
    if (override.fix) rule.fix = override.fix;
  }
  return rules;
}

function git(gitArgs) {
  return execFileSync('git', gitArgs, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

function refExists(ref) {
  try {
    git(['rev-parse', '--verify', '--quiet', ref]);
    return true;
  } catch {
    return false;
  }
}

// The changed files in the skill roots, working tree against the merge base, and the untracked files.
// The -z option gives the paths without quotes, independent of the git config of the user.
function changedFiles({ base, roots }) {
  const ref = base ?? ['origin/HEAD', 'origin/main', 'origin/master', 'main', 'master'].find(refExists);
  if (!ref || !refExists(ref)) throw new UsageError(`no base ref for diff mode${base ? ` (${base})` : ''}, give --base <ref>`);
  const mergeBase = git(['merge-base', ref, 'HEAD']).trim();
  const top = git(['rev-parse', '--show-toplevel']).trim();
  const paths = (output) => output.split('\0').filter(Boolean);
  const tracked = paths(git(['diff', '--name-only', '-z', '--no-renames', mergeBase, '--', ...roots])).map((rel) => join(top, rel));
  const untracked = paths(git(['ls-files', '-z', '--others', '--exclude-standard', '--', ...roots])).map((rel) => resolve(rel));
  return { base: `${ref} (${mergeBase.slice(0, 9)})`, files: [...tracked, ...untracked] };
}

function isSkill(dir) {
  return statSync(dir).isDirectory() && readdirSync(dir).some((name) => name.toLowerCase() === 'skill.md');
}

// Each skill once, by its real path, with the path of the first root that has it. A root can link a skill of another root.
function listSkills(roots) {
  const skills = new Map();
  for (const root of roots) {
    for (const dir of readdirSync(root).map((name) => join(root, name))) {
      if (!isSkill(dir)) continue;
      const real = realpathSync(dir);
      if (!skills.has(real)) skills.set(real, dir);
    }
  }
  return [...skills.values()];
}

// The name of each skill, by its real path, so that a skill that two roots link counts once.
function skillNames(dirs) {
  const skills = new Map();
  for (const dir of dirs) {
    const skillFile = join(dir, readdirSync(dir).find((name) => name.toLowerCase() === 'skill.md'));
    const name = parseFrontmatter(readLines(skillFile)).fields.get('name');
    const real = realpathSync(dir);
    if (name?.value) skills.set(real, { dir: real, name: name.value });
  }
  return [...skills.values()];
}

function selectSkills({ args, roots, all, diff }) {
  if (args.all) return all;
  if (args.skills.length > 0) {
    return args.skills.map((s) => {
      const dir = roots.map((root) => join(root, s)).find((d) => existsSync(d) && isSkill(d)) ?? resolve(s);
      if (!existsSync(dir) || !isSkill(dir)) throw new UsageError(`no skill ${s} (no SKILL.md)`);
      return realpathSync(dir);
    });
  }
  return all.filter((dir) => diff.files.some((file) => file.startsWith(dir + '/')));
}
