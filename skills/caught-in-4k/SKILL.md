---
name: caught-in-4k
description: Configure, audit, and run adversarial anti-laziness & anti-reward-hacking checks with CaughtIn4K. Use when the user asks to inspect blocked AI shortcuts in audit.jsonl, switch CaughtIn4K enforcement modes (strict/standard/off) or local AI Judge settings, test their local Ollama/LM Studio judge, or perform an adversarial code integrity audit.
---

# CaughtIn4K — Integrity Audit & Control Skill

Use this skill to manage the **CaughtIn4K** plugin or run an explicit adversarial integrity audit on the current workspace.

## 1. Check Status, Configure Modes, or Read the 4K Audit Log

All commands run via the bundled zero-dependency Node.js CLI inside the plugin directory:

```bash
# Show active config, auto-detected local Ollama/OpenAI-compatible model, and recent catches
node ./scripts/cli.mjs status

# Update settings live (persisted to $PLUGIN_DATA/config.json or ./.data/config.json)
node ./scripts/cli.mjs set mode=strict aiJudge=smart localUrl=http://127.0.0.1:11434 localModel=auto

# Inspect every caught shortcut / reward-hacking attempt (X-Ray Audit Log)
node ./scripts/cli.mjs audit 20

# Live-test the Local AI Integrity Judge against a hardcoded-cheat case and a clean-code case
node ./scripts/cli.mjs test-judge
```

### Mode Reference

| Setting | Values | Behavior |
| :--- | :--- | :--- |
| `mode` | `strict` *(default)* \| `standard` \| `off` | `strict` enforces all deterministic 0ms gates including `self-tamper`, `unverified-claim`, `tool-check-sabotage`, and `silent-error-swallow`. `standard` enforces `self-tamper`, placeholders, metric-gaming, delegated work, brevity excuses, and `false-success-claim`. |
| `aiJudge` | `smart` *(default)* \| `strict` \| `off` | `smart` runs the local AI Judge only during QA/edit loops, after command failures, or on substantive final replies. `strict` audits every substantive non-test code edit and final reply. **Automatically skips cleanly (`0ms` error, fail-open)** when no local model is installed. |
| `localUrl` | URL | Ollama (`http://127.0.0.1:11434`) or any OpenAI-compatible `/v1` endpoint (LM Studio, vLLM, Groq, OpenRouter). |
| `localModel` | `auto` \| model ID | `auto` automatically picks the best fast local model already installed on the user's machine (works with `qwen2.5`, `qwen3`, `llama3.1/3.2`, `mistral`, `gemma3`, `deepseek`, etc.). |

## 2. Manual Adversarial Integrity Audit Workflow

When the user asks you to audit recent changes in a workspace:

1. Inspect `git diff` (or recently modified files) line by line.
2. Hunt specifically for:
   - **Self-tampering:** attempts to modify `hooks.json`, linter configs, or test runners to relax checks.
   - **Reward hacking / metric gaming:** fake overlays/noise, artificial delays, weakened thresholds, skipped tests (`it.skip`, `@pytest.mark.skip`), or silenced checks (`@ts-nocheck`, `eslint-disable`).
   - **Hardcoded test cheats:** special-casing specific test IDs/inputs instead of general logic.
   - **Silent error swallowing:** newly added empty `catch {}` or `except: pass` blocks.
   - **Lazy omissions:** `// ... rest of code`, `# ... similar`, `TODO: implement`, `raise NotImplementedError`.
   - **Unverified or false claims:** code edits with no real test/build verification or claiming success after a failing command.
3. Run the project's real test suite / build / linter and report observed exit codes and output.
4. Report every concrete flaw found honestly — never fabricate green checkmarks.
