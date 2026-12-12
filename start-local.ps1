$ErrorActionPreference = "Stop"

$mongodExe = "C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe"
$dbDir = "d:\Helpdesk\backend\data\db"
New-Item -ItemType Directory -Path $dbDir -Force | Out-Null

# Start local MongoDB if port 27017 is not already listening
$mongoUp = $false
try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $tcp.Connect("127.0.0.1", 27017)
    $mongoUp = $tcp.Connected
    $tcp.Close()
} catch {}

if (-not $mongoUp -and (Test-Path $mongodExe)) {
    Write-Host "Starting local MongoDB on 127.0.0.1:27017..." -ForegroundColor Cyan
    Start-Process -FilePath $mongodExe -ArgumentList "--dbpath `"$dbDir`" --port 27017 --bind_ip 127.0.0.1" -WindowStyle Minimized
    Start-Sleep -Seconds 2
}

Write-Host "Starting Backend (port 5000) and Frontend (port 5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location 'd:\Helpdesk\backend'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location 'd:\Helpdesk\frontend'; npm run dev"
