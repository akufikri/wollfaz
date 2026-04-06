# wollfaz

A curated collection of skills for AI coding agents — plug-and-play workflows that elevate your development sessions.

[![npm version](https://img.shields.io/npm/v/wollfaz.svg)](https://www.npmjs.com/package/wollfaz)
[![MCP](https://img.shields.io/badge/MCP-compatible-blue.svg)](https://modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

---

## Quick Install

```bash
npx wollfaz
```

That's it. Skills are installed to `~/.claude/skills/` and available immediately.

---

## Skills

| Skill | Description |
|-------|-------------|
| [simplify](./skills/simplify/SKILL.md) | Review changed code for reuse, quality, and efficiency, then fix issues |
| [update-config](./skills/update-config/SKILL.md) | Configure wollfaz via settings.json — hooks, permissions, env vars, MCP |
| [loop](./skills/loop/SKILL.md) | Run a prompt or slash command on a recurring interval |
| [keybindings-help](./skills/keybindings-help/SKILL.md) | Customize keyboard shortcuts in `~/.claude/keybindings.json` |
| [schedule](./skills/schedule/SKILL.md) | Create and manage scheduled remote agents |

---

## Installation Options

### Global (recommended)

Installs to `~/.claude/skills/` — available across all your projects.

```bash
npx wollfaz
```

### Project-local

Installs to `.claude/skills/` inside your current project.

```bash
npx wollfaz --local
```

### With MCP server

Installs skills AND configures the wollfaz MCP server in `~/.claude/settings.json`.

```bash
npx wollfaz --mcp
```

### Force reinstall

```bash
npx wollfaz --force
```

---

## MCP Integration

wollfaz ships a companion MCP server (`wollfaz-mcp`) that exposes all skills as **MCP prompts**. This lets any MCP-compatible AI agent (Claude Desktop, Cursor, Continue, etc.) use wollfaz skills directly.

### Setup

**Option 1 — via CLI (easiest):**
```bash
npx wollfaz --mcp
```

**Option 2 — manual, Claude Desktop:**

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "wollfaz": {
      "command": "npx",
      "args": ["-y", "wollfaz-mcp"]
    }
  }
}
```

**Option 3 — manual, Claude Code (`~/.claude/settings.json`):**
```json
{
  "mcpServers": {
    "wollfaz": {
      "command": "npx",
      "args": ["-y", "wollfaz-mcp"]
    }
  }
}
```

Then restart your AI agent. The skills will appear as `/prompts` in MCP-compatible tools.

### Custom skills directory

```bash
npx wollfaz-mcp --skills-dir /path/to/your/skills
```

---

## Usage

After installation, invoke any skill from your AI agent:

```
/simplify
/update-config allow npm commands
/loop 5m check the deploy
/keybindings-help rebind ctrl+s
/schedule
```

---

## Packages

| Package | Description |
|---------|-------------|
| [`wollfaz`](./cli/) | CLI installer — `npx wollfaz` |
| [`wollfaz-mcp`](./mcp/) | MCP server — expose skills as MCP prompts |

---

## Repository Structure

```
wollfaz/
├── skills/                   ← skill source files
│   ├── simplify/SKILL.md
│   ├── update-config/SKILL.md
│   ├── loop/SKILL.md
│   ├── keybindings-help/SKILL.md
│   └── schedule/SKILL.md
├── cli/                      ← npm package: wollfaz
│   ├── package.json
│   └── bin/wollfaz.js
├── mcp/                      ← npm package: wollfaz-mcp
│   ├── package.json
│   └── index.js
├── .github/workflows/
│   └── publish-npm.yml       ← auto-publish on GitHub release
└── README.md
```

---

## Contributing

1. Fork the repo
2. Add your skill under `skills/<name>/SKILL.md`
3. Open a pull request

See the [SKILL.md format guide](#skill-format) below.

### SKILL.md Format

```yaml
---
name: skill-name
description: One-line description used for auto-invocation
allowed-tools:
  - Read
  - Edit
when_to_use: "Use when the user wants to... Examples: '...', '...'."
argument-hint: "[optional args]"
context: inline  # or fork
---

# Skill Title

Skill content here...
```

---

## License

MIT © [akufikri](https://github.com/akufikri)
