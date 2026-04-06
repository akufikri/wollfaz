---
name: loop
description: Run a prompt or slash command on a recurring interval (e.g. /loop 5m /foo, defaults to 10m)
allowed-tools:
  - CronCreate
  - CronDelete
  - CronList
when_to_use: "When the user wants to set up a recurring task, poll for status, or run something repeatedly on an interval (e.g. 'check the deploy every 5 minutes', 'keep running /babysit-prs'). Do NOT invoke for one-off tasks."
argument-hint: "[interval] <prompt>"
context: inline
---

# /loop — Schedule a Recurring Prompt

Run a prompt or slash command on a recurring interval.

**Intervals:** `Ns`, `Nm`, `Nh`, `Nd` (e.g. `5m`, `30m`, `2h`, `1d`). Minimum granularity is 1 minute.
If no interval is specified, defaults to `10m`.

**Examples:**
```
/loop 5m /babysit-prs
/loop 30m check the deploy
/loop 1h /standup
/loop check the deploy          (defaults to 10m)
/loop check the deploy every 20m
```

## Parsing (in priority order)

1. **Leading token**: if the first whitespace-delimited token matches `^\d+[smhd]$` (e.g. `5m`, `2h`), that's the interval; the rest is the prompt.
2. **Trailing "every" clause**: otherwise, if the input ends with `every <N><unit>` or `every <N> <unit-word>` (e.g. `every 20m`, `every 5 minutes`), extract that as the interval. Only match when what follows "every" is a time expression — `check every PR` has no interval.
3. **Default**: otherwise, interval is `10m` and the entire input is the prompt.

If the resulting prompt is empty, show usage and stop — do not call CronCreate.

**Parsing examples:**
- `5m /babysit-prs` → interval `5m`, prompt `/babysit-prs` (rule 1)
- `check the deploy every 20m` → interval `20m`, prompt `check the deploy` (rule 2)
- `run tests every 5 minutes` → interval `5m`, prompt `run tests` (rule 2)
- `check the deploy` → interval `10m`, prompt `check the deploy` (rule 3)
- `check every PR` → interval `10m`, prompt `check every PR` (rule 3 — "every" not followed by time)

## Interval → Cron Expression

Supported suffixes: `s` (seconds, rounded up to nearest minute, min 1), `m` (minutes), `h` (hours), `d` (days).

| Interval pattern      | Cron expression     | Notes                                    |
|-----------------------|---------------------|------------------------------------------|
| `Nm` where N ≤ 59    | `*/N * * * *`       | every N minutes                          |
| `Nm` where N ≥ 60    | `0 */H * * *`       | round to hours (H = N/60)               |
| `Nh` where N ≤ 23    | `0 */N * * *`       | every N hours                            |
| `Nd`                 | `0 0 */N * *`       | every N days at midnight                 |
| `Ns`                 | treat as `ceil(N/60)m` | cron minimum granularity is 1 minute  |

**If the interval doesn't cleanly divide its unit** (e.g. `7m`, `90m`), pick the nearest clean interval and tell the user what you rounded to before scheduling.

## Action

1. Call `CronCreate` with:
   - `cron`: the cron expression from the table above
   - `prompt`: the parsed prompt, verbatim (slash commands passed through unchanged)
   - `recurring`: `true`
2. Briefly confirm: what's scheduled, the cron expression, the human-readable cadence, that recurring tasks auto-expire after 7 days, and that they can cancel sooner with `CronDelete` (include the job ID).
3. **Then immediately execute the parsed prompt now** — don't wait for the first cron fire.

## Input

`$args`
