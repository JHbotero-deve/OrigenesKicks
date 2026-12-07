$ErrorActionPreference = "Continue"

function Step([string]$msg) {
  Write-Host "`n=== $msg ===" -ForegroundColor Cyan
}

Step "1. VERIFICAR GIT Y PROTEGER CAMBIOS LOCALES"
git rev-parse --abbrev-ref HEAD
git status -s

Step "2. DETENER PROCESOS NODE PREVIOS (SI EXISTEN)"
$nodeProcs = Get-Process node -ErrorAction SilentlyContinue
if ($nodeProcs) {
  $nodeProcs | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 1
  Write-Host "Procesos node anteriores detenidos." -ForegroundColor Yellow
} else {
  Write-Host "No habia procesos node corriendo." -ForegroundColor Gray
}

Step "3. LIMPIAR CACHES DE COMPILACION (.next y node_modules/.cache)"
if (Test-Path -LiteralPath ".next") {
  Remove-Item -LiteralPath ".next" -Recurse -Force
  Write-Host "Carpeta .next limpiada." -ForegroundColor Yellow
}
if (Test-Path -LiteralPath "node_modules\.cache") {
  Remove-Item -LiteralPath "node_modules\.cache" -Recurse -Force
  Write-Host "Carpeta node_modules\.cache limpiada." -ForegroundColor Yellow
}

Step "4. COMPROBAR POSTGRESQL LOCAL (127.0.0.1:5432)"
$pgTest = Test-NetConnection -ComputerName "127.0.0.1" -Port 5432 -WarningAction SilentlyContinue
Write-Host ("PostgreSQL 127.0.0.1:5432 disponible: {0}" -f $pgTest.TcpTestSucceeded)
if (-not $pgTest.TcpTestSucceeded) {
  Write-Host "AVISO: PostgreSQL no responde en 127.0.0.1:5432. Revisa tu servicio o pgdata_origenes." -ForegroundColor Red
}

Step "5. VALIDAR PRISMA, GENERAR CLIENTE Y VERIFICAR TYPESCRIPT"
npx prisma validate
$pVal = $LASTEXITCODE
npx prisma generate
$pGen = $LASTEXITCODE
npm run typecheck
$tChk = $LASTEXITCODE

Step "6. RESUMEN DE ESTADO"
Write-Host ("prisma validate: {0} | prisma generate: {1} | typecheck: {2}" -f $pVal, $pGen, $tChk)
if ($pVal -eq 0 -and $pGen -eq 0 -and $tChk -eq 0) {
  Write-Host "Todo limpio y listo. Arranca con: powershell -ExecutionPolicy Bypass -File .\scripts\start-local.ps1" -ForegroundColor Green
} else {
  Write-Host "Revisa los codigos de error anteriores antes de iniciar el servidor." -ForegroundColor Red
}
