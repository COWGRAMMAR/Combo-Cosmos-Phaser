param(
    [switch]$NoBuild
)

$ErrorActionPreference = 'Stop'

# PowerShell tidak mengikat "--no-build" ke [switch]$NoBuild. Flag itu masuk ke $args.
if ($args -contains '--no-build') {
    $NoBuild = $true
}

$root = $PSScriptRoot
$solution = Join-Path $root 'desktop\ComboCosmos.slnx'
$exe = Join-Path $root 'desktop\ComboCosmos\bin\Debug\net11.0-windows\ComboCosmos.exe'
$webEntry = Join-Path $root 'dist\index.html'

Write-Host 'Combo Cosmos - build dan jalankan aplikasi desktop' -ForegroundColor Cyan

if ($NoBuild) {
    Write-Host 'Lewati build, cek hasil build yang ada...' -ForegroundColor DarkYellow

    if (-not (Test-Path $exe)) {
        throw "Executable tidak ditemukan: $exe`nJalankan tanpa --no-build dulu."
    }

    if (-not (Test-Path $webEntry)) {
        throw "Game web tidak ditemukan: $webEntry`nJalankan tanpa --no-build dulu."
    }
}
else {
    Write-Host 'Build game web...' -ForegroundColor Yellow
    Push-Location $root
    try {
        npm run build
        if ($LASTEXITCODE -ne 0) { throw 'Gagal membangun game web.' }
    }
    finally {
        Pop-Location
    }

    Write-Host 'Build wrapper desktop...' -ForegroundColor Yellow
    dotnet build $solution
    if ($LASTEXITCODE -ne 0) { throw 'Gagal membangun wrapper desktop.' }

    if (-not (Test-Path $exe)) {
        throw "Executable tidak ditemukan: $exe"
    }
}

Write-Host 'Menjalankan Combo Cosmos...' -ForegroundColor Green
& $exe
