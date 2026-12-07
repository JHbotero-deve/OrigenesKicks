$ErrorActionPreference = "Stop"
Set-Location "C:\Users\jorge\OrigenesKicks"

$pgBin = "C:\Program Files\PostgreSQL\17\bin"
$pgData = "C:\Users\jorge\pgdata_origenes"

$listening = netstat -ano | Select-String ":5432\s+.*LISTENING"
if (-not $listening) {
  Write-Host "Iniciando PostgreSQL local..."
  Start-Process -FilePath "$pgBin\pg_ctl.exe" `
    -ArgumentList "-D `"$pgData`" -l `"$pgData\postgres.log`" -o `"-p 5432 -k `"$pgData`"`" start" `
    -RedirectStandardOutput "$pgData\pgctl_out.log" `
    -RedirectStandardError "$pgData\pgctl_err.log" `
    -WindowStyle Hidden

  for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Milliseconds 500
    if (netstat -ano | Select-String ":5432\s+.*LISTENING") { break }
  }
}

Write-Host "Base local lista en 127.0.0.1:5432 (origenes_kicks). Levantando Next.js..."
npm run dev
