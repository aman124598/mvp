#!/usr/bin/env pwsh
# dev.ps1 — Start all services for local development

Write-Host "🚀 Starting Prompt & Artifact Platform" -ForegroundColor Cyan
Write-Host ""

# Ensure Docker CLI is in PATH (Docker Desktop on Windows)
$dockerBin = "C:\Program Files\Docker\Docker\resources\bin"
if ((Test-Path "$dockerBin\docker.exe") -and ($env:PATH -notlike "*$dockerBin*")) {
  $env:PATH += ";$dockerBin"
  Write-Host "✔ Added Docker to PATH for this session" -ForegroundColor DarkGray
}

# 1. Start Docker infrastructure
Write-Host "📦 Starting Docker services (PostgreSQL, Redis, MinIO)..." -ForegroundColor Yellow
docker compose up -d postgres redis minio
Start-Sleep -Seconds 5

# 2. Run MinIO init
Write-Host "🪣 Initializing MinIO bucket..." -ForegroundColor Yellow
docker compose up minio-init
Start-Sleep -Seconds 2

# 3. Run DB migrations
Write-Host "🗄️  Running database migrations..." -ForegroundColor Yellow
Set-Location apps/api
..\..\node_modules\.bin\prisma migrate dev --name "init" 2>&1 | Out-Null
..\..\node_modules\.bin\prisma generate
node -e "require('ts-node').register({transpileOnly:true}); require('./prisma/seed.ts')" 2>&1 | Out-Null
Set-Location ../..

# 4. Start API + Web (turborepo)
Write-Host "✨ Starting API (port 3001) and Web (port 3000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", ".\node_modules\.bin\turbo.cmd run dev" -WindowStyle Normal

# 5. Instructions for Python worker
Write-Host ""
Write-Host "🐍 To start the Python worker:" -ForegroundColor Magenta
Write-Host "   cd apps/worker" -ForegroundColor White
Write-Host "   python -m venv venv" -ForegroundColor White
Write-Host "   venv\Scripts\activate" -ForegroundColor White
   Write-Host "   pip install -r requirements.txt" -ForegroundColor White
   Write-Host "   python -m spacy download en_core_web_sm" -ForegroundColor White
   Write-Host "   Y:\mvp\apps\worker\venv\Scripts\uvicorn.exe --app-dir Y:\mvp\apps\worker main:app --reload --port 8000" -ForegroundColor White
Write-Host ""
Write-Host "✅ Services:" -ForegroundColor Green
Write-Host "   Web UI:        http://localhost:3000" -ForegroundColor White
Write-Host "   API:           http://localhost:3001" -ForegroundColor White
Write-Host "   API Docs:      http://localhost:3001/api/docs" -ForegroundColor White
Write-Host "   MinIO Console: http://localhost:9001 (minioadmin/minioadmin123)" -ForegroundColor White
