---
name: run
description: "Execute a Seed specification through the workflow engine"
---

# /ouroboros:run

Execute a Seed specification through the Ouroboros workflow engine.

## Usage

```
ooo run [seed_file_or_content]
/ouroboros:run [seed_file_or_content]
```

**Trigger keywords:** "ouroboros run", "execute seed"

## How It Works

1. **Input**: Provide seed YAML content directly or a path to a `.yaml` file
2. **Validation**: Seed is parsed and validated (goal, constraints, acceptance criteria, ontology)
3. **Execution**: Claude Code implements the seed specification directly
4. **Progress**: State is persisted after each major step
5. **Result**: Execution summary with pass/fail status

## Instructions

When the user invokes this skill:

1. **Load the seed**:
   - If a file path provided: Read the file with the Read tool
   - If inline YAML provided: Use directly
   - If a `seed_id` provided: Load it:
     ```
     Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" load-seed <seed_id>
     ```
   - If none: Check conversation history for a recently generated seed

   > **Note**: In dev mode (running from repo root), use `bun scripts/store.ts` instead.

2. **Validate the seed**:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/validate.ts" '<yaml_content>'
   ```
   If validation fails, show errors and ask the user to fix the seed.

3. **Generate an execution ID**: `exec_` + ISO timestamp (e.g., `exec_20260303T120000`)

4. **Implement the seed specification**:
   - Use the seed's goal, constraints, and acceptance criteria to guide implementation
   - Write code, create files, run commands as needed using Claude Code's tools
   - Follow the constraints strictly
   - Work through acceptance criteria one by one

5. **Save the execution result**:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" save-execution <exec_id> '<json>'
   ```
   Where `<json>` contains:
   ```json
   {
     "seed_id": "<seed_id>",
     "status": "completed",
     "acceptance_criteria_met": ["AC1", "AC2"],
     "artifacts": ["path/to/file1", "path/to/file2"],
     "timestamp": "<ISO timestamp>"
   }
   ```

6. **Present the execution results**:
   - Show success/failure status
   - Show execution ID (for later status checks or evaluation)
   - List artifacts created
   - Suggest `ooo evaluate <exec_id>` for post-execution verification

## Example

```
User: ooo run seed.yaml

[Reads seed.yaml, validates, implements]

Result:
  Seed Execution SUCCESS
  ========================
  Execution ID: exec_20260303T120000
  Goal: Build a CLI task manager
  Artifacts: src/main.py, tests/test_main.py
  AC Met: 3/3

  Next: ooo evaluate exec_20260303T120000
```
