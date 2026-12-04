# Menu para levantar GLACH en un computador con Windows. Todo corre dentro de Docker:
# solo hace falta Docker Desktop (y Git para bajar actualizaciones). Lo abre GLACH.bat.
$ErrorActionPreference = "Continue"
Set-Location (Join-Path $PSScriptRoot "..\..")

function Titulo($texto) { Write-Host ""; Write-Host "== $texto" -ForegroundColor Cyan }
function Fallar($texto) { Write-Host ""; Write-Host "ERROR: $texto" -ForegroundColor Red; throw "detenido" }
function Comprobar($texto) { if ($LASTEXITCODE -ne 0) { Fallar $texto } }

function Leer-Env($nombre, $porDefecto) {
    $linea = Get-Content .env | Where-Object { $_ -match "^$nombre=" } | Select-Object -First 1
    if ($linea) { return $linea.Substring($nombre.Length + 1).Trim() }
    return $porDefecto
}

function Revisar-Docker {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Fallar "Docker Desktop no esta instalado. Instalalo desde https://www.docker.com/products/docker-desktop/ y vuelve a intentar."
    }
    docker info *> $null
    Comprobar "Docker Desktop no esta abierto. Abrelo, espera a que diga 'Engine running' y vuelve a intentar."
}

# Crea el archivo de configuracion la primera vez, con una clave al azar para la base de datos.
function Preparar-Env {
    if (Test-Path .env) { return }
    $letras = [char[]]"abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    $bytes = New-Object byte[] 24
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $clave = -join ($bytes | ForEach-Object { $letras[$_ % $letras.Length] })
    $lineas = @(
        "POSTGRES_USER=glach",
        "POSTGRES_PASSWORD=$clave",
        "POSTGRES_DB=glach",
        "DATABASE_URL=postgresql://glach:$clave@localhost:5432/glach?schema=public",
        "DB_PORT=5432",
        "APP_PORT=3000",
        "APP_TIMEZONE=America/Santiago"
    )
    [System.IO.File]::WriteAllLines((Join-Path (Get-Location) ".env"), $lineas)
    Write-Host "Se creo el archivo de configuracion .env"
}

function Consultar($sql) {
    $salida = $sql | docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -tA -U $POSTGRES_USER -d $POSTGRES_DB'
    Comprobar "No se pudo consultar la base de datos. Si cambiaste el archivo .env, usa la opcion 4."
    return "$salida".Trim()
}

function Iniciar {
    Revisar-Docker
    Preparar-Env

    Titulo "1/5  Preparando la aplicacion (la primera vez tarda varios minutos)"
    docker compose build
    Comprobar "No se pudo construir la aplicacion. Revisa que haya conexion a internet."

    Titulo "2/5  Levantando la base de datos"
    docker compose up -d --wait db
    Comprobar "No se pudo levantar la base de datos. Puede que el puerto 5432 este ocupado: cambia DB_PORT en .env."

    # Con la base vacia, si hay un respaldo en la carpeta 'respaldo', se carga ese.
    $vacia = (Consultar "select to_regclass('public.users') is null;") -eq "t"
    $restaurado = $false
    if ($vacia -and (Test-Path "respaldo\base.sql")) {
        Titulo "     Cargando el respaldo de datos (respaldo\base.sql)"
        docker compose cp "respaldo\base.sql" db:/tmp/base.sql
        Comprobar "No se pudo copiar el respaldo."
        docker compose exec -T db sh -c 'psql -q -v ON_ERROR_STOP=1 -U $POSTGRES_USER -d $POSTGRES_DB -f /tmp/base.sql > /dev/null'
        Comprobar "El respaldo no se pudo cargar completo. Usa la opcion 4 para empezar de nuevo."
        $restaurado = $true
    }

    Titulo "3/5  Aplicando las migraciones"
    docker compose run --rm migrate
    Comprobar "Fallaron las migraciones."

    Titulo "4/5  Datos iniciales"
    if ((Consultar "select count(*) from users;") -eq "0") {
        docker compose run --rm migrate npx prisma db seed
        Comprobar "No se pudieron cargar los datos iniciales."
    } else {
        Write-Host "La base ya tiene datos; no se cargan de nuevo."
    }

    Titulo "5/5  Iniciando la aplicacion"
    docker compose up -d app
    Comprobar "No se pudo iniciar la aplicacion. Puede que el puerto 3000 este ocupado: cambia APP_PORT en .env."

    if ($restaurado -and (Test-Path "respaldo\storage")) {
        docker compose cp "respaldo/storage/." app:/data/uploads
        Comprobar "No se pudieron copiar los archivos subidos (respaldo\storage)."
        # La aplicacion debe seguir siendo la duena de la carpeta para poder subir archivos nuevos.
        docker compose exec -T -u root app chown -R nextjs:nodejs /data/uploads
        Comprobar "No se pudieron ajustar los permisos de los archivos."
        Write-Host "Archivos subidos copiados."
    }

    $url = "http://localhost:$(Leer-Env 'APP_PORT' '3000')"
    foreach ($intento in 1..60) {
        try {
            if ((Invoke-WebRequest "$url/api/health" -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200) {
                Write-Host ""
                Write-Host "LISTO. GLACH esta funcionando en $url/login/management" -ForegroundColor Green
                Start-Process "$url/login/management"
                return
            }
        } catch { Start-Sleep -Seconds 2 }
    }
    Fallar "La aplicacion no respondio. Usa la opcion 5 para ver el detalle."
}

function Actualizar {
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Fallar "Git no esta instalado: https://git-scm.com/download/win" }
    Titulo "Bajando los ultimos cambios"
    git pull --ff-only
    Comprobar "No se pudieron bajar los cambios. Puede que se hayan modificado archivos en este computador."
    # Se vuelve a abrir el script para usar su version recien bajada.
    powershell -NoProfile -ExecutionPolicy Bypass -File $PSCommandPath iniciar
}

function Detener {
    Revisar-Docker
    docker compose stop
    Comprobar "No se pudo detener."
    Write-Host "GLACH detenido. Los datos se conservan." -ForegroundColor Green
}

function Empezar-De-Nuevo {
    Revisar-Docker
    Preparar-Env
    Write-Host ""
    Write-Host "Esto BORRA la base de datos y los archivos subidos en este computador." -ForegroundColor Yellow
    if ((Read-Host "Para continuar escribe BORRAR") -cne "BORRAR") { Write-Host "No se borro nada."; return }
    docker compose down --volumes
    Comprobar "No se pudo borrar."
    Iniciar
}

function Ver-Errores {
    Revisar-Docker
    docker compose ps -a
    docker compose logs --tail 60 app migrate db
}

$opcion = $args[0]
if (-not $opcion) {
    Write-Host ""
    Write-Host "  GLACH - menu"
    Write-Host "  1. Iniciar"
    Write-Host "  2. Bajar cambios e iniciar"
    Write-Host "  3. Detener"
    Write-Host "  4. Borrar todo y empezar de nuevo"
    Write-Host "  5. Ver errores"
    $opcion = Read-Host "Elige un numero y presiona Enter"
}

try {
    switch ($opcion) {
        { $_ -in "1", "iniciar" } { Iniciar }
        "2" { Actualizar }
        "3" { Detener }
        "4" { Empezar-De-Nuevo }
        "5" { Ver-Errores }
        default { Write-Host "Opcion no valida." }
    }
} catch {
    if ("$_" -ne "detenido") { Write-Host $_ -ForegroundColor Red }
    exit 1
}
