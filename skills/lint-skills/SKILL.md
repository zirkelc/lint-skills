---
name: lint-skills
description: Checks the SKILL.md and the reference files of Agent Skills against the official authoring rules of the Agent Skills specification, of Anthropic and of the harness that runs the check, and against the optional rules of the project. Reports each finding with a proposed fix. Use after you create or change a skill, or to check all skills of a project for consistency.
argument-hint: "[--all | <skill name>...] [--base <ref>] [--root <dir>] [--rules <file> | --no-rules] [--harness claude-code|codex|none]"
compatibility: Requires Node.js 20.1 or later and git.
---

# Lint skills

Checks skills in two passes: a script for the rules that a machine can check, and your judgment for the rest. The script rules are deterministic, and the agent rules are not. [RULES.md](RULES.md) has the rules, each with a severity, a fix and its official source. The severities are `error`, `warning`, `suggestion` and `off`. The rules come in three groups:

- **Core:** the rules of the Agent Skills specification and of Anthropic, for each agent.
- **Harness:** the rules of the agent that runs the check, for example Claude Code or Codex. They apply only in that harness.
- **Project:** the rules of a project rules file, if the project has one. You check them in step 2. See [Project rules](#project-rules).

## Rules

- **Report, do not fix.** Change a skill only after the developer picks the fixes.
- **Give the fix.** Each finding has the exact new text, or the reason why there is none.

## Modes

| Arguments | Skills |
|---|---|
| none (diff mode) | the skills with changes since the merge base with `--base`. Uncommitted and untracked files count as changes. The default base is the first of `origin/HEAD`, `origin/main`, `origin/master`, `main` and `master` that exists |
| `--all` (full mode) | all skills |
| `<skill name>...` | the named skills |

The mode selects the skills. Each rule applies to all files of each selected skill. The script looks for skills in each of `.claude/skills` and `.agents/skills` that exists, and counts a symlinked directory once. `--root <dir>` replaces these directories. You can give it more than once.

## Workflow

### 1. Run the script

Run the script with Node from the root of the repository. `<skill directory>` is the directory of this SKILL.md.

```bash
node <skill directory>/scripts/check.mjs <arguments>
```

- **Harness:** the script finds Claude Code from the environment variable `CLAUDECODE=1`, and Codex from `CODEX_THREAD_ID`. In another agent it applies no harness rules. If you know your harness and the script does not, give `--harness`.
- **Project rules:** the script uses the first file it finds: `skill-rules.md` in the root of the repository, then `.agents/skill-rules.md`, then `.claude/skill-rules.md`. `--rules <file>` gives another file, and `--no-rules` uses none.
- **Output:** one line for each finding, `<file>:<line>: [<rule>] <severity>: <message>. Fix: <fix>`. A rule with the severity `off` gives no finding. Then a line with the skill directories, the mode, the merge base in diff mode, the harness and the rules file, and a line with the counts for the core and harness rules.
- **Exit code:** 1 when there is an error, 2 when the script could not run, else 0. Warnings and suggestions give 0. For exit code 2, report the message and stop. When the script finds 0 skills, say so and stop.

**Done when:** you have the output, and its last two lines.

### 2. Apply the agent rules

Read the agent rules in [RULES.md](RULES.md) and all rules of the project rules file that the script used. Use the severity of each rule after the overrides of the project rules file, and skip a rule with the severity `off`. Skip an agent rule whose prefix is the name of a harness other than the harness in the output of step 1. Apply each rule to each file of each selected skill.

When more than 3 skills are selected and you can start sub-agents, give each sub-agent a group of up to 5 skills. Give it the paths of the skills, of RULES.md and of the project rules file, and the harness. Give it only these facts, not your view of the skills. It returns its findings in the format of step 3.

**Done when:** you applied each agent rule and each project rule to each file of the selected skills.

### 3. Report

Write the report in the format of the template [templates/report.md](templates/report.md), with the findings of the script and of step 2:

- **Number each finding** in one sequence through the whole report, so that the developer can pick fixes by number.
- **One section for each skill with findings**, with one table row for each finding. The skills with the most errors come first. In each table, put the errors first, then the warnings, then the suggestions. In each severity, put the core rules first, then the harness rules, then the project rules.
- **Fix:** start from the fix of the rule, and give the exact new text, or "none:" and the reason. A suggestion changes another file, so its fix starts with that file and its section.
- **Same suggestion for several skills:** give it in full in the first row, and write "same as [n]" in the other rows.
- **Then** the skills without findings, the count of findings for each rule, and the next steps of the template. The next steps tell the developer that a rule can be turned off or changed for the project.

With 30 findings or fewer, give the report in the chat. With more, write it to a file in a temporary directory, not in the repository, because a finding can quote data that you must not commit. In the chat, give the errors, the count for each rule and the path of the file.

**Done when:** each finding has a fix, and the report is in the chat or in the file.

### 4. Fix what the developer picks

1. Apply only the fixes that the developer picks.
2. When the developer names a rule to turn off or to change, add an override for it to `## Overrides` of the project rules file. When the project has no rules file, copy the template `templates/skill-rules.md` to `skill-rules.md` in the root of the repository, and remove its example sources, rules and overrides first.
3. Run the script again with the same arguments.

**Done when:** the script shows no finding for a fix that the developer picked or for a rule that the developer turned off, and no new finding that the changes caused.

## Project rules

A project rules file has the same structure as [RULES.md](RULES.md). To start one, copy the template `templates/skill-rules.md` of this skill to `skill-rules.md` in the root of the repository, in `.agents/` or in `.claude/`. It has three sections:

- **`## Sources`:** one line `- **<name>:** <where>` for each source that the rules cite, for example the instructions file of the project, `CLAUDE.md` or `AGENTS.md`.
- **`## Rules`:** one `### <prefix>/<name>` heading for each rule, in lowercase, for example with the project name as the prefix. Under the heading come the fields and then the text of the rule, which the agent applies in step 2.
- **`## Overrides`:** one `### <rule>` heading for each rule to change, of the core, the harness, the agent or the project, with the fields `Severity` or `Fix`. Use it, for example, to turn off a rule that the project does not follow yet.

The fields of a rule:

- **Severity:** `error`, `warning`, `suggestion` or `off`. The default is `warning`. A suggestion is for a change in another file, for example the instructions file of the project, and never changes the exit code.
- **Source:** the names of its sources from `## Sources`, with a section in parentheses, for example `Instructions (Writing)`.
- **Fix:** one sentence that says how to correct a finding. The script prints it with each finding.

The script stops with exit code 2 when the file has an error, so that a typo does not turn a rule off without a message. These are the errors:

- A rule heading that is not `### <prefix>/<name>` in lowercase.
- A rule name that exists two times, or that is the name of a built-in rule.
- An unknown field.
- A severity that is not valid.
- A source that is not in `## Sources`.
- An override for a rule that does not exist.

When the instructions file of the project already has a rule, keep the rule there, and let the project rule cite the instructions file as its source.
