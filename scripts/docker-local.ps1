#requires -Version 5.1
<#
.SYNOPSIS
  Ejecuta Docker Compose del laboratorio local JovyCandy 3.0 sin exponer secretos.

.DESCRIPTION
  Lee las credenciales Stripe de prueba de los archivos locales ya ignorados por
  Git (`apps/backend/.env`, `apps/storefront/.env.local`) y el `whsec` vigente
  del listener de Stripe CLI. Solo las coloca en el entorno del proceso y
  delega en Docker Engine dentro de WSL2 Debian; nunca las imprime ni las
  escribe en archivos.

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

$demoAdminEmail = $env:DEMO_ADMIN_EMAIL
if (-not $demoAdminEmail) { $demoAdminEmail = Get-EnvValue -File (Join-Path $root ".env") -Key "DEMO_ADMIN_EMAIL" }
if (-not $demoAdminEmail) { $demoAdminEmail = "admin@jovy.mx" }
if ($demoAdminEmail -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') {
  throw "DEMO_ADMIN_EMAIL no es un correo válido."
}

$demoAdminPassword = $env:DEMO_ADMIN_PASSWORD
if (-not $demoAdminPassword) {
  $demoAdminPassword = Get-EnvValue -File (Join-Path $root ".env") -Key "DEMO_ADMIN_PASSWORD"
}
if (-not $demoAdminPassword -or $demoAdminPassword.Length -lt 16) {
  throw "Falta DEMO_ADMIN_PASSWORD (>= 16 caracteres) en el entorno o en .env. Genera un .env local con scripts/demo/generate-demo-env.ps1."
}
if ($demoAdminPassword -notmatch '^[A-Za-z0-9._~-]{16,}$') {
  throw "DEMO_ADMIN_PASSWORD contiene caracteres no admitidos por el helper; usa letras, números, punto, guion o guion bajo."
}

$wslDistro = "Debian"
$wslRoot = "/mnt/" + $root.Substring(0, 1).ToLowerInvariant() + ($root.Substring(2) -replace '\\', '/')
$quotedArgs = ($ComposeArgs | ForEach-Object { "'" + ($_ -replace "'", "'\''") + "'" }) -join " "
$envParts = @(
  "STRIPE_API_KEY='$($env:STRIPE_API_KEY)'",
  "STRIPE_PUBLISHABLE_KEY='$($env:STRIPE_PUBLISHABLE_KEY)'",
  "STRIPE_WEBHOOK_SECRET='$($env:STRIPE_WEBHOOK_SECRET)'",
  "MEDUSA_PORT=9000",
  "STOREFRONT_PORT=3000",
  "POSTGRES_PORT=5433",
  # DEMO_BIND_ADDRESS permite abrir el laboratorio desde la IP de WSL o la LAN.
  # Sigue siendo un entorno local con Stripe en modo prueba y capture=false.
  "DEMO_BIND_ADDRESS=$(if ($env:DEMO_BIND_ADDRESS) { $env:DEMO_BIND_ADDRESS } else { '0.0.0.0' })",
  "PUBLIC_MEDUSA_URL=http://localhost:9000",
  "PUBLIC_STOREFRONT_URL=http://localhost:3000",
  "DEMO_ADMIN_EMAIL='$demoAdminEmail'",
  "DEMO_ADMIN_PASSWORD='$demoAdminPassword'",
  "DOCKER_HOST=unix:///var/run/docker.sock"
) -join " "

$command = "cd '$wslRoot' && $envParts /usr/bin/docker compose -p jovycandy-local -f compose.yaml -f compose.local.yaml $quotedArgs"
& wsl -d $wslDistro -- bash -lc $command
exit $LASTEXITCODE
