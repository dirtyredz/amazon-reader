<#
.SYNOPSIS
  Install the reader's dedicated Chrome (pinned Chrome for Testing build) to C:\Tools\amazon-reader-chrome.

.DESCRIPTION
  The PIA split-tunnel rule matches by exe path, so `amazon-read --via-pia` needs its own chrome.exe at a
  stable absolute path, separate from the owner's Chrome (which must stay off the VPN).
  Downloads the pinned win64 zip from the official Chrome for Testing bucket into <repo>\.tmp\chrome-download\
  (reused if already there), refuses it unless its SHA256 matches the pinned value, extracts it, replaces
  -InstallDir (only if it is empty or was installed by this script) and grants the AppContainer SIDs
  read/execute on it (Chrome's sandbox needs that outside Program Files). Chrome for Testing binaries are not
  Authenticode-signed, so the pinned SHA256 is the only integrity check (computed 2026-12-09 and
  cross-checked against the bucket's stored MD5).
  Exit codes: 0 done (or dry run), 1 prerequisite/refusal, 2 the install failed.

.PARAMETER DryRun
  Change nothing; print what would happen.
.PARAMETER InstallDir
  Target folder (default C:\Tools\amazon-reader-chrome). Must match the PIA rule path.
#>
[CmdletBinding()]
param(
  [switch]$DryRun,
  [string]$InstallDir = 'C:\Tools\amazon-reader-chrome'
)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
. (Join-Path $PSScriptRoot '..\owner\owner-run.ps1')
Initialize-OwnerRun 'fetch-chrome'

$version = '160.0.8195.19'
$url = "https://storage.googleapis.com/chrome-for-testing-public/$version/win64/chrome-win64.zip"
$sha256 = '577f8245ed6d21399e7e45b3a0b1c1175cb908520497587f12c5d18bef00d68e'
$marker = 'amazon-reader-chrome.version'

$mode = if ($DryRun) { 'dry run' } else { 'execute' }
Write-Log "Chrome for Testing $version -> $InstallDir ($mode)"
$exe = Join-Path $InstallDir 'chrome.exe'
$markerPath = Join-Path $InstallDir $marker
if ((Test-Path -LiteralPath $markerPath) -and ((Get-Content -LiteralPath $markerPath -Raw).Trim() -eq $version) -and (Test-Path -LiteralPath $exe)) {
  Write-Log "Already installed: $exe ($version)."
  Complete-OwnerRun 0
}
if ((Test-Path -LiteralPath $InstallDir) -and -not (Test-Path -LiteralPath $markerPath) -and @(Get-ChildItem -LiteralPath $InstallDir -Force).Count -gt 0) {
  Complete-OwnerRun 1 "$InstallDir exists, is not empty and was not installed by this script; refusing to replace it."
}

$dlDir = Join-Path $script:RepoRoot '.tmp\chrome-download'
$zip = Join-Path $dlDir "chrome-win64-$version.zip"
if ($DryRun) {
  $have = if (Test-Path -LiteralPath $zip) { 'reuse the downloaded zip' } else { "download $url" }
  Write-Log "DRY RUN: would $have, require SHA256 $sha256, extract and install to $InstallDir."
  Complete-OwnerRun 0
}

try {
  New-Item -ItemType Directory -Path $dlDir -Force | Out-Null
  if (-not (Test-Path -LiteralPath $zip)) {
    Write-Log "Downloading $url"
    Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
  } else { Write-Log "Reusing $zip" }
  $got = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLower()
  if ($got -ne $sha256) {
    Remove-Item -LiteralPath $zip -Force
    Complete-OwnerRun 2 "SHA256 mismatch (got $got); download deleted."
  }
  Write-Log 'SHA256 OK.'

  $extract = Join-Path $dlDir "extract-$PID"
  Expand-Archive -LiteralPath $zip -DestinationPath $extract -Force
  $src = Join-Path $extract 'chrome-win64'
  if (-not (Test-Path -LiteralPath (Join-Path $src 'chrome.exe'))) { Complete-OwnerRun 2 'chrome.exe not found in the archive.' }

  if (Test-Path -LiteralPath $InstallDir) { Remove-Item -LiteralPath $InstallDir -Recurse -Force }
  New-Item -ItemType Directory -Path (Split-Path -Parent $InstallDir) -Force | Out-Null
  Move-Item -LiteralPath $src -Destination $InstallDir
  Remove-Item -LiteralPath $extract -Recurse -Force
  Set-Content -LiteralPath $markerPath -Value $version -Encoding ASCII
  # Chrome's sandboxed processes (AppContainer) must read the exe dir, or the network service crashes.
  foreach ($sid in '*S-1-15-2-1', '*S-1-15-2-2') {
    $code = Invoke-Native 'icacls.exe' @($InstallDir, '/grant', "${sid}:(OI)(CI)(RX)", '/T', '/Q')
    if ($code -ne 0) { Complete-OwnerRun 2 "icacls grant $sid failed (exit $code)." }
  }
  Write-Log "Installed: $exe"
  Complete-OwnerRun 0
} catch {
  Complete-OwnerRun 2 $_.Exception.Message
}
