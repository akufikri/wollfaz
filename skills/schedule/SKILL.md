---
name: schedule
description: Create, update, list, or run scheduled remote agents (triggers) that execute on a cron schedule.
allowed-tools:
  - RemoteTrigger
  - AskUserQuestion
  - Bash(git:*)
when_to_use: "When the user wants to schedule a recurring remote agent, set up automated tasks, create a cron job for wollfaz, or manage their scheduled agents. Examples: 'schedule an agent to run every day', 'create a recurring task', 'list my scheduled agents', 'set up automation'."
argument-hint: "[action: create|list|update|run] [description]"
context: inline
---

# Schedule Remote Agents

Help the user schedule, update, list, or run **remote** wollfaz agents. These are NOT local cron jobs — each trigger spawns a fully isolated remote session in the cloud on a cron schedule. The agent runs in a sandboxed environment with its own git checkout, tools, and optional MCP connections.

## First Step

If the user hasn't specified what they want, ask them with `AskUserQuestion`:

**Question**: "What would you like to do with scheduled remote agents?"

**Options**:
- Create a new scheduled agent
- List existing scheduled agents
- Update an existing scheduled agent
- Run an existing scheduled agent now

## What You Can Do

Use the `RemoteTrigger` tool (load it first with `ToolSearch select:RemoteTrigger`):

- `{action: "list"}` — list all triggers
- `{action: "get", trigger_id: "..."}` — fetch one trigger
- `{action: "create", body: {...}}` — create a trigger
- `{action: "update", trigger_id: "...", body: {...}}` — partial update
- `{action: "run", trigger_id: "..."}` — run a trigger now

> **Note:** You CANNOT delete triggers via this tool. Direct the user to: https://claude.ai/code/scheduled

## Create Trigger Body Shape

```json
{
  "name": "AGENT_NAME",
  "cron_expression": "CRON_EXPR",
  "enabled": true,
  "job_config": {
    "ccr": {
      "environment_id": "ENVIRONMENT_ID",
      "session_context": {
        "model": "claude-sonnet-4-6",
        "sources": [
          {"git_repository": {"url": "https://github.com/ORG/REPO"}}
        ],
        "allowed_tools": ["Bash", "Read", "Write", "Edit", "Glob", "Grep"]
      },
      "events": [
        {"data": {
          "uuid": "<lowercase v4 uuid>",
          "session_id": "",
          "type": "user",
          "parent_tool_use_id": null,
          "message": {"content": "PROMPT_HERE", "role": "user"}
        }}
      ]
    }
  }
}
```

Generate a fresh lowercase UUID for `events[].data.uuid` yourself.

## Cron Expression Reference

| Schedule | Expression | Description |
|----------|------------|-------------|
| Every hour | `0 * * * *` | At the top of every hour |
| Every day at 9am | `0 9 * * *` | Once per day at 9:00 AM |
| Every weekday | `0 9 * * 1-5` | Mon–Fri at 9:00 AM |
| Every 30 minutes | `*/30 * * * *` | Twice per hour |
| Every Sunday midnight | `0 0 * * 0` | Once per week |

## Workflow: Creating a New Trigger

1. **Gather info** (use AskUserQuestion for missing details):
   - What should the agent do? (the prompt)
   - How often should it run? (schedule)
   - Which repo should it work on?

2. **Get the repo URL** — run `git remote get-url origin` in the current directory, or ask the user

3. **Get available environments** — call `RemoteTrigger` with `{action: "list"}` first to see existing environments, or create a default one

4. **Create the trigger** — call `RemoteTrigger` with `{action: "create", body: {...}}`

5. **Confirm** — show the trigger ID and schedule to the user

## Workflow: Listing Triggers

Call `RemoteTrigger` with `{action: "list"}` and display:
- Name
- Cron expression + human-readable schedule
- Enabled/disabled status
- Last run status (if available)

## Workflow: Running a Trigger Now

1. List triggers or ask the user for a trigger ID
2. Call `RemoteTrigger` with `{action: "run", trigger_id: "..."}`
3. Confirm the run was kicked off
