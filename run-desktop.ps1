$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$webProject = Join-Path $root 'package.json'
$solution = Join-Path $root 'desktop\ComboCosmos.slnx'
$exe = Join-Path $root 'desktop\ComboCosmos\bin\Debug\net11.0-windows\ComboCosmos.exe'
$webEntry = Join-Path $root 'dist\index.html'

Write-Host 'Combo Cosmos - build dan jalankan aplikasi desktop' -ForegroundColor Cyan

if (-not (Test-Path $webEntry)) {
    Write-Host 'Build game web...' -ForegroundColor Yellow
    Push-Location $root
    try {
        npm run build
        if ($LASTEXITCODE -ne 0) { throw 'Gagal membangun game web.' }
    }
    finally {
        Pop-Location
    }
}
else {
    Write-Host 'Game web sudah ter-build, lewati.' -ForegroundColor DarkGray
}

Write-Host 'Build wrapper desktop...' -ForegroundColor Yellow
dotnet build $solution
if ($LASTEXITCODE -ne 0) { throw 'Gagal membangun wrapper desktop.' }

if (-not (Test-Path $exe)) {
    throw "Executable tidak ditemukan: $exe"
}

Write-Host 'Menjalankan Combo Cosmos...' -ForegroundColor Green
& $exe
