param(
    [Parameter(Mandatory=$true)]
    [string]$Mensaje
)

$ErrorActionPreference = "Stop"

Write-Host "`n=== 1. VERIFICANDO CONEXION A BASE DE DATOS (.env) ===" -ForegroundColor Cyan
node --env-file=.env scripts/test-db.mjs
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Fallo la conexion a Supabase. Abortando despliegue." -ForegroundColor Red
    exit 1
}

Write-Host "`n=== 2. EJECUTANDO ESLINT ===" -ForegroundColor Cyan
npm run lint
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] ESLint encontro errores. Corrige antes de subir." -ForegroundColor Red
    exit 1
}

Write-Host "`n=== 3. VERIFICANDO TIPOS TYPESCRIPT (tsc) ===" -ForegroundColor Cyan
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] TypeScript encontro errores. Corrige antes de subir." -ForegroundColor Red
    exit 1
}

Write-Host "`n=== 4. SUBIENDO CAMBIOS A GITHUB / VERCEL ===" -ForegroundColor Cyan
git add .
$status = git status --porcelain
if ([string]::IsNullOrWhiteSpace($status)) {
    Write-Host "[INFO] No hay cambios nuevos para confirmar." -ForegroundColor Yellow
} else {
    git commit -m "$Mensaje"
    git push origin main
    Write-Host "[OK] Push completado. Vercel inicio el despliegue automatico." -ForegroundColor Green
}

Write-Host "`n=== 5. ESTADO DEL ULTIMO DESPLIEGUE ===" -ForegroundColor Cyan
if (Get-Command vercel -ErrorAction SilentlyContinue) {
    vercel ls --limit 3
} else {
    Write-Host "Despliegue en curso en: https://vercel.com/jorgedevop27-9650/origenes-kicks/deployments" -ForegroundColor Green
    Write-Host "Tienda en vivo: https://origenes-kicks-six.vercel.app" -ForegroundColor Cyan
}