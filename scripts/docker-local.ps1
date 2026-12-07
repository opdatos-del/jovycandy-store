#requires -Version 5.1
<#
.SYNOPSIS
  Ejecuta Docker Compose del laboratorio local JovyCandy 3.0 sin exponer secretos.

.DESCRIPTION
  Lee las credenciales Stripe de prueba de los archivos locales ya ignorados por
  Git (`apps/backend/.env`, `apps/storefront/.env.local`) y el `whsec` vigente
  del listener de Stripe CLI. Solo las coloca en el entorno del proceso y
  delega en `docker compose`; nunca las imprime ni las escribe en archivos.

  Uso:
    powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 ps
    powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 logs backend
    powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 up -d --build
    powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 --profile admin up -d superadmin
    powershell -ExecutionPolicy Bypass -File scripts/docker-local.ps1 down
#>
# Sin [CmdletBinding] ni param(): PowerShell consumiría `-d` como parámetro
# común (Debug) y no llegaría a `docker compose`. `$args` lo preserva.
$ComposeArgs = $args

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

function Get-EnvValue {
  param([string]$File, [string]$Key)
  if (-not (Test-Path -LiteralPath $File)) { return $null }
  $pattern = "^\s*" + [regex]::Escape($Key) + "\s*="
  $line = Get-Content -LiteralPath $File |
    Where-Object { $_ -match $pattern } |
    Select-Object -Last 1
  if (-not $line) { return $null }
  return ($line -replace $pattern, "").Trim().Trim('"').Trim("'")
}

$backendEnv = Join-Path $root "apps/backend/.env"
$storefrontEnv = Join-Path $root "apps/storefront/.env.local"
$env:STRIPE_API_KEY = Get-EnvValue -File $backendEnv -Key "STRIPE_API_KEY"
$env:STRIPE_PUBLISHABLE_KEY = Get-EnvValue -File $storefrontEnv -Key "STRIPE_PUBLISHABLE_KEY"
$secret = (& stripe listen --print-secret 2>$null | Out-String).Trim()
if ($secret -match "^whsec_[A-Za-z0-9]+$") {
  $env:STRIPE_WEBHOOK_SECRET = $secret
}

foreach ($required in @("STRIPE_API_KEY", "STRIPE_PUBLISHABLE_KEY", "STRIPE_WEBHOOK_SECRET")) {
  if (-not (Get-Item "env:$required" -ErrorAction SilentlyContinue).Value) {
    throw "Falta $required. Verifica apps/backend/.env, apps/storefront/.env.local y Stripe CLI."
  }
}

Push-Location $root
try {
  & docker compose -p jovycandy-local -f compose.yaml -f compose.local.yaml @ComposeArgs
  exit $LASTEXITCODE
} finally {
  Pop-Location
}
