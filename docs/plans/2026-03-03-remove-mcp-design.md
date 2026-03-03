# Design: Remove MCP Server — Pure Plugin Architecture

**Date**: 2026-03-03
**Status**: Approved

## Problem

The Ouroboros MCP server (`src/ouroboros/`) adds significant complexity and security risk:

- **Supply chain risk**: `uvx --from ouroboros-ai` pulls 22+ PyPI dependencies at runtime with no version pinning
- **Circular LLM calls**: MCP server's `ClaudeCodeAdapter` calls Claude Code CLI as a subprocess — the same Claude Code that invoked the MCP tool
- **Heavy prerequisites**: Python 3.14+, uvx, MCP registration
- **Undisclosed costs**: Additional LLM calls via user's API key/Max Plan without clear documentation

## Decision

Remove the entire Python MCP server (`src/`) and replace with:
- **Skills** (SKILL.md) for workflow orchestration
- **Bun scripts** (TypeScript) for deterministic computation and state persistence
- **Agent tool** (fork) for parallel LLM operations

## Architecture

### Before

```
User ↔ Claude Code ─MCP─→ Python MCP Server ─SDK─→ Claude Code CLI
                                   │
                              PyPI (22+ deps)
                              Python 3.14+
                              SQLite
```

### After

```
User ↔ Claude Code
          ├── Skills (SKILL.md)        ← Workflow orchestration
          ├── Agent tool (fork)        ← Parallel LLM tasks
          └── Bash: bun scripts/*.ts   ← Deterministic computation + state
```

## What Gets Deleted

```
src/                        ← Entire Python MCP server
pyproject.toml              ← Python build config
uv.lock                     ← Python dependency lock
.claude-plugin/.mcp.json    ← MCP server reference
plugin.json: "mcpServers"   ← MCP field removal
```

## New Files

```
scripts/
  store.ts          ← JSON state store (~/.ouroboros/data/)
  drift.ts          ← Jaccard similarity + drift calculation
  validate.ts       ← Seed YAML parsing/validation
  ambiguity.ts      ← Weighted scoring, threshold checks
  drift-monitor.ts  ← Replaces drift-monitor.mjs
  keyword-detector.ts ← Replaces keyword-detector.mjs
  session-start.ts  ← Replaces session-start.mjs
```

## MCP Tool → Skill Mapping

| MCP Tool | Replacement | Notes |
|----------|------------|-------|
| `ouroboros_interview` | Skill direct | Path B fallback already works. Add `bun scripts/store.ts` for session persistence |
| `ouroboros_generate_seed` | Skill direct | seed-architect agent generates, `bun scripts/validate.ts` validates |
| `ouroboros_execute_seed` | Skill + Agent tool | Parse seed, delegate execution via Agent tool |
| `ouroboros_evaluate` | Agent tool (fork) | Fork 3 evaluators in parallel via Agent tool |
| `ouroboros_measure_drift` | `bun scripts/drift.ts` | Pure computation, no LLM needed |
| `ouroboros_session_status` | `bun scripts/store.ts status` | JSON file lookup |
| `ouroboros_query_events` | `bun scripts/store.ts events` | JSON event log query |
| `ouroboros_lateral_think` | Skill direct | Agent-based persona fallback |
| `ouroboros_evolve_step` | Skill + Agent tool | wonder/reflect via Agent, per-generation JSON snapshots |
| `ouroboros_evolve_rewind` | `bun scripts/store.ts rewind` | Restore from generation snapshot |
| `ouroboros_lineage_status` | `bun scripts/store.ts lineage` | JSON query |
| `ouroboros_ac_dashboard` | `bun scripts/store.ts ac-dashboard` | AC pass/fail aggregation from JSON |

## State Storage

```
~/.ouroboros/
  prefs.json
  data/
    interviews/
      {session_id}.json          ← Interview state (questions, answers, ambiguity)
    seeds/
      {seed_id}.yaml             ← Generated seed specs
    executions/
      {execution_id}.json        ← Execution results
    lineages/
      {lineage_id}/
        meta.json                ← Current generation, convergence status
        gen-001.json             ← Generation 1 snapshot (seed + eval)
        gen-002.json             ← Generation 2 snapshot
        events.jsonl             ← Append-only event log
```

## Agent Tool Usage Pattern

Example: Evaluation Pipeline

```
Skill: evaluate/SKILL.md

1. bun scripts/store.ts load-seed {session_id}     ← Load seed
2. Stage 1 (Mechanical): Run lint/test via Bash     ← No LLM needed
3. Stage 2 (Semantic): Agent tool fork evaluator    ← Single agent
4. Stage 3 (Consensus): 3x Agent tool parallel fork ← 3 agents vote
5. bun scripts/store.ts save-eval {session_id}      ← Persist result
```

## Hooks Migration

```json
{
  "hooks": {
    "SessionStart": [{
      "matcher": "*",
      "hooks": [{
        "type": "command",
        "command": "bun \"${CLAUDE_PLUGIN_ROOT}/scripts/session-start.ts\"",
        "timeout": 5
      }]
    }],
    "UserPromptSubmit": [{
      "matcher": "*",
      "hooks": [{
        "type": "command",
        "command": "bun \"${CLAUDE_PLUGIN_ROOT}/scripts/keyword-detector.ts\"",
        "timeout": 5
      }]
    }],
    "PostToolUse": [{
      "matcher": "Write|Edit",
      "hooks": [{
        "type": "command",
        "command": "bun \"${CLAUDE_PLUGIN_ROOT}/scripts/drift-monitor.ts\"",
        "timeout": 3
      }]
    }]
  }
}
```

## Setup Simplification

### Before
1. Check Python 3.14+
2. Install uvx
3. Register MCP server in ~/.claude/mcp.json
4. Set ANTHROPIC_API_KEY
5. CLAUDE.md integration

### After
1. Check bun (`bun --version`)
2. Create ~/.ouroboros/ directory
3. CLAUDE.md integration (optional)

## Security Improvements

| Aspect | Before (MCP) | After (Plugin) |
|--------|-------------|----------------|
| Source verification | PyPI upload trust | Git commit SHA pinned |
| Dependencies | 22+ packages + transitive | 0 (bun built-ins only) |
| Execution | Independent process (unrestricted) | Hook sandbox (timeout-limited) |
| Network | Free access | Script-controlled |
| Updates | Automatic (risky) | Explicit (safe) |
| API key exposure | Required in env vars | Not needed |

## Migration Strategy

Phase 1: Core functionality (interview, seed, evaluate)
Phase 2: Evolution loop (evolve, rewind, lineage)
Phase 3: Cleanup (remove src/, pyproject.toml, update docs)
