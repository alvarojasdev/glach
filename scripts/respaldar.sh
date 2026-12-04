#!/bin/sh
# Crea la carpeta "respaldo" (base de datos y archivos subidos) para llevar los datos a otro computador.
# Contiene datos personales: no se sube a Git; copiala por un medio privado.
set -e
cd "$(dirname "$0")/.."
mkdir -p respaldo
docker compose up -d --wait db
docker compose exec -T db sh -c 'pg_dump -U $POSTGRES_USER -d $POSTGRES_DB' > respaldo/base.sql
rm -rf respaldo/storage
if [ -d storage ]; then cp -R storage respaldo/storage; fi
echo "Listo: copia la carpeta 'respaldo' junto a GLACH.bat en el otro computador."
