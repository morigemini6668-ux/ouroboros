# Contributing to Ouroboros

Thank you for your interest in contributing to Ouroboros! This guide covers everything you need to get started.

## Table of Contents

- [Quick Setup](#quick-setup)
- [Development Workflow](#development-workflow)
- [Ways to Contribute](#ways-to-contribute)
- [Development Environment](#development-environment)
- [Code Style Guide](#code-style-guide)
- [Commit Message Convention](#commit-message-convention)
- [Project Structure](#project-structure)
- [Key Patterns](#key-patterns)
- [Contributor Docs](#contributor-docs)
- [Code of Conduct](#code-of-conduct)

---

## Quick Setup

```bash
# Clone and install
git clone https://github.com/Q00/ouroboros
cd ouroboros
bun install

# Verify
bun test
```

**Requirements**: [Bun](https://bun.sh/) 1.0+, [Claude Code](https://docs.anthropic.com/en/docs/claude-code)

---

## Development Workflow

### 1. Find or Create an Issue

- Check [GitHub Issues](https://github.com/Q00/ouroboros/issues) for open tasks
- For new features, open an issue first to discuss the approach
- Label your issue with appropriate tags: `bug`, `enhancement`, `documentation`, etc.

### 2. Branch

```bash
git checkout -b feat/your-feature   # for new features
git checkout -b fix/your-bugfix     # for bug fixes
git checkout -b docs/your-changes   # for documentation
```

### 3. Code

- Follow the project structure (see [Architecture for Contributors](./docs/contributing/architecture-overview.md))
- Skills go in `skills/`, agents in `agents/`, hooks in `hooks/`, scripts in `scripts/`
- Write tests alongside your code

### 4. Test

```bash
# Run all tests
bun test

# Specific test file
bun test scripts/store.test.ts
```

See [Testing Guide](./docs/contributing/testing-guide.md) for more details.

### 5. Lint and Format

```bash
# Type check TypeScript
bunx tsc --noEmit
```

### 6. Submit PR

- Write a clear PR description explaining **what** and **why**
- Reference the related issue (e.g., `Closes #123`)
- Ensure all tests pass and linting is clean
- Wait for code review and address feedback

---

## Ways to Contribute

### Bug Reports

Found a bug? Please open an issue with:

1. **Clear title**: Summarize the bug
2. **Description**: Steps to reproduce, expected vs actual behavior
3. **Environment**: Bun version, Claude Code version, OS
4. **Logs**: Relevant error messages or stack traces

```markdown
## Bug Description
[What went wrong]

## Steps to Reproduce
1. Run `ooo interview "test"`
2. Enter X when prompted
3. Observe error

## Expected Behavior
[What should happen]

## Environment
- Bun: 1.x.x
- Claude Code: latest
- OS: macOS 15.2

## Logs
```
[paste error output]
```
```

### Feature Proposals

Have an idea? Open an issue with:

1. **Problem statement**: What problem does this solve?
2. **Proposed solution**: How should it work?
3. **Alternatives considered**: What other approaches did you think about?
4. **Scope**: Is this a breaking change? Can it be incremental?

### Pull Requests

When submitting a PR:

1. **Small, focused changes**: One logical change per PR
2. **Tests included**: New features need tests
3. **Docs updated**: Update relevant documentation
4. **Clean history**: Squash commits before submitting if needed

### Documentation

Help improve docs by:

- Fixing typos and unclear explanations
- Adding examples to existing features
- Translating documentation (if you speak multiple languages)
- Creating tutorials or guides

### Code Review

Review open PRs to:

- Catch bugs before merge
- Suggest improvements
- Learn the codebase

---

## Development Environment

### Environment Setup

```bash
# Clone and install dependencies
git clone https://github.com/Q00/ouroboros
cd ouroboros
bun install
```

### Running Tests

```bash
# All tests
bun test

# Specific test file
bun test scripts/store.test.ts
bun test scripts/drift.test.ts
bun test scripts/validate.test.ts
```

### Plugin Development

```bash
# Install as local plugin for testing
claude plugin install .

# Test skills interactively
ooo help
ooo interview "test project"
```

---

## Code Style Guide

### Formatting

- **Line length**: 100 characters
- **Quotes**: Double quotes for strings
- **Indentation**: 2 spaces for TypeScript, 4 spaces for Markdown
- **Language**: TypeScript for scripts/hooks, Markdown for skills/agents

### Type Checking

```bash
# Type check TypeScript files
bunx tsc --noEmit
```

### Runtime

- **Bun**: 1.0+ for scripts and hooks
- **TypeScript**: Strict mode for all `.ts` files
- Use modern TypeScript features

---

## Commit Message Convention

We follow a simplified semantic commit format:

```
<type>(<scope>): <subject>

[optional body]
```

### Types

| Type | When to Use |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation changes |
| `chore` | Build, tooling, dependency updates |
| `refactor` | Code refactoring (no behavior change) |
| `test` | Test changes |
| `perf` | Performance improvements |

### Scopes

Common scopes: `skills`, `agents`, `hooks`, `scripts`, `plugin`, `docs`

### Examples

```bash
# Feature
git commit -m "feat(evaluation): add consensus trigger for seed drift > 0.3"

# Bug fix
git commit -m "fix(tui): resolve crash when AC tree is empty"

# Docs
git commit -m "docs: update CLI reference with new flags"

# Refactor
git commit -m "refactor(orchestrator): extract parallel execution to separate module"
```

### Body (Optional)

For complex changes, add a body explaining the **why**:

```bash
git commit -m "feat(evaluation): add stage 3 consensus trigger

This enables multi-model voting when:
- Seed is modified during execution
- Ontology evolves significantly
- Drift score exceeds 0.3

Closes #42"
```

---

## Project Structure

```
.claude-plugin/       # Claude Code plugin definitions
  plugin.json         # Plugin metadata and version
  skills/             # Workflow skill definitions (SKILL.md per command)
  agents/             # Specialized thinking agent prompts
  hooks/              # Pre/post tool hooks (TypeScript)

scripts/              # Runtime utilities (Bun/TypeScript)
  store.ts            # JSON state store for session/seed data
  drift.ts            # Drift calculation engine
  validate.ts         # Seed YAML validation

docs/                 # Documentation
```

---

## Key Patterns

### Skills

Each `ooo` command maps to a skill directory containing a `SKILL.md` file with instructions for Claude Code to follow. Skills orchestrate agents, tools, and scripts.

### Agents

Agents are Markdown files defining a persona's role, thinking style, and constraints. They are loaded on-demand by skills.

### Hooks (TypeScript)

Pre/post tool hooks intercept Claude Code tool calls for state tracking and validation. Written in TypeScript, executed by Bun.

### Scripts (TypeScript)

Runtime utilities for state management, drift calculation, and seed validation. Written in TypeScript, executed by Bun.

---

## Contributor Docs

- [Architecture Overview](./docs/contributing/architecture-overview.md) - How the system fits together
- [Testing Guide](./docs/contributing/testing-guide.md) - How to write and run tests
- [Key Patterns](./docs/contributing/key-patterns.md) - Core patterns with code examples

---

## Getting Help

- **GitHub Issues**: [Report bugs or request features](https://github.com/Q00/ouroboros/issues)
- **GitHub Discussions**: [Ask questions or share ideas](https://github.com/Q00/ouroboros/discussions)

---

## Code of Conduct

### Our Pledge

We pledge to make participation in our community a harassment-free experience for everyone, regardless of age, body size, disability, ethnicity, gender identity and expression, level of experience, nationality, personal appearance, race, religion, or sexual identity and orientation.

### Our Standards

**Positive behavior includes**:
- Being respectful and inclusive
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

**Unacceptable behavior includes**:
- Harassment, trolling, or derogatory comments
- Personal or political attacks
- Public or private harassment
- Publishing private information without permission
- Any other conduct which could reasonably be considered inappropriate

### Enforcement

Project maintainers may remove, edit, or reject comments, commits, code, wiki edits, issues, and other contributions that are not aligned with this Code of Conduct.

**Contact**: For any questions or concerns, please open a GitHub issue with the `conduct` label.

---

## License

By contributing to Ouroboros, you agree that your contributions will be licensed under the [MIT License](LICENSE).
