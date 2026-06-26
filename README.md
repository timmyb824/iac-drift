# iac-drift

A CLI tool that detects infrastructure drift across OpenTofu module directories and sends notifications when changes are found.

## How it works

For each configured path, `iac-drift`:

1. Runs `tofu init` (idempotent — skips re-download if already initialised)
2. Runs `tofu plan -detailed-exitcode`
3. Checks the exit code:
   - `0` → no drift, move on silently
   - `2` → drift detected, parse the plan summary, send notifications
   - `1` → plan error, send notifications
4. Exits `0` if all paths are clean, `1` if any drift or errors were found

Paths are checked in parallel up to the configured `concurrency` limit (default: `3`).

## Requirements

- Node.js ≥ 18
- pnpm
- `tofu` available on `$PATH`

## Installation

```bash
pnpm install
pnpm build
```

To use the CLI globally via the `bin` entry:

```bash
pnpm link --global
```

## Usage

```
iac-drift [options]

Options:
  -c, --config <path>       Path to the YAML config file (default: ./iac-drift.yaml)
  -f, --log-format <format> Log output format: pretty or json (default: pretty)
  -V, --version             output the version number
  -h, --help                display help for command
```

### Examples

```bash
# Use default config location
iac-drift

# Specify a config file
iac-drift --config /etc/iac-drift/config.yaml

# JSON output (for log aggregators like Loki)
iac-drift --log-format json

# Development (no build step)
pnpm dev -- --config ./iac-drift.yaml
```

### Cron example

```cron
0 * * * * cd /opt/iac-drift && iac-drift --log-format json >> /var/log/iac-drift.log 2>&1
```

## Configuration

Copy `iac-drift.example.yaml` to `iac-drift.yaml` and adjust:

```yaml
concurrency: 3

paths:
  - path: /path/to/infra/production
    name: production
  - path: /path/to/infra/staging
    name: staging

notifications:
  - type: slack
    webhook_url: ${SLACK_WEBHOOK_URL}
  - type: telegram
    bot_token: ${TELEGRAM_BOT_TOKEN}
    chat_id: "123456789"
  - type: pushover
    user_key: ${PUSHOVER_USER_KEY}
    api_token: ${PUSHOVER_API_TOKEN}
  - type: webhook
    url: https://example.com/hooks/iac-drift
    headers:
      Authorization: Bearer ${WEBHOOK_TOKEN}
```

String values support `${ENV_VAR}` interpolation — the variable must be set in the environment at runtime.

## Notification providers

| Type | Required fields |
|---|---|
| `slack` | `webhook_url` |
| `telegram` | `bot_token`, `chat_id` |
| `pushover` | `user_key`, `api_token` |
| `webhook` | `url` (optional: `method`, `headers`) |

## Exit codes

| Code | Meaning |
|---|---|
| `0` | All paths clean |
| `1` | One or more paths have drift or errors |
