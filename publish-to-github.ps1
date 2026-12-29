# Publishes the AgroXAI static site to a GitHub repository and enables GitHub Pages.
# Usage:
#   $env:GITHUB_TOKEN = "ghp_..."        # token with repo + pages (or classic repo) scope
#   powershell -ExecutionPolicy Bypass -File .\publish-to-github.ps1 -RepoName agroxai
# Requires: git installed and a git identity configured (git config user.name / user.email).

param(
  [string]$RepoName = "agroxai",
  [string]$Description = "AgroXAI - Explainable AI-Driven Crop Recommendation System for Agriculture 4.0",
  [string]$Token = $env:GITHUB_TOKEN
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

if (-not $Token) {
  $secure = Read-Host "GitHub Personal Access Token (input hidden)" -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  $Token = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}
if (-not $Token) { Write-Host "[ERROR] No GitHub token provided." -ForegroundColor Red; exit 1 }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Write-Host "[ERROR] git is not installed." -ForegroundColor Red; exit 1 }
if (-not (git config user.email)) { Write-Host "[ERROR] Set a git identity first: git config --global user.name `"Your Name`"; git config --global user.email `"you@example.com`"" -ForegroundColor Red; exit 1 }

$headers = @{
  Authorization = "Bearer $Token"
  Accept = "application/vnd.github+json"
  "X-GitHub-Api-Version" = "2022-11-28"
  "User-Agent" = "AgroXAI-publisher"
}

Write-Host "1/5 Identifying GitHub account..."
$user = Invoke-RestMethod -Uri "https://api.github.com/user" -Headers $headers -Method Get
$login = $user.login
Write-Host "    Account: $login"

Write-Host "2/5 Creating repository $login/$RepoName (if missing)..."
$exists = $true
try {
  Invoke-RestMethod -Uri "https://api.github.com/repos/$login/$RepoName" -Headers $headers -Method Get | Out-Null
} catch {
  $exists = $false
}
if (-not $exists) {
  $body = @{ name = $RepoName; description = $Description; private = $false; has_issues = $true; has_wiki = $false } | ConvertTo-Json
  Invoke-RestMethod -Uri "https://api.github.com/user/repos" -Headers $headers -Method Post -Body $body -ContentType "application/json" | Out-Null
  Write-Host "    Repository created."
} else {
  Write-Host "    Repository already exists - reusing it."
}

Write-Host "3/5 Committing the project (respecting .gitignore, .venv excluded)..."
if (-not (Test-Path ".git")) { git init | Out-Null }
git add -A
$changes = git status --porcelain
if ($changes) { git commit -m "AgroXAI: explainable crop recommendation platform" | Out-Null }
git branch -M main | Out-Null

Write-Host "4/5 Pushing to GitHub..."
$pushUrl = "https://github.com/$login/$RepoName.git"
git -c http.extraHeader="Authorization: Bearer $Token" push $pushUrl "HEAD:main" --force-with-lease 2>$null
if ($LASTEXITCODE -ne 0) {
  git -c http.extraHeader="Authorization: Bearer $Token" push $pushUrl "HEAD:main"
}

Write-Host "5/5 Enabling GitHub Pages (branch main, root)..."
$pagesBody = @{ source = @{ branch = "main"; path = "/" } } | ConvertTo-Json -Depth 4
try {
  Invoke-RestMethod -Uri "https://api.github.com/repos/$login/$RepoName/pages" -Headers $headers -Method Post -Body $pagesBody -ContentType "application/json" | Out-Null
  Write-Host "    GitHub Pages enabled."
} catch {
  try {
    Invoke-RestMethod -Uri "https://api.github.com/repos/$login/$RepoName/pages" -Headers $headers -Method Put -Body $pagesBody -ContentType "application/json" | Out-Null
    Write-Host "    GitHub Pages configuration updated."
  } catch {
    Write-Host "    Pages could not be enabled automatically: $($_.Exception.Message)" -ForegroundColor Yellow
    Write-Host "    Enable it manually: Settings -> Pages -> Deploy from a branch -> main -> / (root)." -ForegroundColor Yellow
  }
}

$site = if ($RepoName -ieq "$login.github.io") { "https://$login.github.io/" } else { "https://$login.github.io/$RepoName/" }
Write-Host ""
Write-Host "Done. Repository: https://github.com/$login/$RepoName" -ForegroundColor Green
Write-Host "Site URL (may take 1-3 minutes on first deploy): $site" -ForegroundColor Green
