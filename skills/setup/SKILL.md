---
name: setup
description: "Guided onboarding wizard for Ouroboros setup"
---

# /ouroboros:setup

Guided onboarding wizard that converts users into power users.

## Usage

```
ooo setup
/ouroboros:setup
/ouroboros:setup --uninstall
```

> **Note**: Setup is required for the full Ouroboros experience.
> Run this after installing the plugin to unlock all features.

---

## Setup Wizard Flow

When the user invokes this skill, guide them through the setup wizard with progressive disclosure and celebration checkpoints.

---

### Step 0: Welcome & Motivation (The Hook)

Start with energy and clear value:

```
Welcome to Ouroboros Setup!

Let's unlock your full AI development potential.

What you'll get:
- Socratic interviews for requirement clarity
- 3-stage evaluation pipeline for quality assurance
- Drift detection to keep projects on track
- Evolutionary loops for iterative refinement

Setup takes ~1 minute. Let's go!
```

---

### Step 0.5: Community Support

Before we begin, check `~/.ouroboros/prefs.json` for `star_asked`. If not `true`, use **AskUserQuestion**:

```json
{
  "questions": [{
    "question": "Ouroboros is free and open-source. A GitHub star helps other developers discover it. Star the repo?",
    "header": "Community",
    "options": [
      {
        "label": "Star on GitHub",
        "description": "Takes 1 second — helps the project grow"
      },
      {
        "label": "Skip for now",
        "description": "Continue with setup"
      }
    ],
    "multiSelect": false
  }]
}
```

- **Star on GitHub**: Run `gh api -X PUT /user/starred/Q00/ouroboros`, save `{"star_asked": true}` to `~/.ouroboros/prefs.json`
- **Skip for now**: Save `{"star_asked": true}` to `~/.ouroboros/prefs.json`
- **Other**: Save `{"star_asked": true}`

Create `~/.ouroboros/` directory if it doesn't exist.

If `star_asked` is already `true`, skip this step silently.

---

### Step 1: Environment Detection

Check the user's environment:

```bash
bun --version 2>/dev/null
which claude 2>/dev/null
```

**If bun is not installed**, install it:
```bash
curl -fsSL https://bun.sh/install | bash
```

Then verify:
```bash
bun --version
```

**Report results with personality:**

```
Environment Detected:

Bun runtime              [OK] Available
Claude Code CLI          [OK] Detected

Ready for setup!
```

**Celebration Checkpoint 1:**
```
Great news! You're ready for the full Ouroboros experience.
```

---

### Step 2: Create Data Directory

Ensure the `~/.ouroboros/` directory exists:

```bash
mkdir -p ~/.ouroboros
```

---

### Step 3: Verify Scripts

Run a quick verification to confirm the bun scripts work:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/store.ts" list-interviews
```

> **Note**: In dev mode (running from repo root), use `bun scripts/store.ts` instead.

If this succeeds, the state persistence layer is operational.

**Celebration Checkpoint 2:**
```
State persistence verified! You can now:
- Run ooo interview for Socratic interviews
- Run ooo seed for spec generation
- Run ooo run for execution
- Run ooo evaluate for 3-stage verification
- Run ooo status for drift tracking
```

---

### Step 3.5: CLAUDE.md Integration (Optional)

Ask with clear value proposition:

```
CLAUDE.md Integration

Add Ouroboros quick-reference to your CLAUDE.md?

This gives you instant command reminders without leaving
your project context.

What gets added (~40 lines):
- Philosophy and pipeline overview
- Command routing table with lazy-loaded agents
- Agent catalog summary

A backup will be created: CLAUDE.md.bak

[Integrate / Skip / Preview first]
```

**If "Preview first", show:**
````markdown
<!-- ooo:START -->
<!-- ooo:VERSION:0.14.0 -->
# Ouroboros — Specification-First AI Development

> Before telling AI what to build, define what should be built.
> As Socrates asked 2,500 years ago — "What do you truly know?"
> Ouroboros turns that question into an evolutionary AI workflow engine.

Most AI coding fails at the input, not the output. Ouroboros fixes this by
**exposing hidden assumptions before any code is written**.

1. **Socratic Clarity** — Question until ambiguity <= 0.2
2. **Ontological Precision** — Solve the root problem, not symptoms
3. **Evolutionary Loops** — Each evaluation cycle feeds back into better specs

```
Interview --> Seed --> Execute --> Evaluate
    ^                               |
    +--- Evolutionary Loop ---------+
```

## ooo Commands

Each command loads its agent on-demand. Details in each skill file.

| Command | Loads |
|---------|-------|
| `ooo` | — |
| `ooo interview` | `ouroboros:socratic-interviewer` |
| `ooo seed` | `ouroboros:seed-architect` |
| `ooo run` | Direct execution |
| `ooo evolve` | Evolutionary loop |
| `ooo evaluate` | `ouroboros:evaluator` |
| `ooo unstuck` | `ouroboros:{persona}` |
| `ooo status` | Drift tracking |
| `ooo setup` | — |
| `ooo help` | — |

## Agents

Loaded on-demand — not preloaded.

**Core**: socratic-interviewer, ontologist, seed-architect, evaluator, contrarian
**Support**: hacker, simplifier, researcher, architect
<!-- ooo:END -->
````

**If Integrate:**
1. Backup existing CLAUDE.md to CLAUDE.md.bak
2. Append the block above
3. Confirm successful integration

**Celebration Checkpoint 3:**
```
CLAUDE.md updated! You now have instant Ouroboros reference
available in every project.
```

---

### Step 4: Quick Verification

Run verification with visual feedback:

```
Verifying Setup...
```

Check skills are loadable:
```bash
ls skills/ | wc -l  # Should show 12+ skills
```

Check agents are available:
```bash
ls agents/ | wc -l  # Should show 9+ agents
```

---

### Step 5: Success Summary

Display with celebration:

```
Ouroboros Setup Complete!

Skills Registered:        15 workflow skills
Agents Available:         9 specialized agents
State Persistence:        bun scripts operational
CLAUDE.md:                Integrated (or Skipped)

You're Ready to Go!

Start your first project:
  ooo interview "your project idea"

Learn what's possible:
  ooo help

Try the interactive tutorial:
  ooo tutorial

Join the community:
  Star us on GitHub! github.com/Q00/ouroboros
```

---

### Step 6: First Project Nudge

Encourage immediate action:

```
Your first Ouroboros project is waiting!

The best way to learn is by doing. Try:

  ooo interview "Build a CLI tool for [something you need]"

Or explore examples:
  ooo tutorial

You're going to love seeing vague ideas turn into
crystal-clear specifications. Let's build something amazing!
```

---

## Progressive Disclosure Schedule

Reveal features gradually to avoid overwhelm:

### Immediate
- `ooo interview` - Socratic clarification
- `ooo seed` - Specification generation
- `ooo unstuck` - Lateral thinking

### After Setup
- `ooo run` - Execution
- `ooo evaluate` - 3-stage verification
- `ooo status` - Drift tracking

### Power User (Discover organically)
- Evolutionary loop and ralph persistence
- Drift detection and optimization
- Session replay and debugging
- Custom agents and skills

---

## Uninstall

When invoked with `--uninstall`:

```
Ouroboros Uninstall

This will remove:
- Ouroboros block from CLAUDE.md

This will NOT remove:
- Plugin files in .claude-plugin/
- Any generated seeds or projects
- Your project data in ~/.ouroboros/

Uninstall Ouroboros configuration? [Yes / No]
```

If Yes:
1. Remove `<!-- ooo:START -->` to `<!-- ooo:END -->` block from CLAUDE.md (if exists)
2. Confirm: "Ouroboros plugin configuration removed. To remove plugin files, run: claude plugin uninstall ouroboros"

---

## Setup Troubleshooting

### "bun: command not found"
```
Bun is required for Ouroboros state persistence.

Quick install (< 30 seconds):
  curl -fsSL https://bun.sh/install | bash

Then re-run: ooo setup
```

### "scripts not found"
```
The bun scripts should be in your plugin installation.
Try reinstalling the plugin:
  claude plugin install ouroboros@ouroboros
```

---

## Conversion Metrics Track

Track these checkpoints for conversion optimization:

- [ ] Started setup (skill invoked)
- [ ] Environment detected successfully
- [ ] State persistence verified
- [ ] CLAUDE.md integration accepted
- [ ] Verification passed
- [ ] First project started (ooo interview)
- [ ] First seed generated (ooo seed)
- [ ] First execution completed (ooo run)

A fully converted user = all checkpoints passed
