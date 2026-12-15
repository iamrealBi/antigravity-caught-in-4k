import { execFileSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')

// Locate esbuild either locally or in developer tooling without requiring end-users to run npm install
const esbuildCandidates = [
  join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'esbuild.cmd' : 'esbuild'),
  process.env.ESBUILD_BIN || '',
  'E:\\FreeGravity\\plugin-studio\\node_modules\\.bin\\esbuild.cmd',
].filter(Boolean)
const esbuildBin = esbuildCandidates.find((p) => existsSync(p))
if (!esbuildBin) {
  console.error('esbuild binary not found. Install esbuild or set ESBUILD_BIN to rebuild ui/studio.html.')
  process.exit(1)
}

const nodePath = existsSync(join(ROOT, 'node_modules'))
  ? join(ROOT, 'node_modules')
  : (existsSync('E:\\FreeGravity\\plugin-studio\\node_modules') ? 'E:\\FreeGravity\\plugin-studio\\node_modules' : '')

const js = execFileSync(esbuildBin, [
  join(HERE, 'studio.src.mjs'),
  '--bundle',
  '--format=iife',
  '--target=es2020',
  '--minify',
], {
  encoding: 'utf8',
  cwd: ROOT,
  env: { ...process.env, NODE_PATH: nodePath },
  shell: process.platform === 'win32',
  windowsHide: true,
})

const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>CaughtIn4K Studio</title>
<style>
  :root{
    color-scheme:dark;
    --bg:var(--color-background-primary,#0b1120);
    --bg2:var(--color-background-secondary,#111827);
    --bg3:var(--color-background-tertiary,#1a2336);
    --tx:var(--color-text-primary,#f1f5f9);
    --mut:var(--color-text-secondary,#94a3b8);
    --bd:var(--color-border-primary,rgba(148,163,184,.22));
    --opt-bg:#141c2f;--opt-tx:#f1f5f9;
    --ok-tx:#4ade80;--cy-tx:#38bdf8;--warn-tx:#fbbf24;--bad-tx:#f87171;--acc:#6366f1;
    --font:var(--font-sans,system-ui,-apple-system,"Segoe UI",sans-serif);
  }
  :root[data-theme="light"],html.light{
    color-scheme:light;
    --bg:var(--color-background-primary,#ffffff);
    --bg2:var(--color-background-secondary,#f8fafc);
    --bg3:var(--color-background-tertiary,#eef2f7);
    --tx:var(--color-text-primary,#0f172a);
    --mut:var(--color-text-secondary,#475569);
    --bd:var(--color-border-primary,rgba(15,23,42,.18));
    --opt-bg:#ffffff;--opt-tx:#0f172a;
    --ok-tx:#15803d;--cy-tx:#0369a1;--warn-tx:#b45309;--bad-tx:#b91c1c;
  }
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--tx);font:12.5px/1.45 var(--font);padding:12px}
  .shell{display:flex;flex-direction:column;gap:10px}
  .hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:var(--bg2);border:1px solid var(--bd);border-radius:10px}
  .hdr-left{display:flex;align-items:center;gap:10px;min-width:0}
  .rec-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0;background:#ef4444;box-shadow:0 0 10px #ef4444}
  .rec-dot.off{background:#64748b;box-shadow:none}
  .title{font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .ver{font-size:10.5px;font-weight:600;color:var(--cy-tx);background:rgba(56,189,248,.14);padding:1px 6px;border-radius:999px}
  .rec-tag{font-size:10px;font-weight:700;color:var(--bad-tx);background:rgba(239,68,68,.16);border:1px solid rgba(239,68,68,.4);padding:1px 6px;border-radius:999px;letter-spacing:.4px}
  .sub{color:var(--mut);font-size:11.5px}
  .hdr-actions{display:flex;gap:6px}
  .kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
  .kpi{background:var(--bg2);border:1px solid var(--bd);border-radius:9px;padding:8px 10px}
  .kpi .k{font-size:10px;text-transform:uppercase;color:var(--mut);letter-spacing:.4px}
  .kpi .v{font-size:18px;font-weight:700;margin-top:2px}
  .ok-tx{color:var(--ok-tx)}.cy-tx{color:var(--cy-tx)}.warn-tx{color:var(--warn-tx)}.bad-tx{color:var(--bad-tx)}
  .tabs{display:flex;gap:6px;border-bottom:1px solid var(--bd);padding-bottom:6px}
  .tab{background:transparent;color:var(--mut);border:1px solid transparent;border-radius:7px;padding:5px 10px;cursor:pointer;font:600 12px var(--font)}
  .tab.on{background:var(--bg2);color:var(--tx);border-color:var(--bd)}
  .btn,select,.inp{background:var(--opt-bg);color:var(--opt-tx);border:1px solid var(--bd);border-radius:7px;padding:5px 8px;font:600 11.5px var(--font);min-width:0}
  .btn,select{cursor:pointer}
  select{color-scheme:inherit;max-width:62%;overflow:hidden;text-overflow:ellipsis}
  select option,select optgroup{background-color:var(--opt-bg);color:var(--opt-tx)}
  .inp{width:96px;font-weight:500}.inp.wide{width:155px;max-width:62%}
  .btn:hover{border-color:var(--acc)}
  .btn.pri{background:rgba(99,102,241,.24);border-color:var(--acc);color:var(--tx)}
  .btn.dan{background:rgba(239,68,68,.14);border-color:rgba(239,68,68,.45);color:var(--bad-tx)}
  .toast{padding:6px 10px;border-radius:8px;background:rgba(56,189,248,.15);border:1px solid rgba(56,189,248,.4);font-size:11.5px}
  .card{background:var(--bg2);border:1px solid var(--bd);border-radius:10px;padding:11px 12px;display:flex;flex-direction:column;gap:9px}
  .card-h{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--mut);letter-spacing:.45px}
  .warn-box{padding:8px 10px;border-radius:8px;border:1px solid rgba(239,68,68,.45);background:rgba(239,68,68,.1);color:var(--bad-tx);font-size:11.5px}
  .pill{padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:600;border:1px solid var(--bd);background:var(--bg3)}
  .pill.ok{color:var(--ok-tx);border-color:rgba(34,197,94,.4)}
  .pill.off{color:var(--mut)}
  .badge{display:inline-block;padding:1px 6px;border-radius:999px;font-size:10.5px;font-weight:700;white-space:nowrap}
  .badge.ok{background:rgba(34,197,94,.16);color:var(--ok-tx)}
  .badge.cy{background:rgba(56,189,248,.18);color:var(--cy-tx)}
  .badge.warn{background:rgba(245,158,11,.18);color:var(--warn-tx)}
  .badge.bad{background:rgba(239,68,68,.18);color:var(--bad-tx)}
  .tbl-wrap{overflow:auto;max-height:320px}
  table{width:100%;border-collapse:collapse;font-size:11.5px}
  th,td{padding:6px 6px;border-bottom:1px solid var(--bd);text-align:left;vertical-align:top}
  th{font-size:10px;text-transform:uppercase;color:var(--mut)}
  .mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px}
  .mini{font-size:10.5px;color:var(--mut);margin-top:2px;word-break:break-word}
  .grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  @media(max-width:460px){.grid2{grid-template-columns:1fr}}
  label.row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;background:var(--bg3);border:1px solid var(--bd);border-radius:8px;min-width:0}
  label.row>span{white-space:nowrap;font-size:11.5px}
  code{font-family:ui-monospace,Consolas,monospace;font-size:11px;background:var(--bg3);padding:1px 4px;border-radius:4px}
</style>
</head>
<body>
<div id="app">Loading CaughtIn4K Studio...</div>
<script>${js}</script>
</body>
</html>`

writeFileSync(join(HERE, 'studio.html'), html, 'utf8')
console.log('Built ui/studio.html (' + html.length + ' bytes)')
