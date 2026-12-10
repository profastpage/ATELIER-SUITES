# ═══════════════════════════════════════════════════════════
#  NUEVO CLIENTE — Duplica la plantilla de hotel boutique
#  Uso:
#    .\nuevo-cliente.ps1 -Nombre "Hotel Miramar" -Puerto 9006
# ═══════════════════════════════════════════════════════════
param(
  [Parameter(Mandatory = $true)][string]$Nombre,     # Ej. "Hotel Miramar"
  [int]$Puerto = 9006,
  [string]$RutaDestino = "",                          # Por defecto: C:\dev\CLIENTES\<Nombre>
  [string]$Oro = "#b39159",                           # Color de acento del cliente
  [string]$Fondo = "#0c0f14",                         # Color de fondo del cliente
  [string]$Whatsapp = "https://wa.me/34600000000",
  [string]$Email = ""
)

$ErrorActionPreference = "Stop"
$origen = $PSScriptRoot
if (-not $RutaDestino) { $RutaDestino = "C:\dev\CLIENTES\$Nombre" }
if (-not $Email) { $Email = "reservas@$(($Nombre -replace '[^a-zA-Z0-9]', '').ToLower()).com" }
$slug = ($Nombre -replace '[^a-zA-Z0-9]', '-').ToLower()

Write-Host ""
Write-Host "════════════════════════════════════════════" -ForegroundColor DarkYellow
Write-Host "  Nuevo cliente: $Nombre" -ForegroundColor Yellow
Write-Host "  Destino:       $RutaDestino" -ForegroundColor Yellow
Write-Host "  Puerto:        $Puerto" -ForegroundColor Yellow
Write-Host "════════════════════════════════════════════" -ForegroundColor DarkYellow
Write-Host ""

# 1 ─ Copiar plantilla (sin node_modules, .next, .git ni dev.db)
Write-Host "[1/5] Copiando plantilla..." -ForegroundColor Cyan
robocopy $origen $RutaDestino /E /XD node_modules .next .git /XF dev.db .env | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Error copiando plantilla" }

# 2 ─ brand.ts del cliente (variables + bloque literal para el template TS)
Write-Host "[2/5] Generando brand.ts..." -ForegroundColor Cyan
$brandVars = @"
/**
 * CONFIGURACIÓN DE MARCA — $Nombre
 * Editar este archivo para adaptar cualquier detalle del cliente.
 */
export const brand = {
  name: "$($Nombre.ToUpper())",
  nameShort: "$Nombre",
  overline: "Hotel · Boutique",
  heroTitleLine1: "El lujo es aquello",
  heroTitleLine2: "que no se interrumpe.",
  heroOverline: "Reserva directa · Cero comisiones",
  heroTextSuffix: "suites y villas de autor. Reserve directamente con el hotel y acceda a tarifas que ninguna plataforma intermediaria puede ofrecerle.",
  manifestoTitle: ["Menos plataformas.", "Más hospitalidad."],
  manifesto: [
    "Cada reserva que llega a través de un intermediario nos cuesta una comisión del 18%. Ese dinero no compra comodidad: compra intermediación. Aquí no la hay.",
    "Reserve en esta página y ese 18% vuelve a donde pertenece: a su suite, a su mesa, a su tarde en la piscina. Trato directo, humano y sin letra pequeña.",
  ],
  address: "Dirección del hotel",
  phone: "+34 600 000 000",
  email: "$Email",
  colors: {
    bg: "$Fondo",
    bgAlt: "#11151c",
    gold: "$Oro",
    goldBright: "#d4b478",
    bone: "#e8e3d9",
    boneDim: "#a9a39a",
    line: "#232833",
  },
  location: "$Nombre",
};
"@
$brandFn = @'

export function heroText(suiteCount: number) {
  return `${suiteCount} ${brand.heroTextSuffix}`;
}
'@
Set-Content -Path "$RutaDestino\src\config\brand.ts" -Value ($brandVars + $brandFn) -Encoding UTF8

# 3 ─ .env del cliente
Write-Host "[3/5] Generando .env..." -ForegroundColor Cyan
$envContent = @"
DATABASE_URL="file:./dev.db"
NEXT_PUBLIC_APP_URL="http://localhost:$Puerto"
ADMIN_TOKEN="$slug-admin-$(Get-Random -Maximum 9999)"
GAS_WEBAPP_URL=""
GAS_SHARED_SECRET=""
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_ACCESS_TOKEN=""
WHATSAPP_CONCIERGE_LINK="$Whatsapp"
NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
VAPID_PUBLIC_KEY=""
VAPID_PRIVATE_KEY=""
VAPID_SUBJECT="mailto:$Email"
"@
Set-Content -Path "$RutaDestino\.env" -Value $envContent -Encoding UTF8

# 4 ─ Instalar dependencias + base de datos
Write-Host "[4/5] Instalando dependencias (esto tarda unos minutos)..." -ForegroundColor Cyan
Push-Location $RutaDestino
npm install --silent
npx prisma db push
npx tsx prisma/seed.ts
Pop-Location

# 5 ─ Arrancar
Write-Host "[5/5] Arrancando servidor en puerto $Puerto..." -ForegroundColor Cyan
Write-Host ""
Write-Host "OK - $Nombre listo en http://localhost:$Puerto" -ForegroundColor Green
Write-Host "   Personaliza: $RutaDestino\src\config\brand.ts" -ForegroundColor Gray
Write-Host ""
Push-Location $RutaDestino
npx next dev -p $Puerto
