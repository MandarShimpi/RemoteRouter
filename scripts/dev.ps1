param(
  [string]$ApiHost = "127.0.0.1",
  [int]$ApiPort = 8000,
  [int]$WebPort = 5173
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$venvPython = Join-Path $backend ".venv\Scripts\python.exe"
$python = if (Test-Path $venvPython) { $venvPython } else { "python" }

Write-Host "Starting RemoteRouter..." -ForegroundColor Green
Write-Host "API: http://$ApiHost`:$ApiPort" -ForegroundColor DarkGray
Write-Host "Web: http://127.0.0.1:$WebPort" -ForegroundColor DarkGray

$api = Start-Process -FilePath $python -ArgumentList @("-m","uvicorn","app.main:app","--host",$ApiHost,"--port","$ApiPort","--reload") -WorkingDirectory $backend -PassThru
$web = Start-Process -FilePath "npm.cmd" -ArgumentList @("run","dev","--","--host","127.0.0.1","--port","$WebPort") -WorkingDirectory $frontend -PassThru

Write-Host "Backend PID: $($api.Id)" -ForegroundColor DarkGray
Write-Host "Frontend PID: $($web.Id)" -ForegroundColor DarkGray
Write-Host "Press Ctrl+C to stop both." -ForegroundColor Yellow

try {
  while ($true) {
    Start-Sleep -Seconds 2
    if ($api.HasExited -or $web.HasExited) { break }
  }
} finally {
  if (-not $api.HasExited) { Stop-Process -Id $api.Id -Force -ErrorAction SilentlyContinue }
  if (-not $web.HasExited) { Stop-Process -Id $web.Id -Force -ErrorAction SilentlyContinue }
}
