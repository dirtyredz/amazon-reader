<#
.SYNOPSIS
  Block-rate comparison: a few real `amazon-read search` runs via PIA and via the home connection.

.DESCRIPTION
  Each leg runs up to 5 distinct simple queries, one CLI process per query (--no-cache --json),
  paced like a person (random -PauseSeconds..2x between queries). A leg STOPS at its first block
  (exit 3), first "not on PIA" (exit 4) or first error; the rest of that leg is not run, so a home
  IP that is already blocked costs one probe. Prints a table: leg, tried, ok, stopped (reason).
  It never connects, reconnects or re-regions PIA: connect PIA yourself before the pia leg; the CLI's
  egress guard refuses to run otherwise.
  Exit codes: 0 table printed (blocks are results, not failures), 1 prerequisite missing.

.PARAMETER DryRun
  Run nothing; print the legs, queries and commands.
.PARAMETER Legs
  Which legs, in order (default pia, home).
.PARAMETER PauseSeconds
  Minimum pause between queries in a leg (default 30; actual pause is random up to twice this).
#>
[CmdletBinding()]
param(
  [switch]$DryRun,
  [ValidateSet('pia', 'home')][string[]]$Legs = @('pia', 'home'),
  [int]$PauseSeconds = 30
)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\owner\owner-run.ps1')
Initialize-OwnerRun 'block-rate'

$queries = @('usb c cable', 'stainless steel water bottle', 'aa batteries', 'notebook paper', 'phone stand')
$node = Find-Tool 'node'
if (-not $node) { Complete-OwnerRun 1 'node was not found on PATH.' }
$cli = Join-Path $script:RepoRoot 'bin\amazon-read.js'
$mode = if ($DryRun) { 'dry run' } else { 'execute' }
Write-Log "Block-rate comparison ($mode): legs $($Legs -join ', '); $($queries.Count) queries per leg."

function Get-CliArgs([string]$Leg, [string]$Query) {
  $a = @($cli, 'search', ('"{0}"' -f $Query), '--no-cache', '--json', '--max', '5')
  if ($Leg -eq 'pia') { $a += '--via-pia' }
  return $a
}

if ($DryRun) {
  foreach ($leg in $Legs) {
    foreach ($q in $queries) { Write-Log "DRY RUN [$leg]: node $((Get-CliArgs $leg $q) -join ' ')" }
  }
  Write-Log 'DRY RUN: each leg stops at its first exit 3 (blocked), 4 (not on PIA) or other failure.'
  Complete-OwnerRun 0
}

$outFile = Join-Path $script:RepoRoot ".tmp\block-rate-$PID.out"
$errFile = Join-Path $script:RepoRoot ".tmp\block-rate-$PID.err"
$rows = @()
foreach ($leg in $Legs) {
  $tried = 0; $ok = 0; $stopped = ''
  foreach ($q in $queries) {
    if ($tried -gt 0) { Start-Sleep -Seconds (Get-Random -Minimum $PauseSeconds -Maximum (2 * $PauseSeconds + 1)) }
    $tried++
    $p = Start-Process -FilePath $node -ArgumentList (Get-CliArgs $leg $q) -WorkingDirectory $script:RepoRoot -NoNewWindow -Wait -PassThru `
      -RedirectStandardOutput $outFile -RedirectStandardError $errFile
    $err = (Get-Content -LiteralPath $errFile -Raw -ErrorAction SilentlyContinue)
    $err = if ($err) { $err.Trim() } else { '' }
    Write-Log "[$leg] '$q' -> exit $($p.ExitCode) $err"
    if ($p.ExitCode -eq 0) { $ok++; continue }
    $stopped = switch ($p.ExitCode) { 3 { "blocked: $err" } 4 { "not on PIA: $err" } default { "error (exit $($p.ExitCode)): $err" } }
    break
  }
  $rows += [pscustomobject]@{ leg = $leg; tried = $tried; ok = $ok; stopped = $stopped }
}
Remove-Item -LiteralPath $outFile, $errFile -ErrorAction SilentlyContinue
($rows | Format-Table -AutoSize -Wrap | Out-String).Trim() -split "`r?`n" | ForEach-Object { Write-Log $_ }
Complete-OwnerRun 0
