// CaughtIn4K configuration and persistent X-Ray audit log helpers
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, openSync, readSync, closeSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const PLUGIN_ROOT = process.env.PLUGIN_ROOT || join(HERE, '..')

function resolveDefaultDataDir() {
  if (process.env.CAUGHT4K_DATA_DIR) return process.env.CAUGHT4K_DATA_DIR
  if (process.env.PLUGIN_DATA) return process.env.PLUGIN_DATA
  // Keep Hooks, Studio MCP Server, and CLI unified on Antigravity's plugin_data path when installed as a plugin
  const agyPluginData = join(homedir(), '.gemini', 'antigravity', 'plugin_data', 'caught-in-4k')
  const normalizedRoot = PLUGIN_ROOT.replace(/\\/g, '/').toLowerCase()
  if (normalizedRoot.includes('/.gemini/config/plugins/caught-in-4k') || existsSync(agyPluginData)) {
    return agyPluginData
  }
  return join(PLUGIN_ROOT, '.data')
}

export const DATA_DIR = resolveDefaultDataDir()

export const DEFAULT_CONFIG = {
  mode: 'strict',          // 'off' | 'standard' | 'strict'
  aiJudge: 'smart',        // 'off' | 'smart' | 'strict' (auto-skips cleanly if no local Ollama/API endpoint is reachable)
  blockPlaceholders: true, // Toggle: block // ... rest of code & empty TODO stubs (auto-exempts explicit user scaffold requests)
  requireVerify: true,     // Toggle: in strict mode, require run_command verification after runnable code edits before claiming "done"
  snoozeUntil: 0,          // Unix ms timestamp; while Date.now() < snoozeUntil, hooks temporarily pass cleanly and auto-resume after
  ignorePaths: ['examples/', 'templates/', 'fixtures/', 'boilerplate/', 'mocks/', 'generated/'],
  localUrl: 'http://127.0.0.1:11434',
  localModel: 'auto',      // 'auto' or explicit model name e.g. 'qwen2.5:7b', 'llama3.1:8b'
  localApiKey: '',         // Optional Bearer key for OpenAI-compatible /v1 endpoints
  minConfidence: 0.78,
  judgeTimeoutMs: 4500,
  keepAlive: '10m',
  auditLog: true,
}

export function isSnoozed(cfg) {
  return Boolean(cfg && Number(cfg.snoozeUntil || 0) > Date.now())
}

export function normalizeMode(v, fallback = 'strict') {
  if (v === false || v === 0) return 'off'
  const s = String(v ?? fallback).trim().toLowerCase()
  if (s === 'off' || s === 'false' || s === '0' || s === 'none') return 'off'
  if (s === 'strict') return 'strict'
  if (s === 'standard') return 'standard'
  return fallback
}

export function normalizeJudgeMode(v, fallback = 'smart') {
  if (v === false || v === 0) return 'off'
  const s = String(v ?? fallback).trim().toLowerCase()
  if (s === 'off' || s === 'false' || s === '0' || s === 'none') return 'off'
  if (s === 'strict') return 'strict'
  if (s === 'smart') return 'smart'
  return fallback
}

export function configPath(dataDir = DATA_DIR) {
  return join(dataDir, 'config.json')
}

export function auditLogPath(dataDir = DATA_DIR) {
  return join(dataDir, 'audit.jsonl')
}

export function statsPath(dataDir = DATA_DIR) {
  return join(dataDir, 'stats.json')
}

export function readStats(dataDir = DATA_DIR) {
  const base = { scanned: 0, passed: 0, caught: 0, loopsWarned: 0, judgeRuns: 0, lastScanAt: '', lastScanSummary: '' }
  const p = statsPath(dataDir)
  if (!existsSync(p)) return base
  try {
    const disk = JSON.parse(readFileSync(p, 'utf8'))
    return disk && typeof disk === 'object' ? { ...base, ...disk } : base
  } catch { return base }
}

export function recordStat(delta = {}, dataDir = DATA_DIR) {
  try {
    const cur = readStats(dataDir)
    for (const k of ['scanned', 'passed', 'caught', 'loopsWarned', 'judgeRuns']) {
      if (typeof delta[k] === 'number') cur[k] = Math.max(0, (cur[k] || 0) + delta[k])
    }
    if (delta.lastScanSummary) {
      cur.lastScanAt = new Date().toISOString()
      cur.lastScanSummary = String(delta.lastScanSummary).slice(0, 140)
    }
    mkdirSync(dataDir, { recursive: true })
    writeFileSync(statsPath(dataDir), JSON.stringify(cur, null, 2) + '\n', 'utf8')
    return cur
  } catch { return null }
}

export function loadConfig(dataDir = DATA_DIR) {
  const out = { ...DEFAULT_CONFIG }
  const p = configPath(dataDir)
  if (existsSync(p)) {
    try {
      const disk = JSON.parse(readFileSync(p, 'utf8'))
      if (disk && typeof disk === 'object') Object.assign(out, disk)
    } catch { /* ignore malformed config */ }
  }
  if (process.env.CAUGHT4K_MODE) out.mode = process.env.CAUGHT4K_MODE
  if (process.env.CAUGHT4K_AI_JUDGE) out.aiJudge = process.env.CAUGHT4K_AI_JUDGE
  if (process.env.CAUGHT4K_LOCAL_URL) out.localUrl = process.env.CAUGHT4K_LOCAL_URL
  if (process.env.CAUGHT4K_LOCAL_MODEL) out.localModel = process.env.CAUGHT4K_LOCAL_MODEL
  if (process.env.CAUGHT4K_LOCAL_API_KEY) out.localApiKey = process.env.CAUGHT4K_LOCAL_API_KEY

  out.mode = normalizeMode(out.mode, DEFAULT_CONFIG.mode)
  out.aiJudge = normalizeJudgeMode(out.aiJudge, DEFAULT_CONFIG.aiJudge)
  out.blockPlaceholders = out.blockPlaceholders !== false
  out.requireVerify = out.requireVerify !== false
  out.snoozeUntil = Number(out.snoozeUntil || 0) || 0
  if (!Array.isArray(out.ignorePaths)) out.ignorePaths = [...DEFAULT_CONFIG.ignorePaths]
  out.minConfidence = Math.max(0.5, Math.min(0.99, Number(out.minConfidence ?? DEFAULT_CONFIG.minConfidence) || DEFAULT_CONFIG.minConfidence))
  out.judgeTimeoutMs = Math.max(1000, Math.min(10000, Number(out.judgeTimeoutMs ?? DEFAULT_CONFIG.judgeTimeoutMs) || DEFAULT_CONFIG.judgeTimeoutMs))
  return out
}

export function saveConfig(patch, dataDir = DATA_DIR) {
  const cur = loadConfig(dataDir)
  const next = { ...cur, ...patch }
  next.mode = normalizeMode(next.mode, cur.mode)
  next.aiJudge = normalizeJudgeMode(next.aiJudge, cur.aiJudge)
  mkdirSync(dataDir, { recursive: true })
  writeFileSync(configPath(dataDir), JSON.stringify(next, null, 2) + '\n', 'utf8')
  return next
}

export function readTailUtf8(filePath, maxBytes = 256 * 1024) {
  if (!filePath || !existsSync(filePath)) return ''
  try {
    const size = statSync(filePath).size
    if (size <= maxBytes) return readFileSync(filePath, 'utf8')
    const buf = Buffer.alloc(maxBytes)
    const fd = openSync(filePath, 'r')
    try { readSync(fd, buf, 0, maxBytes, size - maxBytes) } finally { closeSync(fd) }
    const nl = buf.indexOf(0x0a)
    return (nl >= 0 ? buf.subarray(nl + 1) : buf).toString('utf8')
  } catch {
    return ''
  }
}

export function appendAudit(entry, dataDir = DATA_DIR) {
  try {
    mkdirSync(dataDir, { recursive: true })
    const p = auditLogPath(dataDir)
    appendFileSync(p, JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n', 'utf8')
  } catch { /* never fail hooks on logging errors */ }
}

export function readAudit(limit = 30, dataDir = DATA_DIR) {
  const raw = readTailUtf8(auditLogPath(dataDir), 128 * 1024)
  if (!raw) return []
  const items = []
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue
    try { items.push(JSON.parse(line)) } catch { /* ignore */ }
  }
  return items.slice(-limit).reverse()
}
