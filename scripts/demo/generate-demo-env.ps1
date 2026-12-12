# Genera `.env` local de la demo con secretos independientes.
#
# No imprime valores. El archivo queda fuera de Git por `.gitignore`.
# Requiere PowerShell 5.1 o superior.
param(
  [string]$Path = (Join-Path (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)) ".env"),
  [switch]$Force
)

$ErrorActionPreference = "Stop"
$resolved = [IO.Path]::GetFullPath($Path)
if ((Test-Path -LiteralPath $resolved) -and -not $Force) {
  throw "Ya existe $resolved. Usa -Force solo si vas a rotar todos los secretos."
}

function New-RandomBytes([int]$Length) {
  $bytes = New-Object byte[] $Length
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  return $bytes
}

function New-Hex([int]$Length) {
  $bytes = New-RandomBytes $Length
  return (-join ($bytes | ForEach-Object { $_.ToString("x2") }))
}

function New-Base64Url([int]$Length) {
  $value = [Convert]::ToBase64String((New-RandomBytes $Length))
  return $value.TrimEnd("=").Replace("+", "-").Replace("/", "_")
}

$values = [ordered]@{
  DEMO_BIND_ADDRESS = "127.0.0.1"
  GATEWAY_PORT = "8080"
  STOREFRONT_PORT = "3000"
  MEDUSA_PORT = "9000"
  POSTGRES_PORT = "5433"
  PUBLIC_BASE_URL = "http://localhost:8080"
  PUBLIC_STOREFRONT_URL = "http://localhost:3000"
  PUBLIC_MEDUSA_URL = "http://localhost:9000"
  JOVY_DEMO_MODE = "true"
  DEMO_DEPLOYMENT_ENV = "development"
  JOVY_ORDER_RECOVERY_PREVIEW = "false"
  JOVY_MANUAL_CHECKOUT_FOR_E2E = "true"
  POSTGRES_USER = "jovy"
  POSTGRES_PASSWORD = (New-Hex 24)
  POSTGRES_DB = "jovycandy_demo"
  JWT_SECRET = (New-Base64Url 48)
  COOKIE_SECRET = (New-Base64Url 48)
  AUTH_MFA_ENCRYPTION_KEY = (New-Hex 32)
  JOVY_COMMERCE_SECRET = (New-Base64Url 48)
  JOVY_REVALIDATION_SECRET = (New-Base64Url 48)
  DEMO_ADMIN_EMAIL = "admin@jovy.mx"
  DEMO_ADMIN_PASSWORD = (New-Base64Url 24)
}

$lines = @(
  "# Generado por scripts/demo/generate-demo-env.ps1. No versionar.",
  "# Rota todos los valores si el archivo se comparte o se filtra."
)
foreach ($entry in $values.GetEnumerator()) {
  $lines += "$($entry.Key)=$($entry.Value)"
}

[IO.File]::WriteAllLines($resolved, $lines, (New-Object Text.UTF8Encoding($false)))
Write-Output "Creado $resolved con secretos nuevos. No se imprimieron valores."
