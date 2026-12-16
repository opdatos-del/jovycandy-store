#requires -Version 5.1
<#
.SYNOPSIS
  Prepara y verifica un entorno DEV local de JovyCandy sin crear un sistema de
  inicializacion paralelo.

.DESCRIPTION
  Orquesta los comandos existentes de Medusa:
    db:migrate -> seed:commerce -> seed:catalog (opcional) ->
    import:legacy:preview -> seed:card-hover
  y termina con bootstrap:check (solo lectura).

  La importacion historica solo se aplica con -ApplyLegacy. Sin ese flag se
  ejecuta el preview, que no escribe productos.

  -SeedCatalog siembra el catalogo Jovy de laboratorio (25 productos) y habilita
  la inicializacion de identidad comercial solo durante `seed:commerce`. Es
  para una base development aislada o efimera ya verificada; no se debe usar
  para escribir en una base compartida sin autorizacion explicita.

  Guardas:
  - rechaza produccion/staging;
  - exige PostgreSQL loopback y una base no historica;
  - no imprime contrasenas ni DATABASE_URL completa;
  - no repone stock ni borra datos.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -CheckOnly

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -SeedCatalog

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/bootstrap-dev.ps1 -ApplyLegacy -SeedCatalog
#>
[CmdletBinding()]
param(
  [switch]$CheckOnly,
  [switch]$ApplyLegacy,
  [switch]$SeedCatalog,
  [switch]$SkipRings
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backendEnv = Join-Path $root "apps/backend/.env"
$storefrontEnv = Join-Path $root "apps/storefront/.env.local"
$forbiddenDatabases = @("jovycandy_medusa_proto", "jovycandy_ecommerce_proto")

function Get-EnvValue {
  param([string]$Path, [string]$Key)
  if (-not (Test-Path -LiteralPath $Path)) { return $null }
  $pattern = "^\s*" + [regex]::Escape($Key) + "\s*="
  $line = Get-Content -LiteralPath $Path |
    Where-Object { $_ -match $pattern } |
    Select-Object -Last 1
  if (-not $line) { return $null }
  return ($line -replace $pattern, "").Trim().Trim('"').Trim("'")
}

function Assert-Version {
  param([string]$Name, [string]$Actual, [string]$Minimum, [string]$MaximumExclusive)
  $parsed = $null
  if (-not [version]::TryParse($Actual, [ref]$parsed)) {
    throw "$Name no devolvio una version valida: $Actual"
  }
  if ($parsed -lt [version]$Minimum -or $parsed -ge [version]$MaximumExclusive) {
    throw "$Name $Actual no cumple >= $Minimum y < $MaximumExclusive"
  }
  Write-Host "  $Name $Actual OK"
}

function Invoke-PnpmStep {
  param([string]$Label, [string[]]$Arguments)
  Write-Host ""
  Write-Host "== $Label =="
  & pnpm @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "$Label fallo con codigo $LASTEXITCODE"
  }
}

Write-Host "JovyCandy DEV bootstrap"
Write-Host "Repositorio: $root"

if (-not (Test-Path -LiteralPath $backendEnv)) {
  throw "Falta apps/backend/.env. Copia apps/backend/.env.example y completa secretos locales."
}
if (-not (Test-Path -LiteralPath $storefrontEnv)) {
  throw "Falta apps/storefront/.env.local. Copia apps/storefront/.env.example y completa valores locales."
}

Write-Host ""
Write-Host "== Dependencias =="
Assert-Version -Name "Node.js" -Actual ((& node -p "process.versions.node").Trim()) -Minimum "22.23.4" -MaximumExclusive "25.0.0"
Assert-Version -Name "pnpm" -Actual ((& pnpm --version).Trim()) -Minimum "11.17.0" -MaximumExclusive "12.0.0"

$deployment = $env:DEPLOYMENT_ENV
if (-not $deployment) { $deployment = Get-EnvValue -Path $backendEnv -Key "DEPLOYMENT_ENV" }
if (-not $deployment) {
  $deployment = if ($env:NODE_ENV -eq "production") { "production" } else { "development" }
}
if ($deployment -ne "development") {
  throw "DEPLOYMENT_ENV=$deployment. Este bootstrap solo opera en development."
}
Write-Host "  DEPLOYMENT_ENV=$deployment OK"

$databaseUrl = $env:DATABASE_URL
if (-not $databaseUrl) { $databaseUrl = Get-EnvValue -Path $backendEnv -Key "DATABASE_URL" }
if (-not $databaseUrl) { throw "DATABASE_URL no esta definida en el entorno ni en apps/backend/.env." }

try {
  $databaseUri = [uri]$databaseUrl
} catch {
  throw "DATABASE_URL no es una URL valida. No se imprime su valor."
}
$hostName = $databaseUri.Host.ToLowerInvariant()
$port = if ($databaseUri.Port -gt 0) { $databaseUri.Port } else { 5432 }
$databaseName = [uri]::UnescapeDataString($databaseUri.AbsolutePath.TrimStart("/"))
if ($hostName -notin @("127.0.0.1", "localhost", "[::1]", "::1")) {
  throw "DATABASE_URL apunta a un host no loopback ($hostName). Bootstrap cancelado."
}
if (-not $databaseName) { throw "DATABASE_URL no incluye nombre de base." }
if ($forbiddenDatabases -contains $databaseName) {
  throw "La base $databaseName es historica/prohibida. Bootstrap cancelado."
}
Write-Host "  PostgreSQL $hostName`:$port/$databaseName OK"

if ($CheckOnly) {
  Invoke-PnpmStep -Label "Verificacion DEV (solo lectura)" -Arguments @("--dir", "apps/backend", "bootstrap:check")
  Invoke-PnpmStep -Label "Identidad comercial Jovy (solo lectura)" -Arguments @("--dir", "apps/backend", "bootstrap:identity:check")
  Write-Host ""
  Write-Host "Chequeo completado. No se ejecutaron migraciones, seeds ni importaciones."
  exit 0
}

Push-Location $root
try {
  Invoke-PnpmStep -Label "Migraciones Medusa" -Arguments @("--dir", "apps/backend", "exec", "medusa", "db:migrate")
  # Seed inicial de base vacía (store/canal/región por defecto). Es idempotente:
  # se omite si ya existen entidades comerciales base.
  Invoke-PnpmStep -Label "Seed inicial base (idempotente)" -Arguments @("--dir", "apps/backend", "seed:initial")
  # seed:commerce registra la identidad Jovy solo si JOVY_IDENTITY_INIT_AUTHORIZED=1
  # (flujo efímero autorizado). En una base existente sin identidad aborta con
  # diagnóstico; no se ejecuta Init sobre DEV persistente por accidente.
  # -SeedCatalog es la autorización explícita para preparar un laboratorio
  # vendible en una base development aislada; la variable se limita al seed y
  # nunca queda en el entorno del servidor.
  $previousIdentityAuthorization = $env:JOVY_IDENTITY_INIT_AUTHORIZED
  if ($SeedCatalog) { $env:JOVY_IDENTITY_INIT_AUTHORIZED = "1" }
  try {
    Invoke-PnpmStep -Label "Infraestructura comercial de laboratorio" -Arguments @("--dir", "apps/backend", "seed:commerce")
  } finally {
    if ($SeedCatalog) {
      if ($null -eq $previousIdentityAuthorization) {
        Remove-Item Env:JOVY_IDENTITY_INIT_AUTHORIZED -ErrorAction SilentlyContinue
      } else {
        $env:JOVY_IDENTITY_INIT_AUTHORIZED = $previousIdentityAuthorization
      }
    }
  }
  if ($SeedCatalog) {
    Invoke-PnpmStep -Label "Catálogo Jovy de laboratorio" -Arguments @("--dir", "apps/backend", "seed:catalog")
  }
  Invoke-PnpmStep -Label "Identidad comercial Jovy (solo lectura)" -Arguments @("--dir", "apps/backend", "bootstrap:identity:check")
  Invoke-PnpmStep -Label "Preview del catalogo historico (sin escrituras)" -Arguments @("--dir", "apps/backend", "import:legacy:preview")

  if ($ApplyLegacy) {
    Write-Host ""
    Write-Host "ATENCION: -ApplyLegacy crea solo productos historicos ausentes. No borra ni actualiza productos existentes."
    Invoke-PnpmStep -Label "Aplicar catalogo historico" -Arguments @("--dir", "apps/backend", "import:legacy:apply")
  }

  if (-not $SkipRings) {
    Invoke-PnpmStep -Label "Assets visuales Rings" -Arguments @("--dir", "apps/backend", "seed:card-hover")
  }

  Invoke-PnpmStep -Label "Verificacion final DEV" -Arguments @("--dir", "apps/backend", "bootstrap:check")
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "Bootstrap terminado y verificado."
Write-Host "Siguiente paso: pnpm dev"
Write-Host "Comprueba: http://localhost:9000/health, http://localhost:9000/app y http://localhost:3000"
Write-Host "No se ejecuto restore-lab-inventory; la reposicion de stock requiere autorizacion explicita."
