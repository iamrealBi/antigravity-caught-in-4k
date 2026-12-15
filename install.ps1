$ErrorActionPreference = 'Stop'

$SrcDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$TargetDir = Join-Path $env:USERPROFILE '.gemini\config\plugins\caught-in-4k'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error 'Node.js >= 20 is required.'
  exit 1
}

Write-Host "Installing CaughtIn4K plugin to: $TargetDir" -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

foreach ($f in @('plugin.json', 'package.json', 'hooks.json', 'mcp_config.json', 'README.md', 'LICENSE')) {
  Copy-Item -Force (Join-Path $SrcDir $f) (Join-Path $TargetDir $f)
}

foreach ($d in @('assets', 'rules', 'skills', 'scripts', 'src', 'server', 'ui')) {
  $dst = Join-Path $TargetDir $d
  if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
  Copy-Item -Recurse -Force (Join-Path $SrcDir $d) $dst
}

Write-Host "Done! Enable 'CaughtIn4K' in Antigravity Customizations -> Plugins." -ForegroundColor Green
Write-Host "Check status anytime: node `"$TargetDir\scripts\cli.mjs`" status"
