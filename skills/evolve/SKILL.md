---
name: evolve
description: "Start or monitor an evolutionary development loop"
---

# ooo evolve - Evolutionary Loop

## Description
Start, monitor, or rewind an evolutionary development loop. The loop iteratively
refines the ontology and acceptance criteria across generations until convergence.

## Flow
```
Gen 1: Interview --> Seed(O1) --> Execute --> Evaluate
Gen 2: Wonder --> Reflect --> Seed(O2) --> Execute --> Evaluate
Gen 3: Wonder --> Reflect --> Seed(O3) --> Execute --> Evaluate
...until ontology converges (similarity >= 0.95) or max 30 generations
```

## Usage

### Start a new evolutionary loop
```
ooo evolve "build a task management CLI"
```

### Fast mode (ontology-only, no execution)
```
ooo evolve "build a task management CLI" --no-execute
```

### Check lineage status
```
ooo evolve --status <lineage_id>
```

### Rewind to a previous generation
```
ooo evolve --rewind <lineage_id> <generation_number>
```

## Instructions

> **Note**: Script paths use `${CLAUDE_PLUGIN_ROOT}/scripts/`. In dev mode (running from repo root), use `scripts/` instead.

### Starting a new evolutionary loop

1. **Interview**: Run the interview skill (`ooo interview`) with the user's initial context. Complete 3+ rounds until requirements are clear.

2. **Seed**: Generate a seed from the interview (`ooo seed <session_id>`). This produces the first-generation ontology (O1).

3. **Execute**: If `--no-execute` is NOT set, run the seed (`ooo run <seed_id>`). Otherwise skip execution and use a hypothetical output for reflection.

4. **Evaluate**: Run evaluation (`ooo evaluate <exec_id>`) to assess the output against the seed.

5. **Save generation**:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" save-generation <lineage_id> <gen_number> '<json>'
   ```
   Where `<lineage_id>` is `lin_<seed_id>` and `<json>` contains:
   ```json
   {
     "seed": "<seed YAML>",
     "evaluation": "<eval results>",
     "ontology_hash": "<hash of ontology fields>",
     "status": "completed"
   }
   ```

6. **Wonder**: Ask "What do we still not know?" -- Examine the evaluation results to identify:
   - Ontological gaps (missing fields, wrong types)
   - Hidden assumptions that were exposed
   - Acceptance criteria that need refinement
   - Constraints that proved too loose or too tight

7. **Reflect**: Ask "How should the ontology evolve?" -- Propose specific mutations:
   - Add/remove/modify ontology fields
   - Tighten or loosen acceptance criteria
   - Adjust constraints based on execution feedback

8. **Next seed**: Apply the mutations to produce Seed(O_n+1):
   - Validate the new seed:
     ```
     Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/validate.ts" '<new_yaml>'
     ```
   - Save the new seed:
     ```
     Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" save-seed <new_seed_id> '<yaml>'
     ```

9. **Convergence check**: Compare the current ontology with the previous generation:
   ```
   Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/drift.ts" measure '<current_ontology>' '<previous_ontology>'
   ```
   - If similarity >= 0.95 (drift <= 0.05): **Converged** -- stop and display final ontology
   - If unchanged for 3+ generations: **Stagnated** -- suggest `ooo unstuck` for lateral thinking
   - If generation >= 30: **Exhausted** -- stop and display best result
   - Otherwise: **Continue** -- repeat from step 3 (Execute)

### Checking lineage status

```
Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" lineage <lineage_id>
```

Display: generation count, ontology evolution summary, convergence progress.

### Rewinding to a previous generation

```
Bash: bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" rewind <lineage_id> <generation_number>
```

This restores the lineage to the specified generation. Continue evolution from that point by repeating the loop from step 6 (Wonder).

## Key Concepts

- **Wonder**: "What do we still not know?" - examines evaluation results
  to identify ontological gaps and hidden assumptions
- **Reflect**: "How should the ontology evolve?" - proposes specific
  mutations to fields, acceptance criteria, and constraints
- **Convergence**: Loop stops when ontology similarity >= 0.95 between
  consecutive generations, or after 30 generations max
- **Rewind**: Each generation is a snapshot. You can rewind to any
  generation and branch evolution from there
- **execute flag**: `true` (default) runs full Execute --> Evaluate each generation.
  `false` skips execution for fast ontology exploration. Previous generation's
  evaluation output is fed into Wonder/Reflect for informed evolution
