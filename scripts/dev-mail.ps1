#requires -Version 5.1
<#
.SYNOPSIS
  Mailpit local para probar correos sin enviar nada real.

.DESCRIPTION
  Levanta `axllent/mailpit` en el Docker Engine de WSL2 Debian. Captura todo el
  SMTP en localhost:1025 y muestra la bandeja en http://localhost:8025.
  El backend lo usa con SMTP_HOST=127.0.0.1 y SMTP_PORT=1025.

  Uso:
    powershell -ExecutionPolicy Bypass -File scripts/dev-mail.ps1
    powershell -ExecutionPolicy Bypass -File scripts/dev-mail.ps1 -Stop
#>
param([switch]$Stop)

$ErrorActionPreference = "Stop"
$wslDistro = "Debian"
$container = "jovycandy-dev-mail"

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
  Write-Host "[dev-mail] detenido"
  exit 0
}

$state = Invoke-Docker @("inspect", "-f", "{{.State.Running}}", $container)
if ($state.ExitCode -eq 0 -and $state.Output -eq "true") {
  Write-Host "[dev-mail] ya está corriendo: http://localhost:8025"
  exit 0
}

Invoke-Docker @("rm", "-f", $container) | Out-Null
$run = Invoke-Docker @(
  "run", "-d", "--name", $container, "--restart", "unless-stopped",
  "-p", "127.0.0.1:1025:1025",
  "-p", "127.0.0.1:8025:8025",
  "axllent/mailpit:latest"
)
if ($run.ExitCode -ne 0) { throw "No se pudo arrancar Mailpit: $($run.Output)" }
Write-Host "[dev-mail] listo: SMTP localhost:1025 · bandeja http://localhost:8025"
