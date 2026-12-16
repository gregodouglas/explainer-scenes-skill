# Windows: link the skill into the folders Claude Code, Codex CLI, opencode and other Agent Skills readers use,
# then check the toolchain. Uses directory junctions, which need no admin rights or Developer Mode. Idempotent.
#   powershell -ExecutionPolicy Bypass -File install.ps1
$ErrorActionPreference = 'Stop'
$src = Join-Path $PSScriptRoot 'skills\explainer-scenes'
$name = 'explainer-scenes'

function Link-Skill($dir) {
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $dest = Join-Path $dir $name
  if (Test-Path $dest) {
    $item = Get-Item $dest -Force
    if ($item.LinkType -ne 'Junction' -and $item.LinkType -ne 'SymbolicLink') { Write-Warning "skip: $dest exists and is not a link"; return }
    $item.Delete()
  }
  New-Item -ItemType Junction -Path $dest -Target $src | Out-Null
  Write-Output "linked $dest -> $src"
}
Link-Skill (Join-Path $HOME '.claude\skills')   # Claude Code, opencode
Link-Skill (Join-Path $HOME '.agents\skills')   # Codex CLI, Devin CLI, Deep Agents CLI, opencode

Write-Output ''
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Output 'node missing: install Node 22 or newer'; exit 1 }
node (Join-Path $src 'scripts\scenes.mjs') doctor
exit 0
