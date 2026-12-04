# GLACH en Windows, paso a paso

## Solo la primera vez

1. Instala **Docker Desktop**: https://www.docker.com/products/docker-desktop/ (acepta usar WSL 2 y reinicia si lo pide).
2. Instala **Git**: https://git-scm.com/download/win (deja las opciones que vienen marcadas).
3. Baja el proyecto: abre la carpeta donde lo quieres, clic derecho, **Open Git Bash here**, escribe esto y presiona Enter:

   ```
   git clone https://github.com/alvarojasdev/glach.git
   ```

## Para usar GLACH

1. Abre **Docker Desktop** y espera a que esté listo.
2. Entra a la carpeta `glach` y haz **doble clic en `GLACH.bat`**.
3. Escribe el número de lo que quieres hacer y presiona Enter:

| Número | Qué hace |
|---|---|
| 1 | Inicia GLACH (la primera vez tarda varios minutos y necesita internet) |
| 2 | Baja los últimos cambios e inicia |
| 3 | Detiene GLACH (los datos se conservan) |
| 4 | **Borra todos los datos** y empieza de nuevo (pide escribir `BORRAR`) |
| 5 | Muestra los errores, para enviárselos a quien te ayude |

Cuando termina, el navegador se abre en http://localhost:3000/login/management. Las cuentas de prueba están en `README.md`.

El archivo `GLACH.bat` hace solo todo lo demás: configuración, base de datos, migraciones y datos iniciales (estos solo cuando la base está vacía).

## Llevar los datos de otro computador (opcional)

Sin esto, GLACH parte con datos de ejemplo.

1. En el Mac, dentro del proyecto, ejecuta `./scripts/respaldar.sh`. Crea la carpeta `respaldo`.
2. Copia la carpeta `respaldo` dentro de la carpeta `glach` en Windows (junto a `GLACH.bat`).
3. Usa la opción **1** si es la primera vez, o la **4** si ya habías iniciado GLACH.

La carpeta `respaldo` contiene datos personales: cópiala por un medio privado. Git la ignora.

## Si algo falla

| Mensaje | Qué hacer |
|---|---|
| Docker Desktop no está abierto | Ábrelo, espera un minuto y repite |
| Puerto 5432 o 3000 ocupado | Abre el archivo `.env` con el Bloc de notas, cambia `DB_PORT` a `5433` o `APP_PORT` a `3001`, y repite |
| No se pudo consultar la base de datos | Usa la opción **4** |
| Otro | Usa la opción **5** y envía una foto de la pantalla |

> Esta forma de levantar GLACH es para probarlo en un computador. No es una instalación de producción.
