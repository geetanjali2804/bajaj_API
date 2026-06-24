# Git deploy automation script
Write-Host "=== INITIALIZING GIT REPOSITORY ===" -ForegroundColor Cyan
if (!(Test-Path .git)) {
    git init
    git branch -M main
}

Write-Host "=== ADDING FILES ===" -ForegroundColor Cyan
git add .

Write-Host "=== COMMITING FILES ===" -ForegroundColor Cyan
git commit -m "Deploy Graph and Cycle Visualizer project"

Write-Host "=== SETTING REMOTE ORIGIN ===" -ForegroundColor Cyan
# Remove existing origin remote if any, then add the correct one
git remote remove origin 2>$null
git remote add origin https://github.com/geetanjali2804/chitkara-challenge.git

Write-Host "=== PUSHING TO GITHUB ===" -ForegroundColor Cyan
Write-Host "Make sure you have created the public repository named 'chitkara-challenge' on GitHub first!" -ForegroundColor Yellow
git push -u origin main

Write-Host "=== FINISHED! ===" -ForegroundColor Green
