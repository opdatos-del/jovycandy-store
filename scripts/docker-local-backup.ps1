#requires -Version 5.1
<#
.SYNOPSIS
  Backup y restauración verificable de los volúmenes Docker del laboratorio local.

.DESCRIPTION
  Descubre los volúmenes reales del proyecto Compose (por etiqueta, nunca por
  nombre fijo), respalda PostgreSQL y los medios, y restaura en recursos Docker
  nuevos y desechables para comparar registros y SHA-256.

  Para mantener coherencia entre base y medios se detiene el backend antes de
  capturar ambos y se reinicia al terminar. No se elimina ni sobrescribe ningún
  volumen del proyecto original.

  Uso:
    powershell -ExecutionPolicy Bypass -File scripts/docker-local-backup.ps1 -Action backup
    powershell -ExecutionPolicy Bypass -File scripts/docker-local-backup.ps1 -Action restore -BackupDirectory <ruta>
    powershell -ExecutionPolicy Bypass -File scripts/docker-local-backup.ps1 -Action verify -BackupDirectory <ruta>
#>
[CmdletBinding()]
param(
  [ValidateSet("backup", "restore", "verify")]
  [string]$Action = "backup",
  [string]$BackupDirectory,
  [string]$Project = "jovycandy-local",
  [string]$RestoreProject = "jovycandy-restore"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$postgresContainer = "$Project-postgres-1"
$backendContainer = "$Project-backend-1"
$postgresImage = "postgres:16.10-alpine"
$backupRoot = Join-Path $env:LOCALAPPDATA "JovyCandy\docker-local-backups"
$wslDistro = "Debian"

function Invoke-Docker {
  param([string[]]$Arguments, [switch]$AllowFailure)
  $previousErrorAction = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $output = & wsl -d $wslDistro -- env "DOCKER_HOST=unix:///var/run/docker.sock" /usr/bin/docker @Arguments 2>&1
  } finally {
    $ErrorActionPreference = $previousErrorAction
  }
  if ($LASTEXITCODE -ne 0 -and -not $AllowFailure) {
    throw "docker $($Arguments -join ' ') falló: $output"
  }
  return $output
}

function ConvertTo-WslPath {
  param([string]$Path)
  $resolved = (Resolve-Path -LiteralPath $Path).Path
  $drive = $resolved.Substring(0, 1).ToLowerInvariant()
  return "/mnt/$drive" + ($resolved.Substring(2) -replace '\\', '/')
}

function Get-ProjectVolume {
  param([string]$ShortName)
  $volumes = Invoke-Docker @("volume", "ls", "-q", "--filter", "label=com.docker.compose.project=$Project")
  foreach ($volume in $volumes) {
    $inspect = (Invoke-Docker @("volume", "inspect", $volume)) -join "`n"
    $label = ($inspect | ConvertFrom-Json).Labels.'com.docker.compose.volume'
    if ($label -eq $ShortName) { return $volume.Trim() }
  }
  # Los volúmenes migrados desde Docker Desktop no conservan etiquetas Compose;
  # el nombre determinista del proyecto sigue siendo válido.
  $expected = "${Project}_${ShortName}"
  try {
    Invoke-Docker @("volume", "inspect", $expected) | Out-Null
    return $expected
  } catch {}
  throw "No existe el volumen $ShortName en el proyecto $Project."
}

function Get-PostgresEnvironment {
  $values = @{}
  foreach ($name in @("POSTGRES_USER", "POSTGRES_DB")) {
    $values[$name] = (Invoke-Docker @("exec", $postgresContainer, "printenv", $name)).Trim()
  }
  return $values
}

function Assert-BackupFiles {
  param([string]$Directory)
  foreach ($file in @("postgres.sql.gz", "media.tgz", "manifest.json")) {
    if (-not (Test-Path -LiteralPath (Join-Path $Directory $file))) {
      throw "Falta $file en el respaldo $Directory."
    }
  }
  $mounted = (Resolve-Path -LiteralPath $Directory).Path
  $mountedWsl = ConvertTo-WslPath $mounted
  Invoke-Docker @("run", "--rm", "-v", "${mountedWsl}:/backup:ro", $postgresImage,
    "sh", "-c", "gzip -t /backup/postgres.sql.gz && tar -tzf /backup/media.tgz > /dev/null") | Out-Null
}

function Backup {
  if (-not $BackupDirectory) {
    $BackupDirectory = Join-Path $backupRoot (Get-Date -Format "yyyyMMddTHHmmssZ")
  }
  $postgresVolume = Get-ProjectVolume "postgres-data"
  $mediaVolume = Get-ProjectVolume "media-data"
  $demoVolume = Get-ProjectVolume "demo-data"
  $database = Get-PostgresEnvironment
  New-Item -ItemType Directory -Path $BackupDirectory -Force | Out-Null
  $mounted = (Resolve-Path -LiteralPath $BackupDirectory).Path
  $mountedWsl = ConvertTo-WslPath $mounted

  Write-Host "[backup] deteniendo backend para congelar escrituras…"
  Invoke-Docker @("stop", $backendContainer) | Out-Null
  try {
    Write-Host "[backup] PostgreSQL $postgresVolume"
    $dumpCommand = "docker exec $postgresContainer pg_dump -U $($database.POSTGRES_USER) $($database.POSTGRES_DB) | gzip > '$mountedWsl/postgres.sql.gz'"
    $dumpOutput = & wsl -d $wslDistro -- env "DOCKER_HOST=unix:///var/run/docker.sock" bash -lc $dumpCommand 2>&1
    if ($LASTEXITCODE -ne 0) {
      throw "pg_dump falló: $dumpOutput"
    }

    Write-Host "[backup] medios $mediaVolume"
    Invoke-Docker @("run", "--rm", "-v", "${mediaVolume}:/data:ro", "-v", "${mountedWsl}:/backup",
      $postgresImage, "tar", "-czf", "/backup/media.tgz", "-C", "/data", ".") | Out-Null

    Write-Host "[backup] publishable key $demoVolume"
    Invoke-Docker @("run", "--rm", "-v", "${demoVolume}:/data:ro", "-v", "${mountedWsl}:/backup",
      $postgresImage, "tar", "-czf", "/backup/demo-data.tgz", "-C", "/data", ".") | Out-Null

    $mediaHash = (Invoke-Docker @("run", "--rm", "-v", "${mediaVolume}:/data:ro", $postgresImage,
      "sh", "-c", "find /data -type f | sort | xargs -r sha256sum | sha256sum")).Trim()
    $manifest = [ordered]@{
      createdAt = (Get-Date).ToUniversalTime().ToString("o")
      project = $Project
      postgresVolume = $postgresVolume
      mediaVolume = $mediaVolume
      demoDataVolume = $demoVolume
      database = $database.POSTGRES_DB
      mediaManifestSha256 = $mediaHash
      consistency = "backend detenido durante pg_dump y tar de medios"
    }
    $manifest | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $mounted "manifest.json") -Encoding utf8
  } finally {
    Write-Host "[backup] reiniciando backend…"
    Invoke-Docker @("start", $backendContainer) | Out-Null
  }

  Assert-BackupFiles -Directory $mounted
  Write-Host "[backup] OK $mounted"
  Get-ChildItem -LiteralPath $mounted | Select-Object Name, Length
}

function Compare-Databases {
  param([string]$RestoreContainer, [string]$RestoreDatabase)
  $database = Get-PostgresEnvironment
  $sqlFile = Join-Path $env:TEMP "jovy-verify-$PID.sql"
  @(
    'select count(*) from product;',
    'select count(*) from "order";',
    'select count(*) from api_key;',
    'select count(*) from payment;'
  ) | Set-Content -LiteralPath $sqlFile -Encoding ascii
  try {
    $sqlFileWsl = ConvertTo-WslPath $sqlFile
    foreach ($container in @($postgresContainer, $RestoreContainer)) {
      Invoke-Docker @("cp", $sqlFileWsl, "${container}:/tmp/verify.sql") | Out-Null
    }
    $original = (Invoke-Docker @("exec", $postgresContainer, "psql", "-U", $database.POSTGRES_USER,
      "-d", $database.POSTGRES_DB, "-At", "-f", "/tmp/verify.sql")) -join "`n"
    $restored = (Invoke-Docker @("exec", $RestoreContainer, "psql", "-U", $database.POSTGRES_USER,
      "-d", $RestoreDatabase, "-At", "-f", "/tmp/verify.sql")) -join "`n"
    if ($original -ne $restored) {
      throw "Los registros restaurados no coinciden.`nOriginal:`n$original`nRestaurado:`n$restored"
    }
    Write-Host "[restore] registros coinciden (product/order/api_key/payment):`n$original"
  } finally {
    Remove-Item -LiteralPath $sqlFile -Force -ErrorAction SilentlyContinue
  }
}

function Restore {
  if (-not $BackupDirectory) { throw "Indica -BackupDirectory con el respaldo a restaurar." }
  $mounted = (Resolve-Path -LiteralPath $BackupDirectory).Path
  $mountedWsl = ConvertTo-WslPath $mounted
  Assert-BackupFiles -Directory $mounted
  $manifest = Get-Content -LiteralPath (Join-Path $mounted "manifest.json") -Raw | ConvertFrom-Json

  $postgresVolume = "${RestoreProject}_postgres-data"
  $mediaVolume = "${RestoreProject}_media-data"
  $container = "$RestoreProject-postgres"
  $database = Get-PostgresEnvironment

  Invoke-Docker @("rm", "-f", $container) -AllowFailure | Out-Null
  # Los volúmenes de restauración son desechables y llevan el prefijo explícito
  # del proyecto de restauración; nunca se tocan los del laboratorio original.
  Invoke-Docker @("volume", "rm", "-f", $postgresVolume) -AllowFailure | Out-Null
  Invoke-Docker @("volume", "rm", "-f", $mediaVolume) -AllowFailure | Out-Null
  Invoke-Docker @("volume", "create", $postgresVolume) | Out-Null
  Invoke-Docker @("volume", "create", $mediaVolume) | Out-Null
  Invoke-Docker @("run", "-d", "--name", $container,
    "-e", "POSTGRES_USER=$($database.POSTGRES_USER)",
    "-e", "POSTGRES_PASSWORD=restore-only-password",
    "-e", "POSTGRES_DB=$($database.POSTGRES_DB)",
    "-v", "${postgresVolume}:/var/lib/postgresql/data",
    $postgresImage) | Out-Null

  try {
    $ready = $false
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
      $probe = & wsl -d $wslDistro -- env "DOCKER_HOST=unix:///var/run/docker.sock" /usr/bin/docker exec $container pg_isready -U $database.POSTGRES_USER 2>&1
      if ($LASTEXITCODE -eq 0) { $ready = $true; break }
      Start-Sleep -Seconds 2
    }
    if (-not $ready) { throw "PostgreSQL de restauración no quedó listo." }

    Invoke-Docker @("cp", "$mountedWsl/postgres.sql.gz", "${container}:/tmp/postgres.sql.gz") | Out-Null
    Invoke-Docker @("exec", $container, "sh", "-c",
      "gunzip -c /tmp/postgres.sql.gz | psql -v ON_ERROR_STOP=1 -U $($database.POSTGRES_USER) -d $($database.POSTGRES_DB)") | Out-Null
    Invoke-Docker @("exec", $container, "rm", "-f", "/tmp/postgres.sql.gz") | Out-Null

    Invoke-Docker @("run", "--rm", "-v", "${mediaVolume}:/data", "-v", "${mountedWsl}:/backup:ro",
      $postgresImage, "sh", "-c", "tar -xzf /backup/media.tgz -C /data && touch /data/.write-probe && rm /data/.write-probe") | Out-Null

    $restoredMediaHash = (Invoke-Docker @("run", "--rm", "-v", "${mediaVolume}:/data:ro", $postgresImage,
      "sh", "-c", "find /data -type f | sort | xargs -r sha256sum | sha256sum")).Trim()
    if ($restoredMediaHash -ne $manifest.mediaManifestSha256) {
      throw "SHA-256 de medios distinto: $restoredMediaHash != $($manifest.mediaManifestSha256)"
    }
    Write-Host "[restore] medios coinciden: $restoredMediaHash"
    Compare-Databases -RestoreContainer $container -RestoreDatabase $database.POSTGRES_DB
  } finally {
    Invoke-Docker @("rm", "-f", $container) -AllowFailure | Out-Null
  }

  Write-Host "[restore] OK en $postgresVolume / $mediaVolume (recursos desechables; original intacto)"
}

function Verify {
  if (-not $BackupDirectory) { throw "Indica -BackupDirectory con el respaldo a verificar." }
  $mounted = (Resolve-Path -LiteralPath $BackupDirectory).Path
  Assert-BackupFiles -Directory $mounted
  Write-Host "[verify] archivos y manifiesto válidos en $mounted"
}

switch ($Action) {
  "backup" { Backup }
  "restore" { Restore }
  "verify" { Verify }
}
