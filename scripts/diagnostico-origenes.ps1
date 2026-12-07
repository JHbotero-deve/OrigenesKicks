$ErrorActionPreference = "Continue"
Write-Host "=== 1. REPOSITORIO Y RAMA ===" -ForegroundColor Cyan
git rev-parse --abbrev-ref HEAD
git log -n 3 --oneline
git status -s

Write-Host "`n=== 2. PROCESOS NODE Y PUERTO 3000 ===" -ForegroundColor Cyan
Get-Process node -ErrorAction SilentlyContinue | Select-Object Id, ProcessName, StartTime
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State, OwningProcess

Write-Host "`n=== 3. ARCHIVOS CLAVE Y ENTORNO ===" -ForegroundColor Cyan
foreach ($p in @(".env", "package.json", "next.config.js", "next.config.mjs", "next.config.ts", "prisma/schema.prisma", "src/proxy.ts")) {
  Write-Host ("Exists {0}: {1}" -f $p, (Test-Path -LiteralPath $p))
}

Write-Host "`n=== 4. POSTGRESQL LOCAL (127.0.0.1:5432) ===" -ForegroundColor Cyan
Test-NetConnection -ComputerName "127.0.0.1" -Port 5432 -WarningAction SilentlyContinue | Select-Object ComputerName, RemotePort, TcpTestSucceeded

Write-Host "`n=== 5. LIMPIEZA DE CACHE (.next) ===" -ForegroundColor Cyan
if (Test-Path -LiteralPath ".next") {
  Remove-Item -LiteralPath ".next" -Recurse -Force
  Write-Host "Carpeta .next eliminada." -ForegroundColor Yellow
} else {
  Write-Host "No existia carpeta .next." -ForegroundColor Gray
}

Write-Host "`n=== 6. VALIDACION PRISMA Y TYPESCRIPT ===" -ForegroundColor Cyan
npx prisma validate
npm run typecheck
$tscCode = $LASTEXITCODE
Write-Host "Exit code typecheck: $tscCode"

Write-Host "`n=== 7. ULTIMOS LOGS DE DESARROLLO (SI EXISTEN) ===" -ForegroundColor Cyan
if (Test-Path -LiteralPath ".next\dev\logs\next-development.log") {
  Get-Content -LiteralPath ".next\dev\logs\next-development.log" -Tail 40
} else {
  Write-Host "Sin log previo en .next\dev\logs\next-development.log" -ForegroundColor Gray
}
