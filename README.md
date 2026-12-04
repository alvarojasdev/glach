# GLACH Lodge Management (base project)

Modular, multi-lodge web application. Stack: Next.js 15 (App Router, TypeScript, Tailwind), PostgreSQL 16, Prisma, Docker. Target: AWS.

## Run

```bash
cp .env.example .env        # set a real POSTGRES_PASSWORD and matching DATABASE_URL
docker compose up --build
```

- App: http://localhost:3000
- Health: http://localhost:3000/api/health (checks the database)

`docker compose` starts `db`, applies Prisma migrations through the one-shot `migrate` service, then starts `app`.

## Windows (one file)

Double-click `GLACH.bat`: a menu starts, updates, stops or resets the app, running everything in Docker (build, migrations, and the seed or the `respaldo/` backup when the database is empty). Steps for non-technical users: [LEEME-WINDOWS.md](LEEME-WINDOWS.md).

## Local development (fast)

Needs Node 22 (`nvm use`) and Docker running. One command starts everything:

```bash
npm install     # first time only
npm run dev
```

`npm run dev` first starts the PostgreSQL container and applies pending migrations (the `predev` script), then starts Next.js with hot reload at http://localhost:3000. If the `app` container from `docker compose up` is running, stop it first (`docker compose stop app`) so port 3000 is free.

## Credenciales de desarrollo

Usuarios creados por el seeder (solo fuera de producción). Hay tres pantallas de login con el mismo aspecto (sin pistas del acceso que da cada una) y cada cuenta solo puede entrar por la que corresponde a su rol; usar otra falla con "Correo o contraseña incorrectos".

| Pantalla | Quién entra |
|---|---|
| http://localhost:3000/login/management | `SUPER_ADMIN` y `SUPER_ADMIN_GRAND_OFFICER` |
| http://localhost:3000/login/lodges | `SUPER_ADMIN_LODGE` (administradores de logias simbólicas y capitulares) |
| http://localhost:3000/login | Todos los demás (oficiales, hermanos y roles creados desde el mantenedor) |

| Email | Contraseña | Pantalla | Rol | Alcance |
|---|---|---|---|---|
| `superadmin@glach.local` | `SuperAdmin#2026` | `/login/management` | `SUPER_ADMIN` | Todo, en todas las logias, incluidos los mantenedores de cargos y roles |
| `grandofficer@glach.local` | `Admin#2026` | `/login/management` | `SUPER_ADMIN_GRAND_OFFICER` | Todo, en todas las logias (biblioteca incluida) |
| `lodgeadmin@glach.local` | `Admin#2026` | `/login/lodges` | `SUPER_ADMIN_LODGE` | Solo su logia (Unión Fraternal No. 1): perfil, usuarios y calendario |
| `capitularadmin@glach.local` | `Admin#2026` | `/login/lodges` | `SUPER_ADMIN_LODGE` | Pertenece a la simbólica Unión Fraternal No. 1 y administra la capitular Logia Hiram N°1 (solo ve esa logia; su menú muestra la Gran Logia de Marca) |
| `miembro@glach.local` | `Admin#2026` | `/login` | `BROTHER` | Miembro de Unión Fraternal No. 1, sin permisos de administración |

## Development super admin (seeder)

`npm run dev` runs the seeder automatically (also available as `npm run db:seed`). It is idempotent and never overwrites an existing password.

| Field | Value |
|---|---|
| Email | `superadmin@glach.local` |
| Password | `SuperAdmin#2026` |
| Role | `SUPER_ADMIN` |

Sign in at http://localhost:3000/login. After login you land on `/dashboard` (blank for now) with a **Log out** button that returns to `/login`.

### Other development administrators

The seeder also creates, outside production:

| Email | Password | Role | Sees |
|---|---|---|---|
| `grandofficer@glach.local` | `Admin#2026` | `SUPER_ADMIN_GRAND_OFFICER` | Everything, in every lodge (library included) |
| `lodgeadmin@glach.local` | `Admin#2026` | `SUPER_ADMIN_LODGE` (Unión Fraternal No. 1) | Everything of their own lodge only: lodge profile, its users and calendar. Reads the library but cannot manage it, no creating lodges; can create only officers and brothers of their lodge |

`SUPER_ADMIN` is permanent. The other two administrators are replaced after each election: the screens only hand out the brother role for now (`NEW_MEMBER_ROLE_CODE`), so a new administrator cannot be appointed from them until that restriction is lifted; the rules do not change.

**Development only.** Override with `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD`. In production the seeder refuses to run without `SEED_SUPER_ADMIN_PASSWORD`, and the default password must never be used there. Against the Docker stack: `docker compose run --rm migrate npx prisma db seed`.

## Almacenamiento de archivos (imágenes y biblioteca)

Las imágenes de logias y los documentos de la biblioteca se guardan detrás de una interfaz (`src/shared/storage/file-storage.ts`) con dos drivers, elegidos con `STORAGE_DRIVER`:

| Driver | Dónde guarda | Cuándo usarlo |
|---|---|---|
| `local` (por defecto) | Carpeta del servidor (`STORAGE_DIR`; en Docker, el volumen `uploads`) | Desarrollo, o un servidor con disco persistente y respaldos |
| `s3` | Un bucket compatible con S3: AWS S3, Cloudflare R2, DigitalOcean Spaces, MinIO | Producción (recomendado) |

Para usar un bucket, define en `.env` (ver `.env.example`): `STORAGE_DRIVER=s3`, `S3_BUCKET`, `S3_REGION` y, solo si no es AWS, `S3_ENDPOINT`. Las credenciales van en `S3_ACCESS_KEY_ID` y `S3_SECRET_ACCESS_KEY`; en AWS se pueden omitir si el servidor tiene un rol IAM con acceso al bucket. `S3_PREFIX` es opcional y sirve para usar una carpeta dentro del bucket.

- El bucket debe ser **privado** (sin acceso público): los archivos solo se entregan a través de la app, que valida la sesión y los permisos.
- Permisos mínimos para la app: `s3:PutObject`, `s3:GetObject` y `s3:DeleteObject` sobre el bucket.
- Cambiar de driver no migra los archivos ya subidos: si ya hay archivos en `storage/`, cópialos al bucket con el mismo nombre antes de cambiar.

## Grandes logias

Cada logia pertenece a una gran logia: las simbólicas a **GLACH** y las capitulares a la **Gran Logia de Marca** (tabla `grand_bodies`; se asigna sola según el tipo de logia). El menú lateral muestra el nombre y el emblema de la gran logia de cada usuario: la de la logia que administra, si no la de su logia simbólica, si no la de una capitular. Un administrador de una logia capitular ve entonces la Gran Logia de Marca en vez de GLACH. Los superadmins globales crean y editan grandes logias (nombre, nombre corto y emblema subido) en `/dashboard/grand-bodies`: primero se listan las grandes logias y, al elegir una, se listan en otra vista las logias que le pertenecen, desde donde se crean nuevas logias. Mientras una gran logia no tenga emblema, el menú muestra un monograma. Los administradores de una sola logia no ven este listado: van directo a su logia.

## Cargos y roles por logia

- **Cargos de logia:** todas las logias tienen los mismos (Venerable Maestro, vigilantes, etc.), estén cubiertos o no. Se crean, renombran y eliminan en `/dashboard/offices` y cada cambio se aplica en todas; las logias nuevas parten con esa misma lista. En `/dashboard/lodges/<id>/catalog` (botón "Cargos" del perfil) solo se consultan. Los cargos de la Gran Logia se administran en la misma pantalla.
- **Roles de logia:** etiquetas informativas que se asignaban a los miembros; la sección está retirada de la pantalla por ahora. No otorgan permisos.
- En la biblioteca, para compartir un archivo con cargos de logia se eligen primero las logias (una, varias o todas) y luego los cargos, en todas las elegidas a la vez o logia por logia. "Todas" incluye las que existen en ese momento: una logia nueva se agrega editando los permisos.

## Sample lodges (seeder)

In development the seeder also creates 12 example lodges: 3 symbolic ones under GLACH (Unión Fraternal No. 1 Santiago, Estrella del Sur No. 2 Valparaíso, Luz del Norte No. 3 Antofagasta), 5 capitular ones under the Gran Logia de Marca (Hiram, Inaco, Canteros, Kebroath and Panul, Nos. 1 to 5) and 4 fuertes under the Priorato (Panul, Huelén, Quintil and Ainilebu, Nos. 1 to 4) so `/dashboard/grand-bodies` has data. It skips lodges that already exist and does nothing in production.

## Library (file storage)

Super admins upload files to the library with who may see each one: a set of roles and a set of offices (a user sees a file if their role or one of their current offices is selected; selecting `BROTHER` shares it with every member, whatever their role; super admins always do; nothing selected = super admins only). Every member has the Biblioteca section, where they list and download what is shared with them; only library managers upload, see who each file is shared with and change it afterwards ("Editar permisos"). Files are stored behind `src/shared/storage/file-storage.ts` (local disk now, S3 later), in `STORAGE_DIR` (`./storage` by default, a Docker volume in compose), and are only served through `/api/library/files/<id>` after the visibility check. Allowed types: PDF, Office documents, TXT, PNG, JPG; up to 20 MB.

## Architecture rules

1. **Modular, built one at a time.** Order: `users` → `members` → `accounting` → `member-accounts` → `agenda` → `communications` → `library` → `reports`. A module is finished (schema, service, UI, permissions, tests) before the next starts. See [src/modules/README.md](src/modules/README.md).
2. **Multi-lodge from day one.** Every lodge-owned table has a `lodgeId`. Access is scoped to a lodge unless the user has global scope.
3. **API-ready layers.** Pages and server actions are thin adapters over module **services**, which hold all business rules and know nothing about Next.js (enforced by ESLint). A mobile app or external client can later be served by adding `/api/v1/...` routes that call the same services. See [src/modules/README.md](src/modules/README.md).
4. **Everything in English**: folders, tables, columns, enums, code and UI keys.
5. **Scalable**: stateless app container (horizontal scaling), all state in PostgreSQL, configuration through environment variables.

## Access model (`users` module)

System roles, highest first:

| Rank | Role | Scope | Description |
|---|---|---|---|
| 1 | `SUPER_ADMIN` | Global | Sees and does everything |
| 2 | `SUPER_ADMIN_GRAND_OFFICER` | Global | Super admin of the Grand Officers level |
| 4 | `SUPER_ADMIN_LODGE` | One lodge | Super admin of their lodge |
| 6 | `BROTHER` | One lodge | Regular member |

Degrees (separate from roles; library content is filtered by degree): `APPRENTICE`, `FELLOW_CRAFT`, `MASTER_MASON`.

Offices (catalog table `offices`, history in `user_offices` with start and end dates):

- Grand Lodge: `GRAND_MASTER`, `GRAND_FIRST_WARDEN`, `GRAND_SECOND_WARDEN`, `GRAND_SECRETARY`, `GRAND_TREASURER`, `GRAND_CHAPLAIN`, `GRAND_HOSPITALLER`, `GRAND_INSPECTOR`.
- Lodge: `WORSHIPFUL_MASTER`, `SENIOR_WARDEN`, `JUNIOR_WARDEN`, `SECRETARY`, `TREASURER`, `MASTER_OF_CEREMONIES`, `SENIOR_DEACON`, `JUNIOR_DEACON`, `INNER_GUARD`, `TYLER`.

Rules enforced by the database: lodge-scoped roles must have a lodge; Grand offices cannot be tied to a lodge and lodge offices must; emails are unique ignoring case; the audit log is append-only.

The role decides the scope (global or one lodge). The role screens edit only the name, scope and order: permissions are not shown there, so a new role has none and an existing one keeps its own. `SUPER_ADMIN_GRAND_OFFICER` is shown as "Muy Respetable Gran Maestro (MRGM)" and `SUPER_ADMIN_LODGE` as "Venerable Maestro (VM)".

**Editing a lodge.** The lodge profile has an "Editar logia" button. A lodge administrator changes the name, valley, founding date and image of their own lodge; global administrators also change the number, grand body and status of any lodge. The type is fixed at creation.

**Access that comes with an office.** A current term of a lodge's Venerable Maestro office makes the member that lodge's administrator (`SUPER_ADMIN_LODGE`, sign-in at `/login/lodges`). A current term of the Gran Maestro office makes them a global administrator (`SUPER_ADMIN_GRAND_OFFICER`, sign-in at `/login/management`); they keep their lodge membership. Ending the term returns them to `BROTHER` (or to lodge administrator if they still hold a Venerable Maestro term). Only global administrators can start or end these terms, a lodge has a single administrator, past terms (with an end date) grant nothing, and global administrators keep their own role. Offices are recognised by their code, so renaming them keeps the rule.

## Data model (`users` module)

![Data model](docs/data-model.png)

Source: [docs/data-model.mmd](docs/data-model.mmd) (Mermaid). Vector version: [docs/data-model.svg](docs/data-model.svg). To regenerate after schema changes:

```bash
npx @mermaid-js/mermaid-cli -i docs/data-model.mmd -o docs/data-model.png -s 2 -b white
```

## Deployment on AWS (suggested)

- Image build → **Amazon ECR**.
- App container → **ECS Fargate** behind an **Application Load Balancer** (health check path `/api/health`).
- Database → **Amazon RDS for PostgreSQL** (Multi-AZ, automated backups).
- Secrets (`DATABASE_URL`) → **AWS Secrets Manager**.
- Migrations → run the `migrator` image target as a one-off ECS task before each deploy.
- Static/user files later → **S3**; logs → **CloudWatch**.

## Layout

```
prisma/              database schema and migrations
src/app/             routes and pages (thin)
src/modules/         business modules (one folder each)
src/shared/          cross-cutting code (db client, auth helpers, config)
Dockerfile           multi-stage: deps → builder → migrator / runner
docker-compose.yml   db + migrate + app
```
