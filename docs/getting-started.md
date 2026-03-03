# Getting Started with Ouroboros

Transform your vague ideas into validated specifications and execute them with confidence.

## Quick Start: 3 Commands in 60 Seconds

```bash
# Install
claude plugin marketplace add Q00/ouroboros
claude plugin install ouroboros@ouroboros

# One-time setup
ooo setup

# Your first workflow
ooo interview "Build a task management CLI"
ooo seed
```

**Done!** You now have a validated specification ready for execution.

---

## Installation

### Prerequisites
- **Claude Code** installed and working

### Install the Plugin
```bash
# Install via Claude Code marketplace
claude plugin marketplace add Q00/ouroboros
claude plugin install ouroboros@ouroboros

# One-time setup
ooo setup

# Verify installation
ooo help
```

---

## Your First Workflow: Complete Tutorial

### Step 1: Start with an Idea
```bash
# Launch the Socratic interview
ooo interview "I want to build a personal finance tracker"
```

### Step 2: Answer Clarifying Questions
The interview will ask questions like:
- "What platforms do you want to track?" (Bank accounts, credit cards, investments)
- "Do you need budgeting features?" (Yes, with category tracking)
- "Mobile app or web-based?" (Desktop-only with web export)
- "Data storage preference?" (SQLite, local file)

Continue until the ambiguity score drops below 0.2.

### Step 3: Generate the Seed
```bash
# Create immutable specification
ooo seed
```

This generates a `seed.yaml` file like:
```yaml
goal: "Build a personal finance tracker with SQLite storage"
constraints:
  - "Desktop application only"
  - "Category-based budgeting"
  - "Export to CSV/Excel"
acceptance_criteria:
  - "Track income and expenses"
  - "Categorize transactions automatically"
  - "Generate monthly reports"
  - "Set and monitor budgets"
ontology_schema:
  name: "FinanceTracker"
  fields:
    - name: "transactions"
      type: "array"
      description: "All financial transactions"
metadata:
  ambiguity_score: 0.15
  seed_id: "seed_abc123"
```

### Step 4: Execute
```bash
# Execute via Double Diamond decomposition
ooo run
```

### Step 5: Evaluate Results
```bash
# Run 3-stage evaluation
ooo evaluate
```

The evaluation checks:
1. **Mechanical** - Code compiles, tests pass, linting clean
2. **Semantic** - Meets acceptance criteria, aligned with goals
3. **Consensus** - Multi-model validation for critical decisions

---

## Common Workflows

### Workflow 1: New Project from Scratch
```bash
# 1. Clarify requirements
ooo interview "Build a REST API for a blog"

# 2. Generate specification
ooo seed

# 3. Execute
ooo run

# 4. Evaluate results
ooo evaluate

# 5. Monitor drift
ooo status
```

### Workflow 2: Evolutionary Refinement
```bash
# 1. Start with interview + seed
ooo interview "Build a chat application"
ooo seed

# 2. Run evolutionary loop
ooo evolve

# 3. Or run persistent loop until convergence
ooo ralph
```

### Workflow 3: When You're Stuck
```bash
# Get lateral thinking from 5 different personas
ooo unstuck
```

---

## Troubleshooting

### Installation Issues

#### Plugin not recognized
```bash
# Check plugin is installed
claude plugin list

# Reinstall if needed
claude plugin install ouroboros@ouroboros --force

# Restart Claude Code
```

#### Setup issues
```bash
# Re-run setup
ooo setup
```

### Execution Issues

#### Stuck execution
```bash
# Use unstuck mode for lateral thinking
ooo unstuck
```

#### Drift detected
```bash
# Check current status and drift
ooo status
```

---

## Best Practices

### For Better Interviews
1. **Be specific** - Instead of "build a social app" say "build a Twitter clone with real-time messaging"
2. **Consider constraints** - Think about budget, timeline, and technical limitations
3. **Define success** - Clear acceptance criteria help generate better specs

### For Effective Seeds
1. **Include non-functional requirements** - Performance, security, scalability
2. **Define boundaries** - What's in scope and what's not
3. **Specify integrations** - APIs, databases, third-party services

### For Successful Execution
1. **Monitor drift** - Check status regularly to catch deviations early
2. **Use evaluation** - Always run evaluation to ensure quality
3. **Iterate with evolve** - Use evolutionary loops to refine specs

---

## Next Steps

### After Your First Project
1. **Custom Skills** - Create your own skills for repetitive workflows
2. **Custom Agents** - Define specialized agents for your domain
3. **Explore Commands** - Run `ooo help` for the full reference

### Community
- [Documentation](https://github.com/Q00/ouroboros/docs)
- [GitHub Issues](https://github.com/Q00/ouroboros/issues)
- [Feature Requests](https://github.com/Q00/ouroboros/discussions)

---

## Troubleshooting Reference

| Issue | Solution | Command |
|-------|----------|---------|
| Plugin not loaded | Reinstall plugin | `claude plugin install ouroboros@ouroboros` |
| Setup incomplete | Re-run setup | `ooo setup` |
| Execution stuck | Use unstuck | `ooo unstuck` |
| Drift detected | Review spec | `ooo status` |

Need more help? Check `ooo help` or open a [GitHub Issue](https://github.com/Q00/ouroboros/issues).
