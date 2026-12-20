$ErrorActionPreference = "Stop"
$extName = "connectOutput.js"
$extPath = Join-Path (Join-Path (spicetify path userdata) "Extensions") $extName

spicetify config extensions "$extName-"
if (Test-Path $extPath) {
    Remove-Item -Path $extPath -Force
}
spicetify apply
Write-Host "Spicetify Easy Exclusive uninstalled." -ForegroundColor Yellow
