#!/usr/bin/env bun
/**
 * store.ts — JSON state store CLI for Ouroboros plugin-only mode.
 *
 * Replaces MCP server persistence with flat-file JSON/YAML storage
 * under ~/.ouroboros/data/.
 *
 * Directory layout:
 *   interviews/{session_id}.json
 *   seeds/{seed_id}.yaml
 *   executions/{execution_id}.json
 *   lineages/{lineage_id}/meta.json
 *   lineages/{lineage_id}/gen-001.json
 *   lineages/{lineage_id}/events.jsonl
 *
 * All commands write JSON to stdout. Errors go to stderr with exit code 1.
 */

import { mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync, appendFileSync } from "fs";
import { join, basename } from "path";
import { homedir } from "os";

// ── Paths ──────────────────────────────────────────────────────────────
const DATA_ROOT = join(homedir(), ".ouroboros", "data");
const INTERVIEWS_DIR = join(DATA_ROOT, "interviews");
const SEEDS_DIR = join(DATA_ROOT, "seeds");
const EXECUTIONS_DIR = join(DATA_ROOT, "executions");
const LINEAGES_DIR = join(DATA_ROOT, "lineages");

// ── Helpers ────────────────────────────────────────────────────────────

function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

function ok(data: unknown): void {
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");
}

function fail(message: string): never {
  process.stderr.write(JSON.stringify({ error: message }) + "\n");
  process.exit(1);
}

function usage(): never {
  fail(
    "Usage: store.ts <command> [args...]\n" +
      "Commands:\n" +
      "  save-interview <session_id> <json>\n" +
      "  load-interview <session_id>\n" +
      "  list-interviews\n" +
      "  save-seed <seed_id> <yaml>\n" +
      "  load-seed <seed_id>\n" +
      "  save-execution <exec_id> <json>\n" +
      "  load-execution <exec_id>\n" +
      "  status <session_id>\n" +
      "  append-event <lineage_id> <json>\n" +
      "  events <lineage_id>\n" +
      "  save-generation <lineage_id> <gen_num> <json>\n" +
      "  load-generation <lineage_id> <gen_num>\n" +
      "  lineage <lineage_id>\n" +
      "  rewind <lineage_id> <gen_num>"
  );
}

/**
 * Pad generation number to 3 digits: 1 -> "001"
 */
function padGen(n: number): string {
  return String(n).padStart(3, "0");
}

/**
 * Parse JSON safely, returning the parsed value or calling fail().
 */
function parseJSON(raw: string, label: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    fail(`Invalid JSON for ${label}: ${raw.slice(0, 120)}`);
  }
}

// ── Interview commands ─────────────────────────────────────────────────

function saveInterview(sessionId: string, json: string): void {
  const data = parseJSON(json, "interview");
  ensureDir(INTERVIEWS_DIR);
  const filePath = join(INTERVIEWS_DIR, `${sessionId}.json`);
  writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  ok({ saved: filePath, session_id: sessionId });
}

function loadInterview(sessionId: string): void {
  const filePath = join(INTERVIEWS_DIR, `${sessionId}.json`);
  if (!existsSync(filePath)) {
    fail(`Interview not found: ${sessionId}`);
  }
  const raw = readFileSync(filePath, "utf-8");
  ok(JSON.parse(raw));
}

function listInterviews(): void {
  ensureDir(INTERVIEWS_DIR);
  const files = readdirSync(INTERVIEWS_DIR).filter((f) => f.endsWith(".json"));
  const interviews = files.map((f) => ({
    session_id: basename(f, ".json"),
    file: join(INTERVIEWS_DIR, f),
  }));
  ok({ interviews, count: interviews.length });
}

// ── Seed commands ──────────────────────────────────────────────────────

function saveSeed(seedId: string, yaml: string): void {
  ensureDir(SEEDS_DIR);
  const filePath = join(SEEDS_DIR, `${seedId}.yaml`);
  writeFileSync(filePath, yaml, "utf-8");
  ok({ saved: filePath, seed_id: seedId });
}

function loadSeed(seedId: string): void {
  const filePath = join(SEEDS_DIR, `${seedId}.yaml`);
  if (!existsSync(filePath)) {
    fail(`Seed not found: ${seedId}`);
  }
  const raw = readFileSync(filePath, "utf-8");
  ok({ seed_id: seedId, content: raw });
}

// ── Execution commands ─────────────────────────────────────────────────

function saveExecution(execId: string, json: string): void {
  const data = parseJSON(json, "execution");
  ensureDir(EXECUTIONS_DIR);
  const filePath = join(EXECUTIONS_DIR, `${execId}.json`);
  writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  ok({ saved: filePath, execution_id: execId });
}

function loadExecution(execId: string): void {
  const filePath = join(EXECUTIONS_DIR, `${execId}.json`);
  if (!existsSync(filePath)) {
    fail(`Execution not found: ${execId}`);
  }
  const raw = readFileSync(filePath, "utf-8");
  ok(JSON.parse(raw));
}

// ── Status command (alias for load-execution) ──────────────────────────

function status(sessionId: string): void {
  loadExecution(sessionId);
}

// ── Event commands (lineage-scoped JSONL) ──────────────────────────────

function appendEvent(lineageId: string, json: string): void {
  const data = parseJSON(json, "event");
  const lineageDir = join(LINEAGES_DIR, lineageId);
  ensureDir(lineageDir);
  const filePath = join(lineageDir, "events.jsonl");
  appendFileSync(filePath, JSON.stringify(data) + "\n", "utf-8");
  ok({ appended: filePath, lineage_id: lineageId });
}

function events(lineageId: string): void {
  const filePath = join(LINEAGES_DIR, lineageId, "events.jsonl");
  if (!existsSync(filePath)) {
    ok({ events: [], count: 0, lineage_id: lineageId });
    return;
  }
  const raw = readFileSync(filePath, "utf-8").trim();
  if (!raw) {
    ok({ events: [], count: 0, lineage_id: lineageId });
    return;
  }
  const lines = raw.split("\n").map((line) => JSON.parse(line));
  ok({ events: lines, count: lines.length, lineage_id: lineageId });
}

// ── Generation commands ────────────────────────────────────────────────

function saveGeneration(lineageId: string, genNum: number, json: string): void {
  const data = parseJSON(json, "generation");
  const lineageDir = join(LINEAGES_DIR, lineageId);
  ensureDir(lineageDir);

  // Write generation file
  const genFile = join(lineageDir, `gen-${padGen(genNum)}.json`);
  writeFileSync(genFile, JSON.stringify(data, null, 2), "utf-8");

  // Update meta.json: bump current_generation if this is the latest
  const metaPath = join(lineageDir, "meta.json");
  let meta: Record<string, unknown>;
  if (existsSync(metaPath)) {
    meta = JSON.parse(readFileSync(metaPath, "utf-8"));
  } else {
    meta = { lineage_id: lineageId, created_at: new Date().toISOString() };
  }
  const prevGen = (meta.current_generation as number) ?? 0;
  if (genNum > prevGen) {
    meta.current_generation = genNum;
  }
  meta.updated_at = new Date().toISOString();
  writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");

  ok({ saved: genFile, lineage_id: lineageId, generation: genNum });
}

function loadGeneration(lineageId: string, genNum: number): void {
  const genFile = join(LINEAGES_DIR, lineageId, `gen-${padGen(genNum)}.json`);
  if (!existsSync(genFile)) {
    fail(`Generation not found: ${lineageId} gen ${genNum}`);
  }
  const raw = readFileSync(genFile, "utf-8");
  ok(JSON.parse(raw));
}

// ── Lineage command (meta + generation count) ──────────────────────────

function lineage(lineageId: string): void {
  const lineageDir = join(LINEAGES_DIR, lineageId);
  const metaPath = join(lineageDir, "meta.json");

  if (!existsSync(metaPath)) {
    fail(`Lineage not found: ${lineageId}`);
  }

  const meta = JSON.parse(readFileSync(metaPath, "utf-8"));

  // Count generation files
  const files = readdirSync(lineageDir).filter(
    (f) => f.startsWith("gen-") && f.endsWith(".json")
  );
  const generations = files
    .map((f) => {
      const match = f.match(/^gen-(\d+)\.json$/);
      return match ? parseInt(match[1], 10) : null;
    })
    .filter((n): n is number => n !== null)
    .sort((a, b) => a - b);

  ok({
    ...meta,
    lineage_id: lineageId,
    generation_count: generations.length,
    generations,
  });
}

// ── Rewind command ─────────────────────────────────────────────────────

function rewind(lineageId: string, genNum: number): void {
  const lineageDir = join(LINEAGES_DIR, lineageId);
  const metaPath = join(lineageDir, "meta.json");

  if (!existsSync(metaPath)) {
    fail(`Lineage not found: ${lineageId}`);
  }

  const meta = JSON.parse(readFileSync(metaPath, "utf-8"));
  const currentGen = (meta.current_generation as number) ?? 0;

  if (genNum < 1) {
    fail(`Invalid generation number: ${genNum}. Must be >= 1`);
  }
  if (genNum > currentGen) {
    fail(
      `Cannot rewind to generation ${genNum}: current generation is ${currentGen}`
    );
  }

  // Verify the target generation file exists
  const targetFile = join(lineageDir, `gen-${padGen(genNum)}.json`);
  if (!existsSync(targetFile)) {
    fail(`Generation file not found: gen-${padGen(genNum)}.json`);
  }

  // Update meta.json
  const previousGen = meta.current_generation;
  meta.current_generation = genNum;
  meta.updated_at = new Date().toISOString();

  // Track rewind history
  if (!Array.isArray(meta.rewind_history)) {
    meta.rewind_history = [];
  }
  meta.rewind_history.push({
    from_generation: previousGen,
    to_generation: genNum,
    rewound_at: new Date().toISOString(),
  });

  writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");

  ok({
    lineage_id: lineageId,
    rewound_from: previousGen,
    rewound_to: genNum,
    current_generation: genNum,
  });
}

// ── CLI dispatch ───────────────────────────────────────────────────────

const [command, ...args] = process.argv.slice(2);

if (!command) {
  usage();
}

switch (command) {
  // Interviews
  case "save-interview": {
    if (args.length < 2) fail("save-interview requires <session_id> <json>");
    saveInterview(args[0], args.slice(1).join(" "));
    break;
  }
  case "load-interview": {
    if (args.length < 1) fail("load-interview requires <session_id>");
    loadInterview(args[0]);
    break;
  }
  case "list-interviews": {
    listInterviews();
    break;
  }

  // Seeds
  case "save-seed": {
    if (args.length < 2) fail("save-seed requires <seed_id> <yaml>");
    saveSeed(args[0], args.slice(1).join(" "));
    break;
  }
  case "load-seed": {
    if (args.length < 1) fail("load-seed requires <seed_id>");
    loadSeed(args[0]);
    break;
  }

  // Executions
  case "save-execution": {
    if (args.length < 2) fail("save-execution requires <exec_id> <json>");
    saveExecution(args[0], args.slice(1).join(" "));
    break;
  }
  case "load-execution": {
    if (args.length < 1) fail("load-execution requires <exec_id>");
    loadExecution(args[0]);
    break;
  }

  // Status (alias for load-execution)
  case "status": {
    if (args.length < 1) fail("status requires <session_id>");
    status(args[0]);
    break;
  }

  // Events
  case "append-event": {
    if (args.length < 2) fail("append-event requires <lineage_id> <json>");
    appendEvent(args[0], args.slice(1).join(" "));
    break;
  }
  case "events": {
    if (args.length < 1) fail("events requires <lineage_id>");
    events(args[0]);
    break;
  }

  // Generations
  case "save-generation": {
    if (args.length < 3) fail("save-generation requires <lineage_id> <gen_num> <json>");
    const genNum = parseInt(args[1], 10);
    if (isNaN(genNum) || genNum < 1) fail("gen_num must be a positive integer");
    saveGeneration(args[0], genNum, args.slice(2).join(" "));
    break;
  }
  case "load-generation": {
    if (args.length < 2) fail("load-generation requires <lineage_id> <gen_num>");
    const genNum = parseInt(args[1], 10);
    if (isNaN(genNum) || genNum < 1) fail("gen_num must be a positive integer");
    loadGeneration(args[0], genNum);
    break;
  }

  // Lineage
  case "lineage": {
    if (args.length < 1) fail("lineage requires <lineage_id>");
    lineage(args[0]);
    break;
  }

  // Rewind
  case "rewind": {
    if (args.length < 2) fail("rewind requires <lineage_id> <gen_num>");
    const genNum = parseInt(args[1], 10);
    if (isNaN(genNum) || genNum < 1) fail("gen_num must be a positive integer");
    rewind(args[0], genNum);
    break;
  }

  default:
    fail(`Unknown command: ${command}`);
}
