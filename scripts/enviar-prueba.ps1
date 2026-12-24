# Manda 5 consultas de ejemplo al webhook.
# Uso:  .\scripts\enviar-prueba.ps1
#       .\scripts\enviar-prueba.ps1 -Url http://localhost:5678/webhook-test/consulta
param(
    [string]$Url = "http://localhost:5678/webhook/consulta",
    [string]$Secreto = $env:WEBHOOK_SECRET,
    [int]$PausaSegundos = 3
)

$ErrorActionPreference = "Stop"

if (-not $Secreto) {
    $archivo = Join-Path $PSScriptRoot "..\.env"
    if (Test-Path $archivo) {
        $linea = Get-Content $archivo | Where-Object { $_ -match '^\s*WEBHOOK_SECRET\s*=' } | Select-Object -First 1
        if ($linea) { $Secreto = ($linea -split '=', 2)[1].Trim().Trim('"') }
    }
}
if (-not $Secreto) { throw "Falta el secreto: completá WEBHOOK_SECRET en .env o usá -Secreto." }

$consultas = @(
    @{ nombre = "Marta Gómez";    contacto = "marta@example.com";  mensaje = "Hola, quiero encargar dos docenas de medialunas para el sábado." },
    @{ nombre = "Julián Pérez";   contacto = "julian@example.com"; mensaje = "¿Hasta qué hora abren los domingos?" },
    @{ nombre = "Carla Ruiz";     contacto = "carla@example.com";  mensaje = "El pedido de ayer llegó frío y faltaban facturas. Quiero hacer un reclamo." },
    @{ nombre = "Diego Sosa";     contacto = "diego@example.com";  mensaje = "Necesito reservar una torta de ricota para el viernes." },
    @{ nombre = "Lucía Fernández"; contacto = "lucia@example.com"; mensaje = "¿Tienen pan sin TACC? ¿Cuánto sale?" }
)

$fallos = 0
foreach ($c in $consultas) {
    # Se mandan bytes UTF-8 para que Windows PowerShell no rompa las tildes.
    $cuerpo = [System.Text.Encoding]::UTF8.GetBytes(($c | ConvertTo-Json -Compress))
    try {
        $r = Invoke-RestMethod -Uri $Url -Method Post -Headers @{ "X-Webhook-Secret" = $Secreto } `
            -ContentType "application/json; charset=utf-8" -Body $cuerpo
        Write-Host ("OK    {0,-18} -> {1}" -f $c.nombre, $r.tipo) -ForegroundColor Green
    }
    catch {
        $fallos++
        Write-Host ("ERROR {0,-18} -> {1}" -f $c.nombre, $_.Exception.Message) -ForegroundColor Red
    }
    Start-Sleep -Seconds $PausaSegundos
}
if ($fallos) { exit 1 }
