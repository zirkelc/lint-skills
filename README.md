<div align="center">
  <h1>/lint-skills</h1>
  <p>An Agent Skill that checks Agent Skills against the official authoring rules and the rules of your project, and proposes a fix for each finding.</p>
</div>

## What it does

A skill is the only instruction that an agent gets for a task. A skill that the agent does not load, or that it reads in a different way on each run, makes the agent fail without an error. `/lint-skills` checks the skills of a repository for these problems before an agent uses them.

The check has two passes:

1. **A script** checks the rules that a machine can check: the frontmatter, the size of the body, the links and anchors, and the files that SKILL.md references. **The script rules are deterministic.** The same files give the same findings on each run. The script has no dependencies and runs in less than a second.
2. **The agent** checks the rules that need judgment: a clear description, one term for each concept, one default, numbered steps, scripts that handle their errors. **The agent rules are not deterministic.** Two runs can give different findings, so read each finding as a proposal.

The rules come in three groups:

| Group | Rules from | Applies |
|---|---|---|
| Core | The [Agent Skills specification](https://agentskills.io/specification) and the [Anthropic best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) | In each agent |
| Harness | The agent that runs the check, for example [Claude Code](https://code.claude.com/docs/en/skills) or [Codex](https://developers.openai.com/codex/skills) | Only in that agent |
| Project | Your `skill-rules.md` file, if you have one | In your project |

The agent then writes one report with one row for each finding, and a proposed fix for each row. It changes a skill only after you pick the fixes by number. You can also tell it to turn off a rule or to change it for your project. A section of the report looks like this:

**deploy** (1 error, 2 warnings, 0 suggestions)

| # | Severity | Rule | Where | Finding | Fix |
|---|---|---|---|---|---|
| 1 | error | links/resolve | SKILL.md:42 | The link target `reference/rollback.md` does not exist. | Change the target to `reference/rollbacks.md`. |
| 2 | warning | body/max-tokens | SKILL.md:1 | The body has about 6745 tokens, keep it under 5000. | Move the "Environments" section to `reference/environments.md`, and link it from SKILL.md. |
| 3 | warning | agent/one-term | SKILL.md:57 | "release" and "deployment" name the same thing. | Write "deployment" in all places. |

The skill works with the skills in `.claude/skills` and `.agents/skills`, and with an instructions file named `CLAUDE.md` or `AGENTS.md`.

## Install

The script needs Node.js 20.1 or later and git.

```sh
npx skills add zirkelc/lint-skills
```

Or copy `skills/lint-skills` into `.claude/skills` or `.agents/skills` of your repository, or into `~/.claude/skills` to use it in all your projects.

Add this line to your instructions file, so that the agent runs the check after each change to a skill:

```markdown
**After you create or change a skill, call /lint-skills.**
```

In Claude Code, the agent calls a skill with the Skill tool. Name the tool in the line:

```markdown
**After you create or change a skill, call /lint-skills with the Skill tool.**
```

## Usage

Ask the agent to lint your skills, or call the skill:

| Command | Checks |
|---|---|
| `/lint-skills` | The skills with changes since the merge base with the default branch. Uncommitted and untracked files count as changes |
| `/lint-skills --all` | All skills |
| `/lint-skills <name>...` | The named skills, for example `/lint-skills deploy release` |

Options:

| Option | Effect |
|---|---|
| `--base <ref>` | The base of the diff. Default: the first of `origin/HEAD`, `origin/main`, `origin/master`, `main` and `master` that exists |
| `--root <dir>` | A skills directory to check instead of `.claude/skills` and `.agents/skills`. Give it once or more |
| `--rules <file>` | The project rules file. Default: the first of `skill-rules.md`, `.agents/skill-rules.md` and `.claude/skill-rules.md` |
| `--no-rules` | Use no project rules |
| `--harness claude-code\|codex\|none` | The harness. Default: `claude-code` when `CLAUDECODE=1` is set, `codex` when `CODEX_THREAD_ID` is set, else `none` |

## Rules

Each rule has a severity, a source and a fix. [RULES.md](skills/lint-skills/RULES.md) has the full text and the fix of each rule.

| Severity | Meaning |
|---|---|
| `error` | The source says "must", or the agent cannot load the file |
| `warning` | The source says "should" |
| `suggestion` | The skill is correct, but a change in another file makes the instructions better |
| `off` | The rule gives no finding |

| Checked by | Result |
|---|---|
| script | Deterministic. The same files give the same findings on each run |
| agent | Not deterministic. The agent uses judgment, so two runs can give different findings |

The Source column uses the names in [Sources](#sources).

### Core

The rules of the spec and of Anthropic. They apply in each agent. The script checks the rules that a machine can check, and the agent checks the rules that need judgment.

| Rule | Severity | Checked by | Source | Checks |
|---|---|---|---|---|
| `files/skill-md` | error | script | Spec | The name of the skill file is `SKILL.md` |
| `frontmatter/present` | error | script | Spec, Claude Code | SKILL.md starts with a YAML frontmatter block |
| `frontmatter/name` | error | script | Spec, Anthropic | `name` has 1 to 64 characters of `a-z`, `0-9` and `-`, and matches the directory name |
| `frontmatter/description` | error | script | Spec, Anthropic | `description` has 1 to 1024 characters and no XML tags |
| `frontmatter/compatibility` | error | script | Spec | `compatibility`, if it exists, has 1 to 500 characters |
| `frontmatter/unique-name` | warning | script | Codex, pi | No two skills in the skill directories have the same `name` |
| `frontmatter/known-keys` | warning | script | Spec, Claude Code | Each key is a key of the spec or of a known harness |
| `body/max-lines` | warning | script | Spec, Anthropic | The body has fewer than 500 lines |
| `body/max-tokens` | warning | script | Spec | The body has fewer than about 5,000 tokens |
| `links/resolve` | error | script | Spec | Each relative link and each anchor resolves |
| `links/one-level-deep` | warning | script | Spec, Anthropic | SKILL.md links each reference file directly |
| `links/forward-slashes` | warning | script | Anthropic | Link targets use forward slashes |
| `files/referenced` | warning | script | Anthropic, Claude Code | SKILL.md references each Markdown file of the skill |
| `files/table-of-contents` | warning | script | Anthropic | A reference file with more than 100 lines starts with a table of contents |
| `agent/description` | warning | agent | Spec, Anthropic, Claude Code | The description says what the skill does and when to use it, in the third person |
| `agent/concise` | warning | agent | Anthropic | The skill adds only what the model does not know |
| `agent/one-term` | warning | agent | Anthropic | One word for one thing in the whole skill |
| `agent/no-dates` | warning | agent | Anthropic | The skill does not depend on a date |
| `agent/freedom` | warning | agent | Anthropic | Strict steps for fragile tasks, free text for open tasks |
| `agent/one-default` | warning | agent | Anthropic | One default when there are several ways |
| `agent/steps` | warning | agent | Anthropic | A multi-step task has numbered steps with a completion check |
| `agent/tools` | warning | agent | Spec, Anthropic | The skill says whether the agent runs a script or reads it |
| `agent/scripts` | warning | agent | Anthropic | A script handles its errors and explains its constants |
| `agent/instructions-file` | suggestion | agent | Claude Code memory | A rule that applies to all work in the project goes into `CLAUDE.md` or `AGENTS.md` |

### Harness

The rules of the agent that runs the check. They apply only in that harness. The script finds Claude Code from `CLAUDECODE=1` and Codex from `CODEX_THREAD_ID`, and `--harness` sets the harness.

| Rule | Severity | Checked by | Source | Checks |
|---|---|---|---|---|
| `claude-code/listing-length` | warning | script | Claude Code | `description` and `when_to_use` have 1,536 characters or fewer together, so that the skill listing does not cut them |
| `claude-code/angle-brackets` | warning | script | Claude Code | `description` and `when_to_use` contain no `<` or `>`, which the listing shows as HTML entities |
| `codex/location` | warning | script | Codex | `.agents/skills` contains each skill of `.claude/skills`, because Codex reads only `.agents/skills` |
| `codex/ignored-keys` | suggestion | script | Codex | A frontmatter key that Codex ignores has its effect in `agents/openai.yaml`, for example `policy.allow_implicit_invocation` for `disable-model-invocation` |
| `codex/name-says-task` | warning | agent | Codex | The name says the task, because Codex CLI gives the model only the names of the skills |

### Project

The rules of your project rules file. The agent checks them. See [Project rules](#project-rules).

## Project rules

Add the rules of your project in a file with the same structure as RULES.md. Copy the template [templates/skill-rules.md](skills/lint-skills/templates/skill-rules.md) to `skill-rules.md` in the root of the repository, in `.agents/` or in `.claude/`. A short example:

```markdown
# Project rules for skills

## Sources

- **Instructions:** the instructions file of the project, `CLAUDE.md` or `AGENTS.md`

## Rules

### acme/product-name

- **Severity:** warning
- **Source:** Instructions (Naming)
- **Fix:** Write "AcmeApp".

The product name has one form, so that a search finds each use.

## Overrides

### body/max-tokens

- **Severity:** off
```

The template has an example for each severity, a second source and more overrides.

- **`## Sources`** names each source that a rule cites.
- **`## Rules`** has one `### <prefix>/<name>` heading for each rule, with its fields and its text. The agent applies the text.
- **`## Overrides`** changes the `Severity` or the `Fix` of any rule, built-in or your own.

The fields:

| Field | Meaning |
|---|---|
| `Severity` | `error`, `warning`, `suggestion` or `off`. Default: `warning` |
| `Source` | A name from `## Sources`, with a section in parentheses |
| `Fix` | One sentence that says how to correct a finding. The script prints it with each finding |

The script stops with exit code 2 when the file has an error, so that a typo does not turn a rule off without a message. These are the errors:

- A rule heading that is not `### <prefix>/<name>` in lowercase.
- A rule name that exists two times, or that is the name of a built-in rule.
- An unknown field.
- A severity that is not valid.
- A source that is not in `## Sources`.
- An override for a rule that does not exist.

## Development

```text
skills/lint-skills/
├── SKILL.md                  the workflow: script, agent rules, report, fixes
├── RULES.md                  the built-in rules with their severity, source and fix
├── templates/
│   ├── skill-rules.md        template for the project rules
│   └── report.md             template for the report
└── scripts/
    ├── check.mjs             runs the script rules
    ├── lib/                  Markdown, frontmatter, link and rules file parsing
    └── rules/                one module for each script rule, for example links/resolve.mjs
```

To add a script rule:

1. Add the section of the rule to RULES.md, with its `Severity`, `Source` and `Fix`.
2. Add the module `scripts/rules/<prefix>/<name>.mjs`. It exports `check(skill, context)` and returns the findings. `context.skills` has the name and the real path of each skill in the skill directories. Each finding has a `file`, a `message` and an optional `line`. The default line is 1.
3. Add the rule to the table of its group in this README.
4. Add a test to `test/check.test.mjs`.
5. Run the checks.

The checks:

```sh
pnpm install
pnpm test
node skills/lint-skills/scripts/check.mjs --all --root skills --no-rules
```

The tests run the script rules on test skills, and compare the rule tables of this README with RULES.md. The script checks the skill itself.

## Sources

- **Spec:** [Agent Skills specification](https://agentskills.io/specification)
- **Anthropic:** [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
- **Claude Code:** [Extend Claude with skills](https://code.claude.com/docs/en/skills)
- **Claude Code memory:** [Claude Code memory](https://code.claude.com/docs/en/memory)
- **Codex:** [Codex skills](https://developers.openai.com/codex/skills)
- **pi:** [pi skills](https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/skills.md)

## License

[MIT](LICENSE)
