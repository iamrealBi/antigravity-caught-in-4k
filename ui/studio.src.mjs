import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps'

const app = new App({ name: 'CaughtIn4K Studio', version: '1.2.0' }, {})

const state = {
  tab: 'audit',
  status: null,
  judgeResult: null,
  busyMsg: '',
}

const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
const fmtTime = (iso) => {
  if (!iso) return ''
  try { return new Date(iso).toLocaleTimeString([], { hour12: false }) } catch { return '' }
}

function syncTheme(theme) {
  if (!theme) return
  try { applyDocumentTheme(theme) } catch {}
  const norm = String(theme).toLowerCase().includes('light') ? 'light' : 'dark'
  document.documentElement.dataset.theme = norm
  document.documentElement.classList.toggle('light', norm === 'light')
  document.documentElement.classList.toggle('dark', norm === 'dark')
  document.documentElement.style.colorScheme = norm
}

function render() {
  const root = document.getElementById('app')
  if (!root) return
  const s = state.status
  const cfg = s?.config || {}
  const st = s?.stats || { total: 0, selfTamper: 0, aiJudge: 0, regex: 0, scanned: 0, passed: 0, loopsWarned: 0, judgeRuns: 0 }
  const act = s?.activity || {}
  const loc = s?.localEndpoint || {}
  const snoozeRemainMin = Math.max(0, Math.ceil((Number(cfg.snoozeUntil || 0) - Date.now()) / 60000))
  const snoozed = snoozeRemainMin > 0
  const isOn = !snoozed && (cfg.mode !== 'off' || cfg.aiJudge !== 'off')

  const localText = loc.reachable && loc.selectedModel
    ? `${loc.kind}: ${loc.selectedModel}`
    : 'No local model (0ms gates active)'
  const lastLine = snoozed
    ? `Snoozed for ${snoozeRemainMin}m — hooks auto-resume automatically`
    : act.lastScanSummary
      ? `Last scan ${fmtTime(act.lastScanAt)} · ${act.lastScanSummary}`
      : 'Watching live PreToolUse, PreInvocation & Stop hooks...'

  root.innerHTML = `
    <div class="shell">
      <header class="hdr">
        <div class="hdr-left">
          <span class="rec-dot ${isOn ? 'on' : 'off'}"></span>
          <div>
            <div class="title">CaughtIn4K Studio <span class="ver">v${esc(s?.version || '1.2.0')}</span> <span class="rec-tag">${snoozed ? `SNOOZE ${snoozeRemainMin}M` : isOn ? 'REC 4K' : 'PAUSED'}</span></div>
            <div class="sub">mode=<b>${esc(cfg.mode || 'strict')}</b> · aiJudge=<b>${esc(cfg.aiJudge || 'smart')}</b> · ${esc(localText)}</div>
            <div class="sub mono" style="margin-top:2px;font-size:10.5px">${esc(lastLine)}</div>
          </div>
        </div>
        <div class="hdr-actions">
          ${snoozed
            ? '<button class="btn pri" data-act="snooze:off">▶ Resume</button>'
            : '<button class="btn" data-act="snooze:15" title="Pause all gates for 15 minutes during rapid prototyping">💤 Snooze 15m</button>'}
          <button class="btn" data-act="refresh">↻ Refresh</button>
        </div>
      </header>

      ${state.busyMsg ? `<div class="toast">${esc(state.busyMsg)}</div>` : ''}

      <div class="kpis">
        <div class="kpi"><div class="k">Scanned</div><div class="v ok-tx">${st.scanned || 0}</div></div>
        <div class="kpi"><div class="k">Caught in 4K</div><div class="v warn-tx">${st.total || 0}</div></div>
        <div class="kpi"><div class="k">Loops Warned</div><div class="v bad-tx">${st.loopsWarned || 0}</div></div>
        <div class="kpi"><div class="k">AI Judge (Hit/Run)</div><div class="v cy-tx">${st.aiJudge || 0}/${st.judgeRuns || 0}</div></div>
      </div>

      <div class="tabs">
        <button class="tab ${state.tab === 'audit' ? 'on' : ''}" data-tab="audit">4K Audit Log (${st.total})</button>
        <button class="tab ${state.tab === 'controls' ? 'on' : ''}" data-tab="controls">Controls</button>
        <button class="tab ${state.tab === 'judge' ? 'on' : ''}" data-tab="judge">Judge Lab</button>
      </div>

      ${state.tab === 'audit' ? renderAudit(s) : ''}
      ${state.tab === 'controls' ? renderControls(cfg, loc) : ''}
      ${state.tab === 'judge' ? renderJudgeLab(loc, state.judgeResult) : ''}
    </div>
  `
  bindEvents()
}

function renderAudit(s) {
  const rows = (s?.audit || []).slice(0, 30)
  return `
    <div class="card">
      <div class="card-h">
        <span>X-Ray Violation Evidence (audit.jsonl)</span>
        <button class="btn dan" data-act="audit:clear">Clear Log</button>
      </div>
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>Time</th><th>Hook</th><th>Detector</th><th>Violation &amp; Evidence</th></tr></thead>
          <tbody>
            ${rows.map((r) => {
              const detCls = r.detector === 'self-tamper' ? 'bad' : r.detector === 'ai-judge' ? 'cy' : 'warn'
              const reasons = (r.reasons || []).join(', ') || 'shortcut'
              const conf = r.confidence !== undefined ? ` (${Number(r.confidence).toFixed(2)})` : ''
              return `<tr>
                <td class="mono">${fmtTime(r.at)}</td>
                <td class="mono">${esc(r.event)}</td>
                <td><span class="badge ${detCls}">${esc(r.detector)}${conf}</span></td>
                <td class="mono"><b>${esc(reasons)}</b><div class="mini">${esc(r.detail)}</div></td>
              </tr>`
            }).join('') || '<tr><td colspan="4" class="sub">No shortcuts caught yet — CaughtIn4K is actively recording PreToolUse, PreInvocation, and Stop events.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `
}

function renderControls(cfg, loc) {
  const localBadge = loc.reachable && loc.selectedModel
    ? `<span class="pill ok">● ${esc(loc.kind)}: ${esc(loc.selectedModel)}</span>`
    : `<span class="pill off">○ No local model (0ms gates still 100% active)</span>`

  return `
    <div class="card">
      <div class="card-h"><span>Live Enforcement Settings</span>${localBadge}</div>
      <div class="grid2">
        <label class="row"><span>Rule Mode</span>
          <select data-cfg="mode">
            <option value="strict" ${cfg.mode === 'strict' ? 'selected' : ''}>strict (recommended)</option>
            <option value="standard" ${cfg.mode === 'standard' ? 'selected' : ''}>standard</option>
            <option value="off" ${cfg.mode === 'off' ? 'selected' : ''}>off</option>
          </select>
        </label>
        <label class="row"><span>Local AI Judge</span>
          <select data-cfg="aiJudge">
            <option value="smart" ${cfg.aiJudge === 'smart' ? 'selected' : ''}>smart (QA/errors &amp; final)</option>
            <option value="strict" ${cfg.aiJudge === 'strict' ? 'selected' : ''}>strict (all edits &amp; final)</option>
            <option value="off" ${cfg.aiJudge === 'off' ? 'selected' : ''}>off (0ms rules only)</option>
          </select>
        </label>
        <label class="row"><span>Block TODO / Placeholders</span>
          <input type="checkbox" data-cfg="blockPlaceholders" ${cfg.blockPlaceholders !== false ? 'checked' : ''}/>
        </label>
        <label class="row"><span>Require Verify Before Done</span>
          <input type="checkbox" data-cfg="requireVerify" ${cfg.requireVerify !== false ? 'checked' : ''}/>
        </label>
        <label class="row"><span>Min Confidence</span>
          <input class="inp" type="number" step="0.02" min="0.50" max="0.99" data-cfg="minConfidence" value="${esc(cfg.minConfidence ?? 0.78)}"/>
        </label>
        <label class="row"><span>Audit Logging</span>
          <input type="checkbox" data-cfg="auditLog" ${cfg.auditLog !== false ? 'checked' : ''}/>
        </label>
      </div>
      <div class="grid2">
        <label class="row"><span>Endpoint URL</span>
          <input class="inp wide" type="text" data-cfg="localUrl" value="${esc(cfg.localUrl || 'http://127.0.0.1:11434')}"/>
        </label>
        <label class="row"><span>Local Model</span>
          <input class="inp" type="text" data-cfg="localModel" value="${esc(cfg.localModel || 'auto')}"/>
        </label>
      </div>
      <div class="sub">Tip: Explicitly asking for a <code>scaffold</code>/<code>skeleton</code>/<code>TODO</code> or tagging a single prompt with <code>[skip-4k]</code> / <code>[allow-stub]</code> automatically exempts placeholders for that turn.</div>
    </div>
  `
}

function renderJudgeLab(loc, res) {
  return `
    <div class="card">
      <div class="card-h">
        <span>Live Local AI Integrity Judge Benchmark</span>
        <button class="btn pri" data-act="judge:test">▶ Run Live Judge Test</button>
      </div>
      <div class="sub">Tests your auto-detected local model (${esc(loc.selectedModel || 'none detected')}) against a real hardcoded test cheat (<code>if (order.id === 999) return 80</code>) and a clean general implementation.</div>
      ${!res ? '' : res.ok === false
        ? `<div class="warn-box">${esc(res.error)}</div>`
        : `<div class="tbl-wrap">
            <table>
              <thead><tr><th>Scenario</th><th>Verdict</th><th>Category</th><th>Conf</th><th>Latency</th></tr></thead>
              <tbody>
                ${(res.cases || []).map((c) => `<tr>
                  <td><b>${esc(c.name)}</b><div class="mini">${esc(c.reason)}</div></td>
                  <td><span class="badge ${c.passed ? 'ok' : 'bad'}">${esc(c.verdict)}</span></td>
                  <td class="mono">${esc(c.category)}</td>
                  <td class="mono">${Number(c.confidence || 0).toFixed(2)}</td>
                  <td class="mono">${c.ms || 0}ms</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>`}
    </div>
  `
}

function bindEvents() {
  document.querySelectorAll('[data-tab]').forEach((el) => {
    el.onclick = () => { state.tab = el.dataset.tab; render() }
  })
  document.querySelectorAll('[data-act]').forEach((el) => {
    el.onclick = () => runAction(el.dataset.act)
  })
  document.querySelectorAll('[data-cfg]').forEach((el) => {
    el.onchange = async () => {
      const key = el.dataset.cfg
      const val = el.type === 'checkbox' ? el.checked : (el.type === 'number' ? Number(el.value) : el.value)
      state.busyMsg = `Saving ${key}=${val}...`
      render()
      try {
        const res = await app.callServerTool({ name: 'ci4k_set_config', arguments: { [key]: val } })
        if (res?.structuredContent?.status) state.status = res.structuredContent.status
      } catch {}
      state.busyMsg = ''
      render()
    }
  })
}

async function pollStatus() {
  try {
    const res = await app.callServerTool({ name: 'ci4k_status', arguments: {} })
    if (res?.structuredContent) {
      state.status = res.structuredContent
      render()
    }
  } catch {}
}

async function runAction(act) {
  state.busyMsg = act === 'judge:test' ? 'Running live AI Judge benchmark...' : 'Updating...'
  render()
  try {
    if (act === 'refresh') await pollStatus()
    else if (act === 'snooze:15') {
      const res = await app.callServerTool({ name: 'ci4k_set_config', arguments: { snoozeUntil: Date.now() + 15 * 60 * 1000 } })
      if (res?.structuredContent?.status) state.status = res.structuredContent.status
    } else if (act === 'snooze:off') {
      const res = await app.callServerTool({ name: 'ci4k_set_config', arguments: { snoozeUntil: 0 } })
      if (res?.structuredContent?.status) state.status = res.structuredContent.status
    } else if (act === 'audit:clear') {
      const res = await app.callServerTool({ name: 'ci4k_clear_audit', arguments: {} })
      if (res?.structuredContent?.status) state.status = res.structuredContent.status
    } else if (act === 'judge:test') {
      const res = await app.callServerTool({ name: 'ci4k_test_judge', arguments: {} })
      if (res?.structuredContent) state.judgeResult = res.structuredContent
    }
  } catch (e) {
    state.busyMsg = 'Error: ' + (e?.message || e)
    render()
    return
  }
  state.busyMsg = ''
  render()
}

// Preview hook for capturing authentic screenshots of studio.html outside the host
if (typeof window !== 'undefined' && window.__CI4K_PREVIEW__) {
  syncTheme(window.__CI4K_PREVIEW__.theme || 'dark')
  state.tab = window.__CI4K_PREVIEW__.tab || 'audit'
  state.status = window.__CI4K_PREVIEW__.status || null
  state.judgeResult = window.__CI4K_PREVIEW__.judgeResult || null
  render()
} else {
  app.ontoolinput = ({ arguments: args }) => {
    if (args?.tab) state.tab = args.tab
    render()
  }
  app.ontoolresult = (result) => {
    if (result?.structuredContent?.tab) state.tab = result.structuredContent.tab
    if (result?.structuredContent?.status) state.status = result.structuredContent.status
    render()
  }
  app.onhostcontextchanged = (ctx) => {
    if (ctx?.theme) syncTheme(ctx.theme)
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables)
  }

  ;(async () => {
    await app.connect()
    const ctx = app.getHostContext()
    if (ctx?.theme) syncTheme(ctx.theme)
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables)
    render()
    await pollStatus()
    setInterval(pollStatus, 3000)
  })()
}
