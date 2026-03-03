---
name: evaluate
description: "Evaluate execution with three-stage verification pipeline"
---

# /ouroboros:evaluate

Evaluate an execution session using the three-stage verification pipeline.

## Usage

```
ooo evaluate [session_id] [artifact]
/ouroboros:evaluate [session_id] [artifact]
```

**Trigger keywords:** "evaluate this", "3-stage check"

## How It Works

The evaluation pipeline runs three progressive stages:

1. **Stage 1: Mechanical Verification** ($0 cost)
   - Lint checks, build validation, test execution
   - Static analysis, coverage measurement
   - Fails fast if mechanical checks don't pass

2. **Stage 2: Semantic Evaluation** (Standard tier)
   - AC compliance assessment
   - Goal alignment scoring
   - Drift measurement
   - Reasoning explanation

3. **Stage 3: Multi-Model Consensus** (Frontier tier, optional)
   - Multiple models vote on approval
   - Only triggered by uncertainty or manual request
   - Majority ratio determines outcome

## Instructions

When the user invokes this skill:

1. **Determine what to evaluate**:
   - If `session_id` provided: Use it directly
   - If no session_id: Check conversation for recent execution session IDs

2. **Gather the artifact to evaluate**:
   - If user specifies a file: Read it with the Read tool
   - If recent execution output exists in conversation: Use that
   - Ask user if unclear what to evaluate

3. **Load the seed** (if available) for comparison:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" load-seed <seed_id>
   ```
   > **Note**: In dev mode (running from repo root), use `bun scripts/store.ts` instead.

4. **Stage 1: Mechanical Verification** -- Run checks directly via the Bash tool:
   - Lint: Run the project's linter (e.g., `ruff check .`, `eslint .`, etc.)
   - Build: Run the project's build command if applicable
   - Test: Run the project's test suite (e.g., `pytest`, `npm test`, etc.)
   - If any check fails, stop and report. Do not proceed to Stage 2.

5. **Stage 2: Semantic Evaluation** -- Read `agents/evaluator.md` and evaluate inline:
   - For each acceptance criterion from the seed, assess:
     - **Evidence**: Does the artifact provide concrete evidence?
     - **Completeness**: Is the criterion fully satisfied?
     - **Quality**: Is the implementation sound?
   - Calculate AC compliance (% of criteria met)
   - Score overall quality using evaluation principles from the seed

6. **Stage 3: Multi-Model Consensus** (optional):
   - Only triggered if the user explicitly requests it or Stage 2 score is borderline
   - Note: This requires the Agent tool to fork 3 evaluators (proposer, devil's advocate, synthesizer)
   - If the Agent tool is not available, note this limitation and provide Stage 2 results as final

7. **Measure drift**:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/drift.ts" measure '<current_output_summary>' '<original_goal>'
   ```

8. **Save evaluation results**:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" save-execution <exec_id> '<json>'
   ```
   Where `<json>` contains stages, scores, and the final approval decision.

9. **Present results clearly**:
   - Show each stage's pass/fail status
   - Highlight the final approval decision
   - If rejected, explain the failure reason
   - Suggest fixes if evaluation fails

## Example

```
User: ooo evaluate exec_20260303T120000

Evaluation Results
============================================================
Final Approval: APPROVED
Highest Stage Completed: 2

Stage 1: Mechanical Verification
  [PASS] lint: No issues found
  [PASS] build: Build successful
  [PASS] test: 12/12 tests passing

Stage 2: Semantic Evaluation
  Score: 0.85
  AC Compliance: YES
  Goal Alignment: 0.90
  Drift Score: 0.08
```
