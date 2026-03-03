#!/usr/bin/env bun
/**
 * Drift Calculator for Ouroboros
 *
 * Measures how far current execution has drifted from the original Seed.
 * Replaces src/ouroboros/observability/drift.py with a standalone Bun script.
 *
 * Three drift components (PRD 13.1 weighted formula):
 *   1. Goal drift (50%):       Jaccard distance of tokenized word sets
 *   2. Constraint drift (30%): min(violations.length * 0.1, 1.0)
 *   3. Ontology drift (20%):   Jaccard distance of concept sets
 *   Combined: (goal * 0.5) + (constraint * 0.3) + (ontology * 0.2)
 *   Acceptable threshold: combined <= 0.3  (NFR5)
 *
 * Usage:
 *   bun scripts/drift.ts measure <current_output> <seed_goal> \
 *       [constraint_violations_json] [current_concepts_json] [seed_concepts_json]
 */

// ---------------------------------------------------------------------------
// Constants (PRD 13.1)
// ---------------------------------------------------------------------------

const GOAL_DRIFT_WEIGHT = 0.5;
const CONSTRAINT_DRIFT_WEIGHT = 0.3;
const ONTOLOGY_DRIFT_WEIGHT = 0.2;
const DRIFT_THRESHOLD = 0.3;
const CONSTRAINT_VIOLATION_PENALTY = 0.1;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DriftResult {
  goal_drift: number;
  constraint_drift: number;
  ontology_drift: number;
  combined_drift: number;
  is_acceptable: boolean;
  threshold: number;
}

// ---------------------------------------------------------------------------
// Tokenization
// ---------------------------------------------------------------------------

/**
 * Tokenize text into a normalized word set.
 * Lowercase, split on whitespace, keep only alphanumeric characters.
 */
function tokenize(text: string): Set<string> {
  if (!text || !text.trim()) return new Set();
  const words = text.toLowerCase().split(/\s+/);
  const result = new Set<string>();
  for (const word of words) {
    const cleaned = word.replace(/[^a-z0-9]/g, "");
    if (cleaned.length > 0) {
      result.add(cleaned);
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Set helpers
// ---------------------------------------------------------------------------

function setIntersection<T>(a: Set<T>, b: Set<T>): Set<T> {
  const result = new Set<T>();
  for (const item of a) {
    if (b.has(item)) result.add(item);
  }
  return result;
}

function setUnion<T>(a: Set<T>, b: Set<T>): Set<T> {
  const result = new Set<T>(a);
  for (const item of b) result.add(item);
  return result;
}

// ---------------------------------------------------------------------------
// Jaccard distance
// ---------------------------------------------------------------------------

/**
 * Jaccard distance: 1 - (|intersection| / |union|)
 * Returns 1.0 when sets share nothing; 0.0 when identical.
 */
function jaccardDistance(a: Set<string>, b: Set<string>): number {
  const union = setUnion(a, b);
  if (union.size === 0) return 1.0;
  const intersection = setIntersection(a, b);
  return 1.0 - intersection.size / union.size;
}

// ---------------------------------------------------------------------------
// Drift component calculators
// ---------------------------------------------------------------------------

/**
 * Goal drift: Jaccard distance between tokenized current_output and seed_goal.
 */
function calculateGoalDrift(currentOutput: string, seedGoal: string): number {
  if (!currentOutput || !currentOutput.trim()) return 1.0;
  const outputWords = tokenize(currentOutput);
  const goalWords = tokenize(seedGoal);
  if (goalWords.size === 0) return 1.0;
  return jaccardDistance(outputWords, goalWords);
}

/**
 * Constraint drift: min(violations.length * 0.1, 1.0).
 */
function calculateConstraintDrift(violations: string[]): number {
  if (!violations || violations.length === 0) return 0.0;
  return Math.min(violations.length * CONSTRAINT_VIOLATION_PENALTY, 1.0);
}

/**
 * Ontology drift: Jaccard distance between current and seed concept sets.
 */
function calculateOntologyDrift(
  currentConcepts: string[],
  seedConcepts: string[]
): number {
  // When neither side has concepts, ontology tracking is unused — no drift.
  if (
    (!currentConcepts || currentConcepts.length === 0) &&
    (!seedConcepts || seedConcepts.length === 0)
  ) {
    return 0.0;
  }
  if (!currentConcepts || currentConcepts.length === 0) return 1.0;
  if (!seedConcepts || seedConcepts.length === 0) return 0.0;

  const currentSet = new Set(currentConcepts.map((c) => c.toLowerCase()));
  const seedSet = new Set(seedConcepts.map((c) => c.toLowerCase()));
  return jaccardDistance(currentSet, seedSet);
}

// ---------------------------------------------------------------------------
// Combined drift measurement
// ---------------------------------------------------------------------------

function measureDrift(
  currentOutput: string,
  seedGoal: string,
  constraintViolations: string[] = [],
  currentConcepts: string[] = [],
  seedConcepts: string[] = []
): DriftResult {
  const goalDrift = calculateGoalDrift(currentOutput, seedGoal);
  const constraintDrift = calculateConstraintDrift(constraintViolations);
  const ontologyDrift = calculateOntologyDrift(currentConcepts, seedConcepts);

  const combinedDrift =
    goalDrift * GOAL_DRIFT_WEIGHT +
    constraintDrift * CONSTRAINT_DRIFT_WEIGHT +
    ontologyDrift * ONTOLOGY_DRIFT_WEIGHT;

  return {
    goal_drift: Number(goalDrift.toFixed(4)),
    constraint_drift: Number(constraintDrift.toFixed(4)),
    ontology_drift: Number(ontologyDrift.toFixed(4)),
    combined_drift: Number(combinedDrift.toFixed(4)),
    is_acceptable: combinedDrift <= DRIFT_THRESHOLD,
    threshold: DRIFT_THRESHOLD,
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function printUsage(): void {
  console.error(
    `Usage: bun scripts/drift.ts measure <current_output> <seed_goal> ` +
      `[constraint_violations_json] [current_concepts_json] [seed_concepts_json]`
  );
  process.exit(1);
}

function parseJsonArray(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      console.error("Expected JSON array, got:", typeof parsed);
      process.exit(1);
    }
    return parsed as string[];
  } catch (e) {
    console.error("Invalid JSON:", (e as Error).message);
    process.exit(1);
  }
}

const args = process.argv.slice(2);

if (args.length < 1 || args[0] !== "measure") {
  printUsage();
}

if (args.length < 3) {
  printUsage();
}

const currentOutput = args[1];
const seedGoal = args[2];
const constraintViolations = parseJsonArray(args[3]);
const currentConcepts = parseJsonArray(args[4]);
const seedConcepts = parseJsonArray(args[5]);

const result = measureDrift(
  currentOutput,
  seedGoal,
  constraintViolations,
  currentConcepts,
  seedConcepts
);

console.log(JSON.stringify(result, null, 2));
