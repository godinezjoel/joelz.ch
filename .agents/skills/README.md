# AI Agent Skills Directory

Welcome to your project's AI Agent Skills directory! Placing skills in this directory makes them automatically discoverable and executable by the Antigravity AI agent when working in this workspace.

## How to Import/Add Skills

To import an AI skill, place its folder directly into this directory:
```
.agents/skills/
├── your-imported-skill/
│   ├── SKILL.md
│   └── scripts/ (optional)
└── another-skill/
    └── SKILL.md
```

### Skill Structure
Each skill should be a subfolder containing at least a `SKILL.md` file. The `SKILL.md` file must start with YAML frontmatter containing a unique `name` and a clear `description`. The agent uses the description to automatically discover and activate the skill when needed.

#### Example `SKILL.md` Template:
```markdown
---
name: my-custom-skill
description: Performs a specific task or runs special validations for my-custom-skill
---

# My Custom Skill

Here, write the detailed instructions, guidelines, or procedures the agent should follow when this skill is activated.

## Usage
Explain how the agent or user should invoke or use this skill.
```
