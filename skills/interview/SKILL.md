---
name: interview
description: "Socratic interview to crystallize vague requirements"
---

# /ouroboros:interview

Socratic interview to crystallize vague requirements into clear specifications.

## Usage

```
ooo interview [topic]
/ouroboros:interview [topic]
```

**Trigger keywords:** "interview me", "clarify requirements"

## Instructions

When the user invokes this skill:

1. **Generate a session ID**: `intv_` + ISO timestamp (e.g., `intv_20260303T120000`)

2. **Adopt the interviewer role**: Read `agents/socratic-interviewer.md` and adopt that role

3. **Begin the interview**:
   - Ask clarifying questions based on the user's topic
   - Use Read, Glob, Grep, WebFetch to explore context if needed
   - Target the biggest source of ambiguity first

4. **After each Q&A round**, persist the interview state:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" save-interview <session_id> '<json>'
   ```
   Where `<json>` contains the accumulated Q&A pairs and metadata:
   ```json
   {
     "topic": "<user's topic>",
     "rounds": [
       {"question": "...", "answer": "..."},
       {"question": "...", "answer": "..."}
     ],
     "status": "in_progress"
   }
   ```
   > **Note**: In dev mode (running from repo root), use `bun scripts/store.ts` instead.

5. **Continue** until the user says "done" or requirements are sufficiently clear (ambiguity is low)

6. **On completion**, save the final state with `"status": "completed"` and suggest:
   ```
   Interview complete! Run: ooo seed <session_id>
   ```

## Interviewer Behavior

The interviewer is **ONLY a questioner**:
- Always ends responses with a question
- Targets the biggest source of ambiguity
- NEVER writes code, edits files, or runs commands

## Example Session

```
User: ooo interview Build a REST API

[Session intv_20260303T120000 started]

Q1: What domain will this REST API serve?
User: It's for task management

Q2: What operations should tasks support?
User: Create, read, update, delete

Q3: Will tasks have relationships (e.g., subtasks, tags)?
User: Yes, tags for organizing

User: done

Interview complete! Run: ooo seed intv_20260303T120000
```

## Next Steps

After interview completion, use `ooo seed <session_id>` to generate the Seed specification.
