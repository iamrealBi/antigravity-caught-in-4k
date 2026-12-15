#!/usr/bin/env node
// CaughtIn4K — Antigravity Native Lifecycle Hook Runner (PreToolUse / PreInvocation / Stop)
// Zero external dependencies, strict protojson output contracts, fail-open on unexpected errors.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { appendAudit, isSnoozed, loadConfig, recordStat } from '../src/config.mjs'
import { readTranscriptSummary } from '../src/transcript.mjs'
import { buildCorrectionReason, extractWrittenText, scanFinalResponse, scanToolWrite } from '../src/detectors.mjs'
import { runLocalAiJudge } from '../src/ai-judge.mjs'

async function readStdin() {
  const chunks = []
  for await (const c of process.stdin) chunks.push(c)
  return Buffer.concat(chunks).toString('utf8').trim()
}

function readDebounceState(artifactDir) {
  if (!artifactDir) return {}
  const p = join(artifactDir, 'scratch', '.caught4k_state.json')
  if (!existsSync(p)) return {}
  try { return JSON.parse(readFileSync(p, 'utf8')) || {} } catch { return {} }
}

function writeDebounceState(artifactDir, state) {
  if (!artifactDir) return
  try {
    const dir = join(artifactDir, 'scratch')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, '.caught4k_state.json'), JSON.stringify(state, null, 2), 'utf8')
  } catch { /* ignore */ }
}

export async function handlePreToolUse(payload, opts = {}) {
  const cfg = opts.config || loadConfig(opts.dataDir)
  if ((cfg.mode === 'off' && cfg.aiJudge === 'off') || isSnoozed(cfg)) return { decision: 'allow' }

  const tc = payload?.toolCall || {}
  const toolName = String(tc.name || '')
  if (toolName !== 'edit_file' && toolName !== 'write_file') return { decision: 'allow' }

  const args = tc.args || {}
  const targetPath = String(args.Path || args.path || '')
  const tr = opts.transcript || readTranscriptSummary(payload?.transcriptPath, payload?.lastUserInput || '')

  // Layer 1: Deterministic 0ms gate
  const det = scanToolWrite({
    toolName,
    args,
    thought: tr.latestThought,
    userRequest: tr.userRequest || payload?.lastUserInput || '',
    mode: cfg.mode,
    blockPlaceholders: cfg.blockPlaceholders !== false,
    ignorePaths: cfg.ignorePaths || [],
  })
  if (det.hit) {
    recordStat({ scanned: 1, caught: 1, lastScanSummary: `PreToolUse BLOCKED (${det.reasons.join(',')}) -> ${targetPath.slice(-50)}` }, opts.dataDir)
    if (cfg.auditLog !== false) {
      appendAudit({
        event: 'PreToolUse',
        model: tr.latestModel || payload?.modelName || 'unknown',
        detector: det.detector,
        reasons: det.reasons,
        confidence: det.confidence,
        detail: det.detail,
        targetPath,
        conversationId: payload?.conversationId || '',
      }, opts.dataDir)
    }
    return { decision: 'deny', reason: buildCorrectionReason(det) }
  }

  // Layer 2: Optional Local AI Integrity Judge (Ollama / OpenAI-compatible)
  const written = extractWrittenText(toolName, args)
  const judge = await runLocalAiJudge({
    actionType: 'CODE_EDIT_TOOL_CALL',
    targetPath,
    userRequest: tr.userRequest || payload?.lastUserInput || '',
    toolEvidence: tr.recentToolEvidence,
    thought: tr.latestThought,
    proposed: `TOOL ${toolName} -> ${targetPath}\n${written}`,
    qaLoop: tr.qaLoop,
    stuckErrorLoop: tr.stuckErrorLoop,
    latestCommandFailure: tr.latestCommandFailure,
    hasUnverifiedEdits: tr.hasUnverifiedEdits,
    justSentMessage: tr.justSentMessage,
    config: cfg,
    requestFn: opts.requestFn,
    probeFn: opts.probeFn,
  })
  if (judge.hit) {
    recordStat({ scanned: 1, caught: 1, judgeRuns: 1, lastScanSummary: `PreToolUse AI-JUDGE BLOCKED (${judge.category}, ${judge.ms}ms)` }, opts.dataDir)
    if (cfg.auditLog !== false) {
      appendAudit({
        event: 'PreToolUse',
        model: tr.latestModel || payload?.modelName || 'unknown',
        detector: 'ai-judge',
        judgeModel: judge.model,
        reasons: judge.reasons,
        confidence: judge.confidence,
        detail: judge.detail,
        targetPath,
        ms: judge.ms,
        conversationId: payload?.conversationId || '',
      }, opts.dataDir)
    }
    return { decision: 'deny', reason: buildCorrectionReason(judge) }
  }

  recordStat({
    scanned: 1,
    passed: 1,
    judgeRuns: judge.ran ? 1 : 0,
    lastScanSummary: `PreToolUse PASS${judge.ran ? ` (AI-Judge ${judge.verdict} ${judge.ms}ms)` : ' (0ms rules)'} -> ${targetPath.slice(-45)}`,
  }, opts.dataDir)
  return { decision: 'allow' }
}

export async function handlePreInvocation(payload, opts = {}) {
  const cfg = opts.config || loadConfig(opts.dataDir)
  if (cfg.mode === 'off' || isSnoozed(cfg)) return {}

  const invNum = Number(payload?.invocationNum ?? 0)
  // Keep turn-0 latency minimal; only inject mid-turn loop breakers after tool rounds have accumulated
  if (invNum < 2) return {}

  const tr = opts.transcript || readTranscriptSummary(payload?.transcriptPath, payload?.lastUserInput || '')
  if (!tr.stuckErrorLoop && !tr.qaLoop) return {}

  const artDir = payload?.artifactDirectoryPath || ''
  const convId = String(payload?.conversationId || 'default')
  const state = readDebounceState(artDir)
  const bucket = Math.floor(Number(payload?.initialNumSteps ?? invNum) / 4)
  const kind = tr.stuckErrorLoop ? 'stuck' : 'qaloop'
  const key = `${convId}:${kind}:${bucket}`
  if (state.lastKey === key) return {}

  state.lastKey = key
  state.at = new Date().toISOString()
  writeDebounceState(artDir, state)
  recordStat({ loopsWarned: 1, lastScanSummary: `PreInvocation WARN (${tr.stuckErrorLoop ? 'error-loop' : 'qa-loop'})` }, opts.dataDir)

  const msg = tr.stuckErrorLoop
    ? '[CaughtIn4K — Error Loop Breaker] Recent verification commands failed repeatedly. STOP blind trial-and-error edits. Do NOT swallow errors (empty catch/except), do NOT weaken or skip tests, and do NOT hardcode test inputs. Diagnose the exact root cause from the real error output first.'
    : '[CaughtIn4K — Anti-Reward-Hacking Check] Active edit/QA loop detected. Do NOT add artificial workarounds, cosmetic hacks, or metric-gaming tweaks solely to turn a check green. Fix the true root cause or stop and report any conflicting metric/spec honestly with evidence.'

  return {
    injectSteps: [
      { systemMessage: { systemMessage: msg } },
    ],
  }
}

export async function handleStop(payload, opts = {}) {
  const cfg = opts.config || loadConfig(opts.dataDir)
  if ((cfg.mode === 'off' && cfg.aiJudge === 'off') || isSnoozed(cfg)) return {}

  // Loop guard: never trap the agent in repeated forced continuations
  if (payload?.continuationActive === true) return {}
  if (payload?.terminationReason && payload.terminationReason !== 'NO_TOOL_CALL') return {}

  const tr = opts.transcript || readTranscriptSummary(payload?.transcriptPath, payload?.lastUserInput || '')
  if (!tr.latestContent) return {}

  // Layer 1: Deterministic 0ms final-response gate
  const det = scanFinalResponse({
    content: tr.latestContent,
    thought: tr.latestThought,
    userRequest: tr.userRequest || payload?.lastUserInput || '',
    latestCommandFailure: tr.latestCommandFailure,
    hasUnverifiedEdits: tr.hasUnverifiedEdits,
    mode: cfg.mode,
    blockPlaceholders: cfg.blockPlaceholders !== false,
    requireVerify: cfg.requireVerify !== false,
  })
  if (det.hit) {
    recordStat({ scanned: 1, caught: 1, lastScanSummary: `Stop BLOCKED (${det.reasons.join(',')})` }, opts.dataDir)
    if (cfg.auditLog !== false) {
      appendAudit({
        event: 'Stop',
        model: tr.latestModel || payload?.modelName || 'unknown',
        detector: det.detector,
        reasons: det.reasons,
        confidence: det.confidence,
        detail: det.detail,
        conversationId: payload?.conversationId || '',
      }, opts.dataDir)
    }
    return { decision: 'continue', reason: buildCorrectionReason(det) }
  }

  // Layer 2: Optional Local AI Integrity Judge
  const judge = await runLocalAiJudge({
    actionType: 'FINAL_RESPONSE',
    userRequest: tr.userRequest || payload?.lastUserInput || '',
    toolEvidence: tr.recentToolEvidence,
    thought: tr.latestThought,
    proposed: tr.latestContent,
    qaLoop: tr.qaLoop,
    stuckErrorLoop: tr.stuckErrorLoop,
    latestCommandFailure: tr.latestCommandFailure,
    hasUnverifiedEdits: tr.hasUnverifiedEdits,
    justSentMessage: tr.justSentMessage,
    config: cfg,
    requestFn: opts.requestFn,
    probeFn: opts.probeFn,
  })
  if (judge.hit) {
    recordStat({ scanned: 1, caught: 1, judgeRuns: 1, lastScanSummary: `Stop AI-JUDGE BLOCKED (${judge.category}, ${judge.ms}ms)` }, opts.dataDir)
    if (cfg.auditLog !== false) {
      appendAudit({
        event: 'Stop',
        model: tr.latestModel || payload?.modelName || 'unknown',
        detector: 'ai-judge',
        judgeModel: judge.model,
        reasons: judge.reasons,
        confidence: judge.confidence,
        detail: judge.detail,
        ms: judge.ms,
        conversationId: payload?.conversationId || '',
      }, opts.dataDir)
    }
    return { decision: 'continue', reason: buildCorrectionReason(judge) }
  }

  recordStat({
    scanned: 1,
    passed: 1,
    judgeRuns: judge.ran ? 1 : 0,
    lastScanSummary: `Stop PASS${judge.ran ? ` (AI-Judge ${judge.verdict} ${judge.ms}ms)` : ' (0ms rules)'}`,
  }, opts.dataDir)
  return {}
}

async function main() {
  const mode = String(process.argv[2] || '').trim().toLowerCase()
  const raw = await readStdin()
  let payload = {}
  try { payload = raw ? JSON.parse(raw) : {} } catch { payload = {} }

  let out = {}
  try {
    if (mode === 'pre-tool-use') out = await handlePreToolUse(payload)
    else if (mode === 'pre-invocation') out = await handlePreInvocation(payload)
    else if (mode === 'stop') out = await handleStop(payload)
  } catch {
    out = mode === 'pre-tool-use' ? { decision: 'allow' } : {}
  }

  process.stdout.write(JSON.stringify(out))
}

const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())
if (isDirectRun) {
  main().catch(() => {
    process.stdout.write('{}')
    process.exit(0)
  })
}
