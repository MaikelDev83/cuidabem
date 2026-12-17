# Copia a versao atual de cuidabem-app para dentro do projeto desktop.
# Uso: npm run sync (ou npm run dist:win, que sincroniza antes de empacotar)

$ErrorActionPreference = "Stop"

$origem = Join-Path (Split-Path $PSScriptRoot -Parent) "cuidabem-app"
$destino = Join-Path $PSScriptRoot "app"

if (-not (Test-Path (Join-Path $origem "index.html"))) {
    throw "Fonte nao encontrada: $origem\index.html"
}

New-Item -ItemType Directory -Force -Path $destino | Out-Null

$arquivos = @(
    "index.html",
    "cuidabem_gest_o_de_cuidadores_domiciliares.html",
    "manifest.webmanifest",
    "sw.js"
)

foreach ($arquivo in $arquivos) {
    Copy-Item (Join-Path $origem $arquivo) (Join-Path $destino $arquivo) -Force
}

# Recria cuidabem-offline para nao deixar arquivos antigos para tras.
$offlineOrigem = Join-Path $origem "cuidabem-offline"
$offlineDestino = Join-Path $destino "cuidabem-offline"
if (Test-Path $offlineDestino) {
    Remove-Item $offlineDestino -Recurse -Force
}
Copy-Item $offlineOrigem $offlineDestino -Recurse -Force

$icone = Join-Path $PSScriptRoot "build\icon.ico"
if (Test-Path $icone) {
    Copy-Item $icone (Join-Path $destino "icon.ico") -Force
} else {
    Write-Warning "Icone nao encontrado em $icone (o tray usara icone vazio)."
}

Write-Host "App sincronizado em $destino"
Write-Host "Agora rode: npm run dist:win"
