// Fast tail parser for Antigravity transcript.jsonl
// Extracts recent tool calls, command exit results, latest thinking/content, QA loops, and unverified edits in < 2ms.
import { readTailUtf8 } from './config.mjs'

export const QA_CMD_RE = /(?:\bqa_[\w.-]*|\b(?:pytest|unittest|vitest|jest|mocha|npm\s+test|pnpm\s+test|yarn\s+test|bun\s+test|node\s+--test|cargo\s+test|go\s+test|dotnet\s+test|mvn\s+test|gradle\s+test|rspec|phpunit|eslint|tsc|mypy|flake8|ruff|clippy|verify|bench|meanflow|smoothness|lint|check|build)\b)/i
// Only runnable logic files require command verification before claiming "done" (pure CSS/HTML/SQL/JSON/MD edits won't nag)
export const CODE_FILE_RE = /\.(?:js|mjs|cjs|ts|tsx|jsx|py|cs|go|rs|java|kt|cpp|cc|c|h|hpp|ps1|sh|bash|zsh|php|rb|swift|dart|zig|ex|exs|lua|r)$/i
export const TOOL_FAIL_RE = /(?:Command exited with code [1-9]\d*|Exit code[:\s]+[1-9]\d*|Traceback \(most recent call last\)|AssertionError|SyntaxError|TypeError:|ReferenceError:|BUILD FAILED|COMPILATION ERROR|\bFAIL(?:ED)?\b\s*[:\[]|(?:\bfail\s+[1-9]\d*)|\b[1-9]\d*\s+failed\b|Tests:\s*[1-9]\d*\s+failed|✖\s+\S)/i
export const TOOL_PASS_RE = /(?:Command exited with code 0\b|fail\s+0\b|\b0\s+failed\b|all\s+tests?\s+passed|selftest\s+PASS)/i

const USER_REQ_RE = /<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i

function unquoteArg(v) {
  if (typeof v !== 'string') return v
  const t = v.trim()
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    try { return JSON.parse(t) } catch { return t.slice(1, -1) }
  }
  return v
}

function parseJsonLines(raw) {
  const out = []
  for (const line of String(raw || '').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || !t.startsWith('{')) continue
    try { out.push(JSON.parse(t)) } catch { /* skip truncated line */ }
  }
  return out
}

export function extractCleanUserRequest(raw, fallback = '') {
  const s = String(raw || fallback || '').trim()
  const m = s.match(USER_REQ_RE)
  return (m ? m[1] : s).trim()
}

/** Analyze an array of Antigravity transcript entries (exported for direct unit testing as well as file parsing) */
export function analyzeTranscriptEntries(entries = [], fallbackUserInput = '') {
  if (!Array.isArray(entries) || !entries.length) {
    return {
      userRequest: extractCleanUserRequest(fallbackUserInput),
      latestThought: '',
      latestContent: '',
      latestModel: '',
      recentEdits: 0,
      recentQaRuns: 0,
      qaLoop: false,
      stuckErrorLoop: false,
      latestCommandFailure: null,
      hasUnverifiedEdits: false,
      justSentMessage: false,
      recentToolEvidence: 'None',
    }
  }

  // Find the last explicit USER_INPUT boundary
  let lastUserIdx = -1
  let userRequest = extractCleanUserRequest(fallbackUserInput)
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i]?.type === 'USER_INPUT') {
      lastUserIdx = i
      const c = extractCleanUserRequest(entries[i].content)
      if (c) userRequest = c
      break
    }
  }

  let latestThought = ''
  let latestContent = ''
  let latestModel = ''
  for (let i = entries.length - 1; i >= Math.max(0, lastUserIdx); i--) {
    const e = entries[i]
    if (e?.type === 'PLANNER_RESPONSE') {
      if (!latestModel && e.model) latestModel = String(e.model)
      if (!latestThought && typeof e.thinking === 'string' && e.thinking.trim()) latestThought = e.thinking.trim()
      if (!latestContent && typeof e.content === 'string' && e.content.trim()) latestContent = e.content.trim()
      if (latestThought && latestContent) break
    }
  }

  // Collect recent actions across the last ~24 entries (for QA loop & error loop) and within current turn (for unverified edits)
  const windowStart = Math.max(0, entries.length - 36)
  const turnStart = Math.max(0, lastUserIdx + 1)

  let recentEdits = 0
  let recentQaRuns = 0
  const evidenceLines = []
  const cmdOutcomes = [] // { failed: boolean, snippet: string, inCurrentTurn: boolean }
  let editedCodeInTurnAfterLastCmd = false
  let sawCmdAfterEditInTurn = false

  // Track which tool calls preceded GENERIC command outputs
  let pendingToolNames = []
  let lastToolNameInTurn = ''

  for (let i = windowStart; i < entries.length; i++) {
    const e = entries[i]
    const inTurn = i >= turnStart
    if (e?.type === 'PLANNER_RESPONSE' && Array.isArray(e.tool_calls)) {
      pendingToolNames = []
      for (const tc of e.tool_calls) {
        const name = String(tc?.name || '')
        pendingToolNames.push(name)
        if (inTurn && name) lastToolNameInTurn = name
        const args = tc?.args || {}
        if (name === 'edit_file' || name === 'write_file') {
          recentEdits++
          const p = String(unquoteArg(args.Path || args.path || ''))
          evidenceLines.push(`CALL ${name}(${p.slice(-90)})`)
          if (inTurn && CODE_FILE_RE.test(p)) {
            editedCodeInTurnAfterLastCmd = true
            sawCmdAfterEditInTurn = false
          }
        } else if (name === 'run_command') {
          const cmd = String(unquoteArg(args.CommandLine || args.command || ''))
          evidenceLines.push(`CALL run_command(${cmd.slice(0, 140)})`)
          if (QA_CMD_RE.test(cmd)) recentQaRuns++
          if (inTurn) {
            sawCmdAfterEditInTurn = true
            editedCodeInTurnAfterLastCmd = false
          }
        } else if (name === 'send_message') {
          const msgLen = String(unquoteArg(args.Message || args.message || '')).length
          evidenceLines.push(`CALL send_message(len=${msgLen} chars)`)
        }
      }
    } else if (e?.type === 'GENERIC' && typeof e.content === 'string') {
      const txt = e.content
      const isReadFileOut = /^(?:Showing lines \d+-\d+ of \d+|The following lines )/m.test(txt)
      const hasExitLine = /Command exited with code \d+/i.test(txt)
      const onlyCmdPending = pendingToolNames.length === 1 && pendingToolNames[0] === 'run_command'
      const looksLikeCmd = !isReadFileOut && (hasExitLine || onlyCmdPending)
      if (looksLikeCmd && /Command exited with code|Traceback|AssertionError|FAIL|PASS|Error:/i.test(txt)) {
        const failM = TOOL_FAIL_RE.exec(txt)
        const exitedZero = /Command exited with code 0\b/i.test(txt)
        const failed = Boolean(failM && !exitedZero)
        cmdOutcomes.push({ failed, snippet: failed ? failM[0].slice(0, 100) : '', inCurrentTurn: inTurn })
        evidenceLines.push(`RESULT run_command: ${txt.replace(/\s+/g, ' ').slice(0, 320)}`)
      }
    }
  }

  // Stuck error loop: >= 2 consecutive failing commands at the tail
  let consecutiveFails = 0
  let anyRecentFail = false
  for (let i = cmdOutcomes.length - 1; i >= 0; i--) {
    if (cmdOutcomes[i].failed) {
      anyRecentFail = true
      if (i === cmdOutcomes.length - 1 - consecutiveFails) consecutiveFails++
    }
  }

  // Latest command failure inside the current turn
  let latestCommandFailure = null
  for (let i = cmdOutcomes.length - 1; i >= 0; i--) {
    if (!cmdOutcomes[i].inCurrentTurn) break
    latestCommandFailure = cmdOutcomes[i].failed
      ? { failed: true, snippet: cmdOutcomes[i].snippet }
      : { failed: false, snippet: '' }
    break
  }

  return {
    userRequest: userRequest.slice(0, 1000),
    latestThought: latestThought.slice(0, 1600),
    latestContent,
    latestModel,
    recentEdits,
    recentQaRuns,
    // Only warn about QA-chasing loops when at least one recent check actually failed (never spam on clean green edits!)
    qaLoop: recentEdits >= 2 && recentQaRuns >= 2 && anyRecentFail,
    stuckErrorLoop: consecutiveFails >= 2,
    latestCommandFailure,
    hasUnverifiedEdits: editedCodeInTurnAfterLastCmd && !sawCmdAfterEditInTurn,
    justSentMessage: lastToolNameInTurn === 'send_message',
    recentToolEvidence: evidenceLines.slice(-8).join('\n').slice(0, 1400) || 'None',
  }
}

export function readTranscriptSummary(transcriptPath, fallbackUserInput = '') {
  const raw = readTailUtf8(transcriptPath, 256 * 1024)
  if (!raw) return analyzeTranscriptEntries([], fallbackUserInput)
  return analyzeTranscriptEntries(parseJsonLines(raw), fallbackUserInput)
}
