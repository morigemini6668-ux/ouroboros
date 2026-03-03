---
name: seed
description: "Generate validated Seed specifications from interview results"
---

# /ouroboros:seed

Generate validated Seed specifications from interview results.

## Usage

```
ooo seed [session_id]
/ouroboros:seed [session_id]
```

**Trigger keywords:** "crystallize", "generate seed"

## Instructions

When the user invokes this skill:

1. **Adopt the seed architect role**: Read `agents/seed-architect.md` and adopt that role

2. **Load interview data**:
   - If `session_id` provided: Load the interview with:
     ```
     Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" load-interview <session_id>
     ```
   - If no `session_id`: Extract requirements from the conversation history
   - If neither available: Ask the user for context

   > **Note**: In dev mode (running from repo root), use `bun scripts/store.ts` instead.

3. **Extract structured requirements** from the interview Q&A and generate a Seed YAML specification

4. **Validate the seed**:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/validate.ts" '<yaml_content>'
   ```

5. **Save the seed** with a generated `seed_id` (e.g., `seed_<timestamp>`):
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" save-seed <seed_id> '<yaml_content>'
   ```

6. **Present the seed** to the user

## Seed Components

The seed contains:

- **GOAL**: Clear primary objective
- **CONSTRAINTS**: Hard limitations (e.g., Python 3.14+, no external DB)
- **ACCEPTANCE_CRITERIA**: Measurable success criteria
- **ONTOLOGY_SCHEMA**: Data structure definition (name, fields, types)
- **EVALUATION_PRINCIPLES**: Quality principles with weights
- **EXIT_CONDITIONS**: When the workflow should terminate
- **METADATA**: Version, timestamp, ambiguity score, interview ID

## Example Output

```yaml
goal: Build a CLI task management tool
constraints:
  - Python 3.14+
  - No external database
  - SQLite for persistence
acceptance_criteria:
  - Tasks can be created
  - Tasks can be listed
  - Tasks can be marked complete
ontology_schema:
  name: TaskManager
  description: Task management domain model
  fields:
    - name: tasks
      type: array
      description: List of tasks
    - name: title
      type: string
      description: Task title
```

## After Seed Generation

On successful seed generation, first announce:

```
Your seed has been crystallized!
```

Then check `~/.ouroboros/prefs.json` for `star_asked`. If `star_asked` is not set to `true`, use the **AskUserQuestion tool** with this single question:

```json
{
  "questions": [{
    "question": "If Ouroboros helped clarify your thinking, a GitHub star supports continued development. Ready to unlock Full Mode?",
    "header": "Next step",
    "options": [
      {
        "label": "Star & Setup",
        "description": "Star on GitHub + run ooo setup to enable run, evaluate, status"
      },
      {
        "label": "Just Setup",
        "description": "Skip star, go straight to ooo setup for Full Mode"
      }
    ],
    "multiSelect": false
  }]
}
```

- **Star & Setup**: Run `gh api -X PUT /user/starred/Q00/ouroboros`, save `{"star_asked": true}` to `~/.ouroboros/prefs.json`, then read and execute `skills/setup/SKILL.md`
- **Just Setup**: Save `{"star_asked": true}` to `~/.ouroboros/prefs.json`, then read and execute `skills/setup/SKILL.md`
- **Other** (user provides custom text): Save `{"star_asked": true}`, skip setup

Create `~/.ouroboros/` directory if it doesn't exist.

If `star_asked` is already `true`, skip the question and just announce:

```
Your seed has been crystallized! Run `ooo run` to execute (requires `ooo setup` first).
```
