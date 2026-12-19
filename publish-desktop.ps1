$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$project = Join-Path $root 'desktop\ComboCosmos\ComboCosmos.csproj'
$publishDir = Join-Path $root 'desktop\publish'
$zipPath = Join-Path $root 'ComboCosmos-win-x64.zip'

Write-Host 'Combo Cosmos - publish aplikasi desktop Windows' -ForegroundColor Cyan

Write-Host 'Build game web...' -ForegroundColor Yellow
Push-Location $root
try {
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Gagal membangun game web.' }
}
finally {
    Pop-Location
}

Write-Host 'Publish wrapper desktop (framework-dependent)...' -ForegroundColor Yellow
if (Test-Path $publishDir) {
    Remove-Item $publishDir -Recurse -Force
}

dotnet publish $project `
    -c Release `
    -r win-x64 `
    --self-contained false `
    -o $publishDir

if ($LASTEXITCODE -ne 0) { throw 'Gagal publish wrapper desktop.' }

Write-Host 'Salin dist ke folder publish...' -ForegroundColor Yellow
Copy-Item (Join-Path $root 'dist') $publishDir -Recurse -Force

Write-Host 'Buat zip...' -ForegroundColor Yellow
if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}

Compress-Archive -Path (Join-Path $publishDir '*') -DestinationPath $zipPath

Write-Host "Selesai: $zipPath" -ForegroundColor Green
Write-Host 'Penerima perlu .NET 11 Desktop Runtime dan WebView2 Runtime.' -ForegroundColor DarkYellow
