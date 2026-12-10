#requires -Version 5.1
<#
.SYNOPSIS
  Comparte la demo de JovyCandy por una URL única en la red local.

.DESCRIPTION
  Levanta PostgreSQL, Medusa, storefront y un gateway Caddy con
  `compose.yaml + compose.share.yaml`. Solo publica el puerto del gateway.

  La URL resultante es:
    http://<IP-LAN>:<puerto>        storefront
    http://<IP-LAN>:<puerto>/app    Admin de Medusa

  El Admin usa sesión HTTP (sin Secure) porque la demo se sirve sin TLS. No
  exponer este stack a Internet.

  Uso:
    powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1
    powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1 -NoBuild
    powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1 -ConfigureLan
    powershell -ExecutionPolicy Bypass -File scripts/share-demo.ps1 -Down
#>
param(
  [int]$Port = 8080,
  [switch]$NoBuild,
  [switch]$ConfigureLan,
  [switch]$Down
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$wslDistro = "Debian"
$project = "jovycandy-share"

function Get-LanIp {
  $route = Get-NetRoute -DestinationPrefix "0.0.0.0/0" -ErrorAction SilentlyContinue |
    Sort-Object RouteMetric |
    Select-Object -First 1
  if (-not $route) { return $null }
  return (Get-NetIPAddress -InterfaceIndex $route.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike "169.254*" -and $_.IPAddress -ne "127.0.0.1" } |
    Select-Object -First 1).IPAddress
}

$lanIp = Get-LanIp
if (-not $lanIp) { throw "No se encontró una IP LAN válida." }
$baseUrl = "http://${lanIp}:${Port}"

$wslRoot = "/mnt/" + $root.Substring(0, 1).ToLowerInvariant() + ($root.Substring(2) -replace '\\', '/')

function Invoke-Compose {
  param([string]$Arguments)
  $envParts = @(
    "DEMO_BIND_ADDRESS=0.0.0.0",
    "GATEWAY_PORT=$Port",
    "PUBLIC_BASE_URL=$baseUrl",
    "PUBLIC_STOREFRONT_URL=$baseUrl",
    "PUBLIC_MEDUSA_URL=$baseUrl",
    "DEMO_DEPLOYMENT_ENV=development",
    "DOCKER_HOST=unix:///var/run/docker.sock"
  ) -join " "
  $command = "cd '$wslRoot' && $envParts /usr/bin/docker compose -p $project -f compose.yaml -f compose.share.yaml $Arguments"
  & wsl -d $wslDistro -- bash -lc $command
  return $LASTEXITCODE
}

if ($Down) {
  $code = Invoke-Compose "down"
  if ($code -ne 0) { throw "No se pudo detener la demo." }
  Write-Host "[share-demo] detenido"
  exit 0
}

Write-Host "[share-demo] IP LAN: $lanIp"
Write-Host "[share-demo] URL:    $baseUrl"

# Mantiene viva la distro para que Docker no se apague entre peticiones.
$keepalive = & wsl -d $wslDistro -- pgrep -f "sleep infinity" 2>$null
if (-not $keepalive) {
  Start-Process -FilePath "wsl.exe" -ArgumentList "-d", $wslDistro, "--", "sleep", "infinity" -WindowStyle Hidden
}

$up = if ($NoBuild) { "up -d --wait" } else { "up -d --build --wait" }
$code = Invoke-Compose $up
if ($code -ne 0) { throw "Docker Compose falló. Revisa 'docker compose -p $project logs'." }

$ready = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    if ((Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/health" -TimeoutSec 3).StatusCode -eq 200) {
      $ready = $true
      break
    }
  } catch {}
  Start-Sleep -Seconds 2
}
if (-not $ready) { throw "El gateway no respondió en http://localhost:$Port/health" }

Write-Host ""
Write-Host "[share-demo] listo"
Write-Host "  Storefront: $baseUrl"
Write-Host "  Admin:      $baseUrl/app"
Write-Host "  Admin demo: admin@jovy.mx / jovy-demo-admin-2026"
Write-Host ""

if ($ConfigureLan) {
  $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltInRole]::Administrator
  )
  if (-not $isAdmin) {
    Write-Warning "Para publicar en LAN ejecuta este script en una consola elevada o aplica el portproxy manualmente."
    exit 0
  }

  $wslIp = (& wsl -d $wslDistro -- hostname -I).Trim().Split(" ")[0]
  if (-not $wslIp) { throw "No se pudo obtener la IP de WSL." }

  & netsh interface portproxy delete v4tov4 listenaddress=$lanIp listenport=$Port 2>$null | Out-Null
  & netsh interface portproxy add v4tov4 listenaddress=$lanIp listenport=$Port connectaddress=$wslIp connectport=$Port | Out-Null
  if (-not (Get-NetFirewallRule -DisplayName "JovyCandy Demo $Port" -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName "JovyCandy Demo $Port" -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -Profile Private,Domain | Out-Null
  }
  Write-Host "[share-demo] LAN habilitada: $baseUrl (WSL $wslIp)" 
} else {
  Write-Host "[share-demo] Si tus compañeros no alcanzan la URL, ejecuta con -ConfigureLan en consola elevada."
}
