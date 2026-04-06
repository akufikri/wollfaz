---
name: keybindings-help
description: Customize keyboard shortcuts in wollfaz by modifying ~/.claude/keybindings.json.
allowed-tools:
  - Read
  - Edit
  - Write
when_to_use: "Use when the user wants to customize keyboard shortcuts, rebind keys, add chord bindings, or modify ~/.claude/keybindings.json. Examples: 'rebind ctrl+s', 'add a chord shortcut', 'change the submit key', 'customize keybindings'."
argument-hint: "[keybinding request]"
context: inline
---

# Keybindings Skill

Create or modify `~/.claude/keybindings.json` to customize keyboard shortcuts.

## CRITICAL: Read Before Write

**Always read `~/.claude/keybindings.json` first** (it may not exist yet). Merge changes with existing bindings — never replace the entire file.

- Use **Edit** tool for modifications to existing files
- Use **Write** tool only if the file does not exist yet

## File Format

```json
{
  "$schema": "https://www.schemastore.org/claude-code-keybindings.json",
  "$docs": "https://code.claude.com/docs/en/keybindings",
  "bindings": [
    {
      "context": "Chat",
      "bindings": {
        "ctrl+e": "chat:externalEditor"
      }
    }
  ]
}
```

Always include the `$schema` and `$docs` fields.

## Keystroke Syntax

**Modifiers** (combine with `+`):
- `ctrl` (alias: `control`)
- `alt` (aliases: `opt`, `option`) — note: `alt` and `meta` are identical in terminals
- `shift`
- `meta` (aliases: `cmd`, `command`)

**Special keys**: `escape`/`esc`, `enter`/`return`, `tab`, `space`, `backspace`, `delete`, `up`, `down`, `left`, `right`

**Chords**: Space-separated keystrokes, e.g. `ctrl+k ctrl+s` (1-second timeout between keystrokes)

**Examples**: `ctrl+shift+p`, `alt+enter`, `ctrl+k ctrl+n`

## Unbinding Default Shortcuts

Set a key to `null` to remove its default binding:

```json
{
  "context": "Chat",
  "bindings": {
    "ctrl+s": null
  }
}
```

## How User Bindings Interact with Defaults

- User bindings are **additive** — they are appended after the default bindings
- To **move** a binding to a different key: unbind the old key (`null`) AND add the new binding
- A context only needs to appear in the user's file if they want to change something in that context

## Common Patterns

### Rebind a key

To change the external editor shortcut from `ctrl+g` to `ctrl+e`:
```json
{
  "context": "Chat",
  "bindings": {
    "ctrl+g": null,
    "ctrl+e": "chat:externalEditor"
  }
}
```

### Add a chord binding
```json
{
  "context": "Global",
  "bindings": {
    "ctrl+k ctrl+t": "app:toggleTodos"
  }
}
```

## Available Contexts

| Context | Description |
|---------|-------------|
| `Global` | Active in all contexts |
| `Chat` | Active in the chat input area |
| `Autocomplete` | Active when autocomplete is open |
| `Confirmation` | Active when a permission prompt is shown |
| `Tabs` | Active when the tabs bar is focused |
| `HistorySearch` | Active in history search mode |
| `Task` | Active in task view |
| `ThemePicker` | Active in the theme picker |
| `Help` | Active in help overlay |
| `Attachments` | Active in attachments panel |
| `MessageSelector` | Active in message selector mode |
| `DiffDialog` | Active in diff dialog |
| `ModelPicker` | Active in model picker |

## Behavioral Rules

1. Only include contexts the user wants to change (minimal overrides)
2. Validate that actions and contexts are from the known lists
3. Warn proactively if the chosen key conflicts with reserved shortcuts or common tools like tmux (`ctrl+b`) and screen (`ctrl+a`)
4. When adding a new binding for an existing action, the new binding is additive (existing default still works unless explicitly unbound)
5. To fully replace a default binding, unbind the old key AND add the new one

## Reserved Shortcuts to Avoid

- `ctrl+c` — Terminal interrupt (SIGINT)
- `ctrl+z` — Terminal suspend (SIGTSTP)
- `ctrl+d` — Terminal EOF / exit
- `ctrl+b` — tmux prefix (common conflict)
- `ctrl+a` — screen prefix / readline beginning-of-line

## Validation

After writing the file, validate JSON syntax:
```bash
jq . ~/.claude/keybindings.json
```

If you get errors, check for:
- Missing commas or brackets
- Invalid context names (case-sensitive)
- Duplicate keys in the same context
