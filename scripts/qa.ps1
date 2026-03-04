$ErrorActionPreference = 'Stop'

Write-Host '== Site frontend: lint + build ==' -ForegroundColor Cyan
Push-Location "$PSScriptRoot\..\BibliothequeNumerique_Frondend\site-bibliotheque-frontend"
npm.cmd run lint
npm.cmd run build
Pop-Location

Write-Host '== Admin frontend: lint + build ==' -ForegroundColor Cyan
Push-Location "$PSScriptRoot\..\BibliothequeNumerique_Frondend\admin-bibliotheque-frontend"
npm.cmd run lint
npm.cmd run build
Pop-Location

Write-Host '== Backend: PHP syntax check ==' -ForegroundColor Cyan
Push-Location "$PSScriptRoot\..\BibliothequeNumerique_Backend"
Get-ChildItem -Recurse -Filter *.php | ForEach-Object { php -l $_.FullName | Out-Host }
Pop-Location

Write-Host 'QA complete.' -ForegroundColor Green
