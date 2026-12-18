param(
    [string]$RepoUrl = ""
)

$ErrorActionPreference = "Stop"
$extName = "connectOutput.js"
$extDir = Join-Path (spicetify path userdata) "Extensions"
New-Item -ItemType Directory -Force -Path $extDir | Out-Null

$localSource = if ($PSScriptRoot) {
    Join-Path (Split-Path -Parent $PSScriptRoot) $extName
} else {
    ""
}

$destPath = Join-Path $extDir $extName

if ($localSource -and (Test-Path $localSource)) {
    Copy-Item -Path $localSource -Destination $destPath -Force
    Write-Host "Copied local $extName to $destPath" -ForegroundColor Green
} elseif ($RepoUrl) {
    Invoke-WebRequest -UseBasicParsing -Uri "$RepoUrl/$extName" -OutFile $destPath
    Write-Host "Downloaded $extName to $destPath" -ForegroundColor Green
} else {
    throw "Local $extName not found. Clone the repository first or pass -RepoUrl."
}

spicetify config extensions $extName
spicetify apply
Write-Host "Spicetify Better Output Changer installed successfully!" -ForegroundColor Cyan
