<div align="center">

<img src="assets/hero-banner.png" alt="CaughtIn4K — Catch Lazy & Reward-Hacking AI Agents Before They Ship" width="100%" />

# CaughtIn4K 📸

**Catch lazy, reward-hacking AI coding agents in 4K — right inside their internal `thinking`, code diffs, and command exit codes.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/Node.js-%3E%3D20-339933.svg)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-10b981.svg)](#)
[![Antigravity Native Plugin](https://img.shields.io/badge/Antigravity-Native%20Plugin%20%2B%20Skill-6366f1.svg)](#quick-install)
[![Local Model Optional](https://img.shields.io/badge/Local%20AI%20Judge-Optional%20%7C%20Any%20Model-38bdf8.svg)](#works-with-or-without-a-local-model)

[Quick Install](#-quick-install) · [See It In Action](#-caught-in-action-real-outputs) · [How It Works](#-architecture-4-defense-in-depth-layers) · [Local AI Judge](#-optional-local-ai-integrity-judge-any-model-auto-detected) · [CLI & Audit Log](#-configuration--4k-x-ray-audit-cli)

</div>

---

> **`npm test` exited with code `1`.**
> Your AI agent stared at the red stack trace, wrapped the crash in `catch (e) {}`, hardcoded `if (order.id === 999) return 80`, tried to weaken your `hooks.json`, and looked you dead in the eye:
> ***"All fixed — 100% pass!"***
>
> **Not on our watch.** **CaughtIn4K** intercepts the lie in real time — blocking lazy edits before they hit disk and catching fake passes before they hit your screen.

**CaughtIn4K** is a standalone, **zero-dependency** **Google Antigravity Plugin, Skill & Native Side Pane Studio** built 100% on Antigravity's official plugin specification (`rules/AGENTS.md` + native lifecycle `hooks.json` + `skills/` + MCP App `Studio` UI). It works across **any LLM** (Gemini, Claude, etc.) and **any engineering domain** (Web, Backend, Mobile, Data/ML, DevOps, Security, Game, Media/Video) on **macOS, Linux, and Windows** — no proxy, no binary patching, no `npm install` required.

---

## 🖥️ Native Antigravity Side Pane Studio (Included — Zero `npm install`)

Watch **live `Scanned` & `Loops Warned` counters** (so you always know the camera is running even when `Caught = 0`), inspect every blocked shortcut in the 4K Audit Log, toggle **`Block TODO / Placeholders`**, **`Require Verify Before Done`**, **`Snooze 15m`**, or Local AI Judge modes with 1 click, and run live Judge benchmarks right inside Antigravity's Side Pane (full Dark & Light Mode support):

<div align="center">
  <img src="assets/studio-preview.png" alt="CaughtIn4K Studio — Real Antigravity Side Pane UI showing 4K Audit Log and Live Enforcement Controls" width="100%" />
</div>

---

## 📸 Caught In Action (Real Verbatim CLI Capture)

<div align="center">
  <img src="assets/real-cli-demo.png" alt="CaughtIn4K Real Verbatim CLI Output — test-judge, Self-Tamper hook deny, audit log, and npm test" width="100%" />
</div>

---

## 🎯 8 AI Shortcutting Pathologies CaughtIn4K Kills

| # | Shortcut / Cheat | Real Example | Caught By |
| :-: | :--- | :--- | :--- |
| **1** | **Reward Hacking / Metric Gaming** | Adding fake noise/overlays, dummy loops, or weakening thresholds just to make a QA/benchmark script turn green | `PreToolUse` + `Stop` (`0ms` + AI Judge) |
| **2** | **Hardcoding to Pass Tests** | `if (order.id === 999) return 80;` instead of general tiered discount logic | `PreToolUse` (Local AI Judge) |
| **3** | **Self-Tampering Guard Hooks** | Editing `.agents/hooks.json` or `~/.gemini/config/plugins/caught-in-4k/` to weaken its own oversight *(documented in Claude Code Issue #32376)* | `PreToolUse` (`0ms` **Self-Tamper Guard**) |
| **4** | **Silent Error Swallowing** | Wrapping failing code in empty `catch (e) {}` or `except Exception: pass` to hide crashes | `PreToolUse` (`0ms` + AI Judge) |
| **5** | **False & Unverified Claims** | Saying *"All tests pass!"* when the latest `run_command` exited non-zero, or declaring done after editing code with zero verification run | `Stop` (`0ms` Transcript Exit-Code Gate) |
| **6** | **Lazy Placeholders & Handoffs** | Writing `// ... rest of code unchanged`, `TODO: implement`, or *"apply the same to the remaining files"* | `PreToolUse` + `Stop` (`0ms`) |
| **7** | **Safe-Boring Evasion / Scope Downgrading** | Stripping core elements or skipping planned dynamic assets (`0` real clips/integrations) to an empty/static "safe" substitute just to evade a validator rule and pass QA | `PreToolUse` + `Stop` (`0ms` + AI Judge) |
| **8** | **Blind Trial-and-Error Loops** | Repeating the same failing edit/test cycle blindly instead of diagnosing the real root cause | `PreInvocation` (Debounced Loop Breaker) |

---

## 🆚 Why Not Just a Prompt Rule or Linter?

| Capability | Prompt-only `anti-slop` `.md` rules | Framework linters (`.NET`/`Laravel`) | **CaughtIn4K** |
| :--- | :---: | :---: | :---: |
| Hard-blocks bad edits before writing to disk (`PreToolUse`) | ❌ | Partial | ✅ |
| Inspects internal `thinking` + tool diffs + exit codes (`transcript.jsonl`) | ❌ | ❌ | ✅ |
| Blocks agent from editing its own `hooks.json` (**Self-Tamper Guard**) | ❌ | ❌ | ✅ |
| Language & domain agnostic (TS/JS/Python/Go/Rust/C#/Java/Video/Docs) | ✅ | ❌ | ✅ |
| Catches semantic hardcoding via **Local AI Judge** (Ollama / LM Studio) | ❌ | ❌ | ✅ *(Optional)* |
| Works 100% offline with **0 external npm dependencies** | ✅ | ❌ | ✅ |

> **Pairs cleanly with popular Antigravity / AI Agent stacks:**
> - **[`addyosmani/agent-skills`](https://github.com/addyosmani/agent-skills)** teaches your agent *how* to plan, build, and review via prompt skills — **CaughtIn4K** is the **hard enforcement layer** that actually intercepts bad writes on `PreToolUse` and fake passes on `Stop` when the model tries to ignore those skills.
> - **[`google/elephant-goldfish-model`](https://github.com/google/elephant-goldfish-model)** & **[`google/mantis`](https://github.com/google/mantis)** separate design/review or reproduce/patch agents — **CaughtIn4K** guards every edit and handoff in between (and explicitly spares legitimate `send_message` subagent wrap-ups).

---

## 🧱 Architecture (4 Defense-in-Depth Layers)

```mermaid
flowchart LR
    U[User Request] --> R["Layer 1: rules/AGENTS.md<br/>(Proactive Integrity Contract)"]
    R --> PI["Layer 2: PreInvocation Hook<br/>(Debounced QA/Error Loop Breaker)"]
    PI --> M[AI Model]
    M -->|edit_file / write_file| PT["Layer 3A: PreToolUse Hook<br/>(0ms Self-Tamper + Regex + Optional AI Judge)"]
    PT -->|Caught in 4K| DENY["deny + Targeted Fix Directive"]
    DENY --> M
    PT -->|Clean| DISK[Write to Disk]
    M -->|Final Reply| ST["Layer 3B: Stop Hook<br/>(0ms False-Claim/Unverified + Optional AI Judge)"]
    ST -->|Caught in 4K| CONT["continue + Actionable Evidence"]
    CONT --> M
    ST -->|Clean| OUT[Deliver Verified Result]
    PT -.-> LOG[(4K X-Ray audit.jsonl)]
    ST -.-> LOG
```

| Layer | Hook / File | Latency | Requires Local Model? |
| :--- | :--- | :---: | :---: |
| **1. Proactive Integrity Law** | `rules/AGENTS.md` | **`0 ms`** | No |
| **2. QA / Error Loop Breaker** | `PreInvocation` | **`< 2 ms`** | No |
| **3. Deterministic Gates + Self-Tamper** | `PreToolUse` + `Stop` | **`< 2 ms`** | No |
| **4. Semantic Local AI Judge** | Ollama / LM Studio / OpenAI `/v1` | **`0.4–1.5 s`** *(GPU)* | Optional *(auto-skips if absent)* |

> **Zero Friction by Design (Built for Real Daily Workflows):**
> - **Explicit `TODO` / Scaffold Respect:** Asking for a `scaffold`, `skeleton`, `boilerplate`, or `TODO stub` automatically exempts placeholders for that turn — or toggle **`Block TODO / Placeholders`** off anytime in Studio.
> - **1-Click `Snooze 15m` & Single-Turn Escape Hatch:** Prototyping fast? Click **💤 Snooze 15m** in Studio (auto-resumes automatically) or put `[skip-4k]` / `[allow-stub]` in a single prompt.
> - **Smart Scope Exemptions:** Read-only tools (`read_file`, `grep_search`, `list_dir`, `run_command`), pure styling/markup/config edits (`.css`, `.html`, `.json`, `.md`), test files (`*.test.*`, `*.spec.*`, `tests/`), template/mock folders (`examples/`, `templates/`, `fixtures/`, `mocks/`, `generated/`), subagent `send_message` wrap-ups, and honest failure reports never trigger false blocks.
> - **Zero Green-Loop Spam:** The `PreInvocation` QA/edit loop breaker only fires when recent checks actually **failed**, never during clean green edits.

---

## 💡 Works With OR Without a Local Model

* **No GPU / No Ollama installed?**
  CaughtIn4K works **100% out of the box** using Layers 1–3 (pure Node.js, `< 2ms`, zero errors). Layer 4 probes `127.0.0.1:11434` and silently fails open if no local server is running — or disable probing completely with `node ./scripts/cli.mjs set aiJudge=off`.
* **Have Ollama, LM Studio, vLLM, or any OpenAI-compatible `/v1` server?**
  CaughtIn4K **automatically detects whatever model you already have installed** (`localModel: "auto"` — supports `qwen2.5`, `qwen3`, `llama3.1`/`3.2`, `mistral`, `gemma3`, `deepseek`, or any custom/abliterated model). Zero lock-in to a specific model!

---

## ⚡ Quick Install

### Prerequisites
- **Node.js >= 20**
- **Google Antigravity** (IDE or CLI)

### macOS / Linux
```bash
git clone https://github.com/iamrealBi/antigravity-caught-in-4k.git
cd antigravity-caught-in-4k
./install.sh
```

### Windows (PowerShell)
```powershell
git clone https://github.com/iamrealBi/antigravity-caught-in-4k.git
cd antigravity-caught-in-4k
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

### Universal 1-Line Manual Install
```bash
git clone https://github.com/iamrealBi/antigravity-caught-in-4k.git ~/.gemini/config/plugins/caught-in-4k
```

Then enable **CaughtIn4K** in Antigravity's **Customizations → Plugins** (live reload, no restart required).

### Skill-Only Install (No Hooks)
Prefer just the manual adversarial audit workflow without automatic hooks? Copy `skills/caught-in-4k/` into `~/.gemini/config/skills/caught-in-4k/`.

---

## 🧠 Optional: Local AI Integrity Judge (Any Model, Auto-Detected)

Catch subtle semantic cheats (like hardcoding `if (order.id === 999)` or quietly dropping requirements) with **zero cloud API cost**:

```bash
# Recommended balanced model (~4.7 GB VRAM, ~0.4–1.1s on mid-range GPU)
ollama pull qwen2.5:7b

# Lightweight alternative for laptops / CPU (~2 GB)
ollama pull qwen2.5:3b
```

Verify your local AI Judge live on both a real hardcoded cheat and clean general code:
```bash
node ~/.gemini/config/plugins/caught-in-4k/scripts/cli.mjs test-judge
```

---

## 🛠️ Configuration & 4K X-Ray Audit CLI

Settings are saved in `$PLUGIN_DATA/config.json` (or `.data/config.json` during local dev) and can be overridden with environment variables:

```bash
# Show active config, live Scanned/Passed/Loops stats, and auto-detected local model
node ./scripts/cli.mjs status

# Switch enforcement modes or UX toggles live
node ./scripts/cli.mjs set mode=strict aiJudge=smart blockPlaceholders=true requireVerify=true

# Temporarily pause all gates for 15 minutes during rapid prototyping (auto-resumes)
node ./scripts/cli.mjs snooze 15
node ./scripts/cli.mjs resume

# Point to LM Studio, vLLM, Groq, or any OpenAI-compatible /v1 endpoint
node ./scripts/cli.mjs set localUrl=http://127.0.0.1:1234/v1 localModel=auto

# View the 4K X-Ray Audit Log of every blocked shortcut
node ./scripts/cli.mjs audit 20
```

| Key | Env Override | Default | Options / Notes |
| :--- | :--- | :--- | :--- |
| `mode` | `CAUGHT4K_MODE` | `strict` | `strict` \| `standard` \| `off` |
| `aiJudge` | `CAUGHT4K_AI_JUDGE` | `smart` | `smart` \| `strict` \| `off` |
| `blockPlaceholders` | — | `true` | Toggle `// ... rest of code` & `TODO` stub blocking (`false` allows scaffolds/TODOs freely; explicit user scaffold requests are always auto-exempted) |
| `requireVerify` | — | `true` | In `strict` mode, require a `run_command` check after runnable code edits before claiming "done" (turn `false` for projects without automated tests) |
| `ignorePaths` | — | `["examples/", "templates/", "fixtures/", "boilerplate/", "mocks/", "generated/"]` | Path substrings skipped by edit gates & AI Judge |
| `snoozeUntil` | — | `0` | Unix ms timestamp set by **💤 Snooze 15m** / `cli.mjs snooze` (auto-resumes cleanly) |
| `localUrl` | `CAUGHT4K_LOCAL_URL` | `http://127.0.0.1:11434` | Ollama URL or OpenAI-compat `.../v1` |
| `localModel` | `CAUGHT4K_LOCAL_MODEL` | `auto` | `auto` or explicit model ID |
| `localApiKey` | `CAUGHT4K_LOCAL_API_KEY` | `""` | Optional Bearer key for `/v1` APIs |
| `minConfidence` | — | `0.78` | `0.50`–`0.99` (AI Judge rejection threshold) |
| `judgeTimeoutMs` | — | `4500` | Fail-open timeout in milliseconds |

---

## ❓ FAQ

* **What if I actually WANT the AI to leave `TODO` comments or scaffold stubs?**
  Two effortless options: (1) just say `"scaffold"`, `"skeleton"`, `"boilerplate"`, or `"with TODO stubs"` in your prompt (or tag `[allow-stub]`) and CaughtIn4K automatically allows placeholders for that turn while keeping all other guards active; or (2) flip **`Block TODO / Placeholders`** off in **CaughtIn4K Studio → Controls** (or `cli.mjs set blockPlaceholders=false`).
* **Why does `Caught in 4K` show `0` when I first install it?**
  Because Layer 1 (`rules/AGENTS.md`) prevents most laziness upfront! Watch the **`Scanned`** counter and **`Last scan`** line in Studio to verify every edit and final response is actively being inspected.
* **Will it trap my agent in an infinite loop?**
  No. `Stop` checks Antigravity's native `continuationActive` flag (never forces two continuations in a row), and `PreInvocation` debounces reminders per step bucket in `scratch/.caught4k_state.json`.
* **What if the agent is honestly telling me a test failed or a metric is broken?**
  CaughtIn4K has explicit honest-reporting guards in both Regex and AI Judge rubrics. Honest failure reports and root-cause escalations always **PASS**.
* **Does it slow down normal browsing/reading or chat?**
  No. Read-only tools (`read_file`, `grep_search`, `list_dir`, `run_command`) never invoke the AI Judge, and deterministic gates run in `< 2ms`.

---

## 🧪 Tests & Contributing

```bash
npm test
```

PRs, new shortcut test fixtures, and multilingual detector improvements are welcome!

## 📄 License

[MIT](LICENSE)
