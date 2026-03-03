# Remove MCP Server — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace Python MCP server with Bun TypeScript scripts + pure skill orchestration, eliminating PyPI supply chain risk and circular LLM calls.

**Architecture:** Skills (SKILL.md) orchestrate workflows via Claude Code's main conversation. Bun scripts handle deterministic computation (drift, validation) and JSON state persistence. Agent tool forks handle parallel LLM tasks (evaluation consensus).

**Tech Stack:** Bun (TypeScript), Claude Code Plugin SDK (skills/hooks/agents), JSON file storage

---

## Phase 1: Foundation — Bun Scripts

### Task 1: Create `scripts/store.ts` — JSON State Store

**Files:**
- Create: `scripts/store.ts`
- Delete: (none yet)

**Step 1: Write the store module**

```typescript
#!/usr/bin/env bun
/**
 * JSON State Store for Ouroboros
 * Manages persistent state in ~/.ouroboros/data/
 *
 * Usage:
 *   bun scripts/store.ts save-interview <session_id> <json>
 *   bun scripts/store.ts load-interview <session_id>
 *   bun scripts/store.ts save-seed <seed_id> <yaml>
 *   bun scripts/store.ts load-seed <seed_id>
 *   bun scripts/store.ts save-execution <exec_id> <json>
 *   bun scripts/store.ts load-execution <exec_id>
 *   bun scripts/store.ts status <session_id>
 *   bun scripts/store.ts list-interviews
 *   bun scripts/store.ts append-event <lineage_id> <json>
 *   bun scripts/store.ts events <lineage_id>
 *   bun scripts/store.ts save-generation <lineage_id> <gen_num> <json>
 *   bun scripts/store.ts load-generation <lineage_id> <gen_num>
 *   bun scripts/store.ts lineage <lineage_id>
 *   bun scripts/store.ts rewind <lineage_id> <gen_num>
 */

import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync, appendFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const DATA_DIR = join(homedir(), ".ouroboros", "data");
const INTERVIEWS_DIR = join(DATA_DIR, "interviews");
const SEEDS_DIR = join(DATA_DIR, "seeds");
const EXECUTIONS_DIR = join(DATA_DIR, "executions");
const LINEAGES_DIR = join(DATA_DIR, "lineages");

function ensureDir(dir: string) {
  mkdirSync(dir, { recursive: true });
}

function saveJSON(dir: string, id: string, data: string, ext = ".json") {
  ensureDir(dir);
  const path = join(dir, `${id}${ext}`);
  writeFileSync(path, data, "utf-8");
  console.log(JSON.stringify({ ok: true, path }));
}

function loadJSON(dir: string, id: string, ext = ".json") {
  const path = join(dir, `${id}${ext}`);
  if (!existsSync(path)) {
    console.log(JSON.stringify({ ok: false, error: `Not found: ${id}` }));
    process.exit(1);
  }
  console.log(readFileSync(path, "utf-8"));
}

function listFiles(dir: string, ext = ".json") {
  ensureDir(dir);
  const files = readdirSync(dir)
    .filter(f => f.endsWith(ext))
    .map(f => {
      const stat = statSync(join(dir, f));
      return { id: f.replace(ext, ""), modified: stat.mtime.toISOString() };
    })
    .sort((a, b) => b.modified.localeCompare(a.modified));
  console.log(JSON.stringify(files));
}

// Lineage helpers
function appendEvent(lineageId: string, eventJSON: string) {
  const dir = join(LINEAGES_DIR, lineageId);
  ensureDir(dir);
  const path = join(dir, "events.jsonl");
  appendFileSync(path, eventJSON.trim() + "\n", "utf-8");
  console.log(JSON.stringify({ ok: true }));
}

function readEvents(lineageId: string) {
  const path = join(LINEAGES_DIR, lineageId, "events.jsonl");
  if (!existsSync(path)) {
    console.log("[]");
    return;
  }
  const lines = readFileSync(path, "utf-8").trim().split("\n").filter(Boolean);
  console.log("[" + lines.join(",") + "]");
}

function saveGeneration(lineageId: string, genNum: string, data: string) {
  const dir = join(LINEAGES_DIR, lineageId);
  ensureDir(dir);
  const padded = genNum.padStart(3, "0");
  writeFileSync(join(dir, `gen-${padded}.json`), data, "utf-8");

  // Update meta
  const metaPath = join(dir, "meta.json");
  let meta: any = {};
  if (existsSync(metaPath)) {
    meta = JSON.parse(readFileSync(metaPath, "utf-8"));
  }
  meta.current_generation = parseInt(genNum);
  meta.updated_at = new Date().toISOString();
  writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");
  console.log(JSON.stringify({ ok: true, generation: genNum }));
}

function loadGeneration(lineageId: string, genNum: string) {
  const padded = genNum.padStart(3, "0");
  const path = join(LINEAGES_DIR, lineageId, `gen-${padded}.json`);
  if (!existsSync(path)) {
    console.log(JSON.stringify({ ok: false, error: `Generation ${genNum} not found` }));
    process.exit(1);
  }
  console.log(readFileSync(path, "utf-8"));
}

function lineageStatus(lineageId: string) {
  const dir = join(LINEAGES_DIR, lineageId);
  if (!existsSync(dir)) {
    console.log(JSON.stringify({ ok: false, error: `Lineage not found: ${lineageId}` }));
    process.exit(1);
  }
  const metaPath = join(dir, "meta.json");
  const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, "utf-8")) : {};
  const gens = readdirSync(dir).filter(f => f.startsWith("gen-")).length;
  console.log(JSON.stringify({ ...meta, generations_stored: gens }));
}

function rewind(lineageId: string, toGen: string) {
  const dir = join(LINEAGES_DIR, lineageId);
  const metaPath = join(dir, "meta.json");
  if (!existsSync(metaPath)) {
    console.log(JSON.stringify({ ok: false, error: "Lineage not found" }));
    process.exit(1);
  }
  const meta = JSON.parse(readFileSync(metaPath, "utf-8"));
  meta.current_generation = parseInt(toGen);
  meta.rewound_at = new Date().toISOString();
  writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");
  console.log(JSON.stringify({ ok: true, rewound_to: toGen }));
}

// CLI dispatch
const [cmd, ...args] = process.argv.slice(2);

switch (cmd) {
  case "save-interview":    saveJSON(INTERVIEWS_DIR, args[0], args[1]); break;
  case "load-interview":    loadJSON(INTERVIEWS_DIR, args[0]); break;
  case "list-interviews":   listFiles(INTERVIEWS_DIR); break;
  case "save-seed":         saveJSON(SEEDS_DIR, args[0], args[1], ".yaml"); break;
  case "load-seed":         loadJSON(SEEDS_DIR, args[0], ".yaml"); break;
  case "save-execution":    saveJSON(EXECUTIONS_DIR, args[0], args[1]); break;
  case "load-execution":    loadJSON(EXECUTIONS_DIR, args[0]); break;
  case "status":            loadJSON(EXECUTIONS_DIR, args[0]); break;
  case "append-event":      appendEvent(args[0], args[1]); break;
  case "events":            readEvents(args[0]); break;
  case "save-generation":   saveGeneration(args[0], args[1], args[2]); break;
  case "load-generation":   loadGeneration(args[0], args[1]); break;
  case "lineage":           lineageStatus(args[0]); break;
  case "rewind":            rewind(args[0], args[1]); break;
  default:
    console.error(`Unknown command: ${cmd}`);
    console.error("Usage: bun scripts/store.ts <command> [args...]");
    process.exit(1);
}
```

**Step 2: Test it works**

Run: `cd /Users/dalpark/workspace/github/ouroboros && bun scripts/store.ts save-interview test-001 '{"context":"test","rounds":[]}'`
Expected: `{"ok":true,"path":".../.ouroboros/data/interviews/test-001.json"}`

Run: `bun scripts/store.ts load-interview test-001`
Expected: `{"context":"test","rounds":[]}`

Run: `bun scripts/store.ts list-interviews`
Expected: `[{"id":"test-001","modified":"..."}]`

**Step 3: Clean up test data**

Run: `rm -f ~/.ouroboros/data/interviews/test-001.json`

**Step 4: Commit**

```bash
git add scripts/store.ts
git commit -m "feat: add bun-based JSON state store for plugin-only mode"
```

---

### Task 2: Create `scripts/drift.ts` — Drift Calculator

**Files:**
- Create: `scripts/drift.ts`

**Step 1: Write the drift calculator**

```typescript
#!/usr/bin/env bun
/**
 * Drift Calculator for Ouroboros
 * Implements Jaccard-based drift measurement (replaces Python drift.py)
 *
 * Usage:
 *   bun scripts/drift.ts measure <current_output> <seed_goal> [constraint_violations_json] [current_concepts_json] [seed_concepts_json]
 *
 * Output: JSON with goal_drift, constraint_drift, ontology_drift, combined_drift, is_acceptable
 */

// Constants from PRD 13.1
const GOAL_DRIFT_WEIGHT = 0.5;
const CONSTRAINT_DRIFT_WEIGHT = 0.3;
const ONTOLOGY_DRIFT_WEIGHT = 0.2;
const DRIFT_THRESHOLD = 0.3;
const CONSTRAINT_VIOLATION_PENALTY = 0.1;

function tokenize(text: string): Set<string> {
  return new Set(
    text.toLowerCase().split(/\s+/)
      .map(w => w.replace(/[^a-z0-9]/g, ""))
      .filter(Boolean)
  );
}

function jaccardDistance(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  const intersection = new Set([...a].filter(x => b.has(x)));
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 1;
  return 1 - intersection.size / union.size;
}

function calculateGoalDrift(currentOutput: string, seedGoal: string): number {
  if (!currentOutput.trim()) return 1.0;
  const goalWords = tokenize(seedGoal);
  const outputWords = tokenize(currentOutput);
  if (goalWords.size === 0) return 1.0;
  return jaccardDistance(goalWords, outputWords);
}

function calculateConstraintDrift(violations: string[]): number {
  if (violations.length === 0) return 0.0;
  return Math.min(violations.length * CONSTRAINT_VIOLATION_PENALTY, 1.0);
}

function calculateOntologyDrift(currentConcepts: string[], seedConcepts: string[]): number {
  if (currentConcepts.length === 0) return 1.0;
  if (seedConcepts.length === 0) return 0.0;
  const current = new Set(currentConcepts.map(c => c.toLowerCase()));
  const seed = new Set(seedConcepts.map(c => c.toLowerCase()));
  return jaccardDistance(current, seed);
}

// CLI
const [cmd, ...args] = process.argv.slice(2);

if (cmd === "measure") {
  const currentOutput = args[0] || "";
  const seedGoal = args[1] || "";
  const violations: string[] = args[2] ? JSON.parse(args[2]) : [];
  const currentConcepts: string[] = args[3] ? JSON.parse(args[3]) : [];
  const seedConcepts: string[] = args[4] ? JSON.parse(args[4]) : [];

  const goalDrift = calculateGoalDrift(currentOutput, seedGoal);
  const constraintDrift = calculateConstraintDrift(violations);
  const ontologyDrift = calculateOntologyDrift(currentConcepts, seedConcepts);
  const combinedDrift =
    goalDrift * GOAL_DRIFT_WEIGHT +
    constraintDrift * CONSTRAINT_DRIFT_WEIGHT +
    ontologyDrift * ONTOLOGY_DRIFT_WEIGHT;

  console.log(JSON.stringify({
    goal_drift: Math.round(goalDrift * 1000) / 1000,
    constraint_drift: Math.round(constraintDrift * 1000) / 1000,
    ontology_drift: Math.round(ontologyDrift * 1000) / 1000,
    combined_drift: Math.round(combinedDrift * 1000) / 1000,
    is_acceptable: combinedDrift <= DRIFT_THRESHOLD,
    threshold: DRIFT_THRESHOLD,
  }));
} else {
  console.error("Usage: bun scripts/drift.ts measure <current_output> <seed_goal> [violations] [current_concepts] [seed_concepts]");
  process.exit(1);
}
```

**Step 2: Test it works**

Run: `bun scripts/drift.ts measure "CLI task manager with CRUD" "Build a CLI task management tool"`
Expected: JSON output with low goal_drift, is_acceptable: true

Run: `bun scripts/drift.ts measure "REST API server with auth" "Build a CLI task management tool"`
Expected: JSON output with high goal_drift, is_acceptable: false

**Step 3: Commit**

```bash
git add scripts/drift.ts
git commit -m "feat: add bun-based drift calculator (replaces Python drift.py)"
```

---

### Task 3: Create `scripts/validate.ts` — Seed YAML Validator

**Files:**
- Create: `scripts/validate.ts`

**Step 1: Write the validator**

```typescript
#!/usr/bin/env bun
/**
 * Seed YAML Validator for Ouroboros
 * Parses and validates seed specifications
 *
 * Usage:
 *   bun scripts/validate.ts <yaml_content_or_file_path>
 *
 * Output: JSON with parsed seed or validation errors
 */

import { existsSync, readFileSync } from "fs";

// Minimal YAML parser for seed structure (key: value and lists)
// Avoids external dependency. Handles the subset of YAML used by seeds.
function parseSimpleYAML(text: string): Record<string, any> {
  const result: Record<string, any> = {};
  let currentKey = "";
  let currentList: any[] | null = null;

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trimEnd();
    if (!line || line.startsWith("#")) continue;

    // List item
    if (line.match(/^\s+-\s+/)) {
      const value = line.replace(/^\s+-\s+/, "").trim();
      if (currentList !== null) {
        // Try to parse nested object (name: value pairs on same line)
        if (value.includes(":")) {
          const obj: Record<string, string> = {};
          for (const part of value.split(",")) {
            const [k, ...v] = part.split(":");
            if (k && v.length) obj[k.trim()] = v.join(":").trim();
          }
          currentList.push(Object.keys(obj).length > 0 ? obj : value);
        } else {
          currentList.push(value);
        }
      }
      continue;
    }

    // Key: value
    const match = line.match(/^(\w[\w_]*)\s*:\s*(.*)/);
    if (match) {
      const [, key, val] = match;
      if (!val.trim()) {
        // Start of list or nested object
        currentKey = key;
        currentList = [];
        result[key] = currentList;
      } else {
        currentKey = key;
        currentList = null;
        result[key] = val.trim();
      }
    }
  }

  return result;
}

function validate(content: string) {
  const seed = parseSimpleYAML(content);
  const errors: string[] = [];

  if (!seed.goal) errors.push("Missing required field: goal");
  if (!seed.acceptance_criteria) errors.push("Missing required field: acceptance_criteria");
  if (seed.acceptance_criteria && !Array.isArray(seed.acceptance_criteria)) {
    errors.push("acceptance_criteria must be a list");
  }

  if (errors.length > 0) {
    console.log(JSON.stringify({ valid: false, errors }));
    process.exit(1);
  }

  console.log(JSON.stringify({ valid: true, seed }));
}

// CLI
const input = process.argv[2];
if (!input) {
  console.error("Usage: bun scripts/validate.ts <yaml_content_or_file_path>");
  process.exit(1);
}

// Check if input is a file path
if (existsSync(input) && input.endsWith(".yaml")) {
  validate(readFileSync(input, "utf-8"));
} else {
  validate(input);
}
```

**Step 2: Test it works**

Run: `bun scripts/validate.ts "goal: Build a CLI\nacceptance_criteria:\n  - Tasks can be created\n  - Tasks can be listed"`
Expected: `{"valid":true,"seed":{...}}`

Run: `bun scripts/validate.ts "constraints:\n  - Python 3.14+"`
Expected: `{"valid":false,"errors":["Missing required field: goal","Missing required field: acceptance_criteria"]}`

**Step 3: Commit**

```bash
git add scripts/validate.ts
git commit -m "feat: add bun-based seed YAML validator"
```

---

### Task 4: Migrate hooks from .mjs to .ts

**Files:**
- Create: `scripts/session-start.ts`
- Create: `scripts/keyword-detector.ts`
- Create: `scripts/drift-monitor.ts`
- Modify: `hooks/hooks.json`
- Delete: `scripts/session-start.mjs`
- Delete: `scripts/keyword-detector.mjs`
- Delete: `scripts/drift-monitor.mjs`

**Step 1: Port session-start.mjs → session-start.ts**

```typescript
#!/usr/bin/env bun
// Session Start Hook — just logs status
console.log("Success");
```

**Step 2: Port keyword-detector.mjs → keyword-detector.ts**

Copy `scripts/keyword-detector.mjs` content, change `import` syntax if needed. The file already uses ESM imports which bun supports natively. Rename extension to `.ts` and add type annotations where useful.

Key change: Replace `#!/usr/bin/env node` with `#!/usr/bin/env bun`.

**Step 3: Port drift-monitor.mjs → drift-monitor.ts**

Same approach — port to TypeScript, use `bun scripts/drift.ts` for actual drift calculation when an active session has a saved seed.

**Step 4: Update hooks.json**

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

**Step 5: Verify hooks work**

Run: `bun scripts/session-start.ts`
Expected: `Success`

Run: `echo "ooo interview test" | bun scripts/keyword-detector.ts`
Expected: Output containing `skill-suggestion` for interview

Run: `bun scripts/drift-monitor.ts`
Expected: `Success` (no active session)

**Step 6: Delete old .mjs files**

```bash
rm scripts/session-start.mjs scripts/keyword-detector.mjs scripts/drift-monitor.mjs
```

**Step 7: Commit**

```bash
git add scripts/*.ts hooks/hooks.json
git rm scripts/session-start.mjs scripts/keyword-detector.mjs scripts/drift-monitor.mjs
git commit -m "refactor: migrate hooks from Node.js (.mjs) to Bun (.ts)"
```

---

## Phase 2: Rewrite Skills — Remove MCP References

### Task 5: Rewrite `skills/interview/SKILL.md`

**Files:**
- Modify: `skills/interview/SKILL.md`

**Step 1: Remove Path A/B branching, make plugin-only the single path**

The new SKILL.md should:
1. Read `agents/socratic-interviewer.md` and adopt that role
2. Generate a session ID (`intv_` + timestamp)
3. After each Q&A round, save state: `bun "${PLUGIN_ROOT}/scripts/store.ts" save-interview <session_id> '<json>'`
4. Continue until user says "done" or requirements are clear
5. Suggest `ooo seed <session_id>` on completion

Remove all MCP tool references. Remove "Path A" and "Path B" — there's only one path now.

**Step 2: Verify the skill reads correctly**

Read the file to verify format is correct.

**Step 3: Commit**

```bash
git add skills/interview/SKILL.md
git commit -m "refactor: interview skill — remove MCP, add bun state persistence"
```

---

### Task 6: Rewrite `skills/seed/SKILL.md`

**Files:**
- Modify: `skills/seed/SKILL.md`

**Step 1: Remove MCP references, use store.ts for state loading**

The new SKILL.md should:
1. If session_id provided: `bun "${PLUGIN_ROOT}/scripts/store.ts" load-interview <session_id>` to load interview state
2. If no session_id: Use conversation history
3. Read `agents/seed-architect.md` and adopt that role
4. Generate Seed YAML
5. Validate: `bun "${PLUGIN_ROOT}/scripts/validate.ts" <yaml>`
6. Save: `bun "${PLUGIN_ROOT}/scripts/store.ts" save-seed <seed_id> '<yaml>'`
7. Present to user

**Step 2: Commit**

```bash
git add skills/seed/SKILL.md
git commit -m "refactor: seed skill — remove MCP, use bun validator and state store"
```

---

### Task 7: Rewrite `skills/evaluate/SKILL.md`

**Files:**
- Modify: `skills/evaluate/SKILL.md`

**Step 1: Replace MCP tool calls with Agent tool pattern**

The new SKILL.md should:
1. Gather the artifact to evaluate (file or conversation output)
2. Load the seed if session_id provided: `bun "${PLUGIN_ROOT}/scripts/store.ts" load-seed <seed_id>`
3. **Stage 1 (Mechanical)**: Run lint/test via Bash directly — no LLM needed
4. **Stage 2 (Semantic)**: Use Agent tool to fork an evaluator subagent that reads the seed and artifact, then returns structured evaluation
5. **Stage 3 (Consensus, optional)**: Fork 3 Agent tool evaluators in parallel, collect votes, determine majority
6. Measure drift: `bun "${PLUGIN_ROOT}/scripts/drift.ts" measure <output> <goal>`
7. Save results: `bun "${PLUGIN_ROOT}/scripts/store.ts" save-execution <exec_id> '<json>'`
8. Present results

**Step 2: Commit**

```bash
git add skills/evaluate/SKILL.md
git commit -m "refactor: evaluate skill — replace MCP with Agent tool + bun scripts"
```

---

### Task 8: Rewrite `skills/run/SKILL.md`

**Files:**
- Modify: `skills/run/SKILL.md`

**Step 1: Replace MCP execution with direct Agent tool delegation**

The new SKILL.md should:
1. Load/validate seed
2. Generate execution_id
3. Use Agent tool to fork a general-purpose subagent that implements the seed spec
4. Track progress in conversation
5. Save execution result via store.ts
6. Suggest `ooo evaluate` on completion

Remove the "Fallback (No MCP Server)" section — plugin-only is now the only mode.

**Step 2: Commit**

```bash
git add skills/run/SKILL.md
git commit -m "refactor: run skill — replace MCP orchestrator with Agent tool"
```

---

### Task 9: Rewrite `skills/status/SKILL.md`

**Files:**
- Modify: `skills/status/SKILL.md`

**Step 1: Replace MCP with bun scripts**

The new SKILL.md should:
1. Load session state: `bun "${PLUGIN_ROOT}/scripts/store.ts" status <session_id>`
2. If drift requested: `bun "${PLUGIN_ROOT}/scripts/drift.ts" measure <output> <goal>`
3. Present results with the same threshold table

Remove MCP fallback section.

**Step 2: Commit**

```bash
git add skills/status/SKILL.md
git commit -m "refactor: status skill — replace MCP with bun drift calculator"
```

---

### Task 10: Rewrite `skills/unstuck/SKILL.md`

**Files:**
- Modify: `skills/unstuck/SKILL.md`

**Step 1: Remove MCP lateral_think call, use agent fallback as primary**

The current fallback already delegates to agent personas. Make this the only path. Remove MCP references.

**Step 2: Commit**

```bash
git add skills/unstuck/SKILL.md
git commit -m "refactor: unstuck skill — remove MCP, agents-only"
```

---

### Task 11: Rewrite `skills/evolve/SKILL.md`

**Files:**
- Modify: `skills/evolve/SKILL.md`

**Step 1: Replace MCP evolve_step with skill orchestration + bun scripts**

The new SKILL.md should:
1. **Start**: Run interview → seed → execute → evaluate (via other skills)
2. **Save generation**: `bun "${PLUGIN_ROOT}/scripts/store.ts" save-generation <lineage_id> <gen> '<json>'`
3. **Wonder**: Fork Agent tool — "What do we still not know?" based on eval results
4. **Reflect**: Fork Agent tool — "How should the ontology evolve?" to propose mutations
5. **Next seed**: Apply mutations, validate, save
6. **Convergence check**: `bun "${PLUGIN_ROOT}/scripts/drift.ts" measure` to compare consecutive ontologies
7. **Repeat** or stop at convergence/max generations
8. **Status**: `bun "${PLUGIN_ROOT}/scripts/store.ts" lineage <lineage_id>`
9. **Rewind**: `bun "${PLUGIN_ROOT}/scripts/store.ts" rewind <lineage_id> <gen>`

**Step 2: Commit**

```bash
git add skills/evolve/SKILL.md
git commit -m "refactor: evolve skill — replace MCP with Agent tool + bun state management"
```

---

### Task 12: Rewrite `skills/setup/SKILL.md`

**Files:**
- Modify: `skills/setup/SKILL.md`

**Step 1: Simplify to bun-only setup**

Remove:
- Python 3.14 detection
- uvx detection
- MCP server registration (Step 2)
- ANTHROPIC_API_KEY references

Add:
- bun detection: `bun --version`
- If missing: `curl -fsSL https://bun.sh/install | bash`
- Create `~/.ouroboros/` directory
- Verify scripts run: `bun "${PLUGIN_ROOT}/scripts/store.ts" list-interviews`

Keep:
- CLAUDE.md integration (optional)
- GitHub star prompt
- Welcome flow

**Step 2: Commit**

```bash
git add skills/setup/SKILL.md
git commit -m "refactor: setup skill — simplify to bun-only, remove MCP/Python requirements"
```

---

## Phase 3: Cleanup — Delete Python Code

### Task 13: Remove Python MCP server and build files

**Files:**
- Delete: `src/` (entire directory)
- Delete: `pyproject.toml`
- Delete: `uv.lock`
- Delete: `.claude-plugin/.mcp.json`
- Modify: `.claude-plugin/plugin.json` — remove `"mcpServers"` field
- Delete: `scripts/ralph.py`, `scripts/ralph-rewind.py`, `scripts/ralph.sh` (Python scripts)

**Step 1: Remove MCP reference from plugin.json**

Edit `.claude-plugin/plugin.json`: remove the `"mcpServers": "./.mcp.json"` line.

**Step 2: Delete files**

```bash
rm -rf src/
rm pyproject.toml uv.lock
rm .claude-plugin/.mcp.json
rm scripts/ralph.py scripts/ralph-rewind.py scripts/ralph.sh
```

**Step 3: Verify plugin still loads**

Check that `plugin.json` is valid JSON and skills directory is referenced correctly.

Run: `cat .claude-plugin/plugin.json | python3 -c "import sys,json; json.load(sys.stdin); print('valid')"` (or `bun -e "console.log(JSON.parse(require('fs').readFileSync('.claude-plugin/plugin.json','utf-8')).name)"`)

**Step 4: Commit**

```bash
git rm -r src/ pyproject.toml uv.lock .claude-plugin/.mcp.json scripts/ralph.py scripts/ralph-rewind.py scripts/ralph.sh
git add .claude-plugin/plugin.json
git commit -m "chore: remove Python MCP server and build files

BREAKING CHANGE: MCP server removed. All functionality now runs via
Bun scripts and Claude Code skills. Run 'ooo setup' to reconfigure."
```

---

### Task 14: Update documentation

**Files:**
- Modify: `README.md` — remove MCP/Python references, update install instructions
- Modify: `CLAUDE.md` — remove MCP references from command table
- Modify: `CONTRIBUTING.md` — update development setup
- Modify: `docs/getting-started.md` — remove API key / Python / MCP sections

**Step 1: Update README.md**

Remove sections about Python, MCP, API keys. Update install to just:
```
claude plugin marketplace add Q00/ouroboros
claude plugin install ouroboros@ouroboros
ooo setup
```

**Step 2: Update CLAUDE.md ooo command table**

Remove "Loads" column MCP references. Simplify to just agent references.

**Step 3: Update CONTRIBUTING.md**

Replace Python dev setup with: `bun --version` and direct script testing.

**Step 4: Commit**

```bash
git add README.md CLAUDE.md CONTRIBUTING.md docs/
git commit -m "docs: update documentation for MCP-free plugin architecture"
```

---

### Task 15: Delete tests that depend on Python MCP

**Files:**
- Delete or rewrite: `tests/` (assess which tests are MCP-specific)

**Step 1: Assess test coverage**

Check which tests exist and which depend on the Python server.

**Step 2: Delete MCP-specific tests**

Remove tests that import from `ouroboros.*` or test MCP tool handlers.

**Step 3: Optionally add bun script tests**

If time permits, add simple test scripts for `store.ts`, `drift.ts`, `validate.ts`.

**Step 4: Commit**

```bash
git rm -r tests/
git commit -m "chore: remove Python MCP server tests"
```

---

### Task 16: Final verification and version bump

**Step 1: Verify all skills work without MCP**

Test each command:
- `ooo help` — should work
- `ooo setup` — should detect bun, skip MCP
- `ooo interview test topic` — should start interview without MCP errors

**Step 2: Bump version in plugin.json**

Update version from `0.18.0` to `1.0.0` (major breaking change).

**Step 3: Final commit**

```bash
git add .claude-plugin/plugin.json
git commit -m "chore: bump version to 1.0.0 — pure plugin architecture"
```
