#requires -Version 5.1
<#
.SYNOPSIS
  PostgreSQL de desarrollo para correr backend y storefront nativos con `pnpm dev`.

.DESCRIPTION
  Usa el volumen migrado `jovycandy-local_postgres-data` en el Docker Engine de
  WSL2 Debian, publicando solo el puerto 5433. Así los puertos 3000 y 9000
  quedan libres para los procesos nativos de Next.js y Medusa, sin reconstruir
  imágenes en cada cambio.

  Uso:
    powershell -ExecutionPolicy Bypass -File scripts/dev-db.ps1
    powershell -ExecutionPolicy Bypass -File scripts/dev-db.ps1 -Stop
#>
param([switch]$Stop)

$ErrorActionPreference = "Stop"
$wslDistro = "Debian"
$container = "jovycandy-dev-db"
$volume = "jovycandy-local_postgres-data"
$image = "postgres:16.10-alpine"
$port = 5433

function Invoke-Docker {
  param([string[]]$Arguments)
  $previousErrorAction = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $output = & wsl -d $wslDistro -- env "DOCKER_HOST=unix:///var/run/docker.sock" /usr/bin/docker @Arguments 2>&1
  } finally {
    $ErrorActionPreference = $previousErrorAction
  }
  return @{ ExitCode = $LASTEXITCODE; Output = ($output | Out-String).Trim() }
}

if ($Stop) {
  Invoke-Docker @("rm", "-f", $container) | Out-Null
  Write-Host "[dev-db] detenido"
  exit 0
}

$state = Invoke-Docker @("inspect", "-f", "{{.State.Running}}", $container)
if ($state.ExitCode -eq 0 -and $state.Output -eq "true") {
  Write-Host "[dev-db] ya está corriendo en localhost:$port"
  exit 0
}

Invoke-Docker @("rm", "-f", $container) | Out-Null
$run = Invoke-Docker @(
  "run", "-d", "--name", $container, "--restart", "unless-stopped",
  "-e", "POSTGRES_USER=jovy",
  "-e", "POSTGRES_PASSWORD=jovy_demo_local_password",
  "-e", "POSTGRES_DB=jovycandy_demo",
  "-p", "127.0.0.1:${port}:5432",
  "-v", "${volume}:/var/lib/postgresql/data",
  $image
)
if ($run.ExitCode -ne 0) { throw "No se pudo arrancar PostgreSQL: $($run.Output)" }

for ($attempt = 0; $attempt -lt 40; $attempt++) {
  $probe = Invoke-Docker @("exec", $container, "pg_isready", "-U", "jovy")
  if ($probe.ExitCode -eq 0) {
    Write-Host "[dev-db] listo en localhost:$port (base jovycandy_demo)"
    exit 0
  }
  Start-Sleep -Seconds 2
}
throw "PostgreSQL de desarrollo no quedó listo."
