---
name: status
description: "Check session status and measure goal drift"
---

# /ouroboros:status

Check session status and measure goal drift.

## Usage

```
ooo status [session_id]
/ouroboros:status [session_id]
```

**Trigger keywords:** "am I drifting?", "session status", "drift check"

## How It Works

1. **Session Status**: Queries the current state of an execution session
2. **Drift Measurement**: Measures how far the execution has deviated from the original seed goal

## Instructions

When the user invokes this skill:

1. **Determine the session to check**:
   - If `session_id` provided: Use it directly
   - If no session_id: Check conversation for recent session IDs
   - If none found: Ask user for the session ID

2. **Load session data**:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" load-execution <session_id>
   ```
   > **Note**: In dev mode (running from repo root), use `bun scripts/store.ts` instead.

3. **Present session status**:
   - Show session status (running, completed, failed)
   - Show progress information (acceptance criteria met, artifacts created)
   - Show seed ID and goal

4. **If the user asks about drift** (or says "am I drifting?"), measure it:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/drift.ts" measure '<current_output_summary>' '<original_goal>'
   ```
   - Present the drift report
   - If drift exceeds threshold (0.3), warn and suggest actions

## Drift Thresholds

| Combined Drift | Status | Action |
|----------------|--------|--------|
| 0.0 - 0.15 | Excellent | On track |
| 0.15 - 0.30 | Acceptable | Monitor closely |
| 0.30+ | Exceeded | Consider consensus review or course correction |

## Example

```
User: am I drifting?

Session: exec_20260303T120000
Status: completed
Seed ID: seed_20260303T115500
Goal: Build a CLI task manager

Drift Measurement Report
========================
Combined Drift: 0.12
Status: ACCEPTABLE

Component Breakdown:
  Goal Drift: 0.08 (50% weight)
  Constraint Drift: 0.10 (30% weight)
  Ontology Drift: 0.20 (20% weight)

You're on track. Goal alignment is strong.
```
