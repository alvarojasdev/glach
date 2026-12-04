-- Roles become an editable catalog (table) with permission flags, replacing the fixed system_role enum.

CREATE TYPE "role_scope" AS ENUM ('GLOBAL', 'LODGE');

CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scope" "role_scope" NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "can_manage_users" BOOLEAN NOT NULL DEFAULT false,
    "can_manage_lodges" BOOLEAN NOT NULL DEFAULT false,
    "can_manage_agenda" BOOLEAN NOT NULL DEFAULT false,
    "can_manage_library" BOOLEAN NOT NULL DEFAULT false,
    "can_manage_catalogs" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

INSERT INTO "roles" ("code", "name", "scope", "sort_order", "is_system",
  "can_manage_users", "can_manage_lodges", "can_manage_agenda", "can_manage_library", "can_manage_catalogs") VALUES
  ('SUPER_ADMIN',               'Superadministrador',                     'GLOBAL', 1, true,  true,  true,  true,  true,  true),
  ('SUPER_ADMIN_GRAND_OFFICER', 'Superadministrador (Grandes Oficiales)', 'GLOBAL', 2, true,  true,  true,  true,  true,  true),
  ('GRAND_OFFICER',             'Gran Oficial',                           'GLOBAL', 3, true,  false, false, false, false, false),
  ('SUPER_ADMIN_LODGE',         'Superadministrador de logia',            'LODGE',  4, true,  true,  true,  true,  false, false),
  ('LODGE_OFFICER',             'Oficial de logia',                       'LODGE',  5, true,  false, false, false, false, false),
  ('BROTHER',                   'Hermano',                                'LODGE',  6, true,  false, false, false, false, false);

-- users.role -> users.role_id
ALTER TABLE "users" DROP CONSTRAINT "users_lodge_required_for_lodge_roles";
ALTER TABLE "users" ADD COLUMN "role_id" INTEGER;
UPDATE "users" u SET "role_id" = r."id" FROM "roles" r WHERE r."code" = u."role"::text;
ALTER TABLE "users" ALTER COLUMN "role_id" SET NOT NULL;
ALTER TABLE "users" DROP COLUMN "role";
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "users_role_id_idx" ON "users"("role_id");

-- Lodge-scoped roles must belong to a lodge (was a CHECK on the enum).
CREATE FUNCTION check_user_role_lodge() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE role_scope "role_scope";
BEGIN
  SELECT "scope" INTO role_scope FROM "roles" WHERE "id" = NEW."role_id";
  IF role_scope = 'LODGE' AND NEW."lodge_id" IS NULL THEN
    RAISE EXCEPTION 'Lodge roles require a lodge';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER users_role_lodge
  BEFORE INSERT OR UPDATE ON "users"
  FOR EACH ROW EXECUTE FUNCTION check_user_role_lodge();

-- library_file_roles.role -> role_id
ALTER TABLE "library_file_roles" DROP CONSTRAINT "library_file_roles_pkey";
ALTER TABLE "library_file_roles" ADD COLUMN "role_id" INTEGER;
UPDATE "library_file_roles" l SET "role_id" = r."id" FROM "roles" r WHERE r."code" = l."role"::text;
ALTER TABLE "library_file_roles" ALTER COLUMN "role_id" SET NOT NULL;
ALTER TABLE "library_file_roles" DROP COLUMN "role";
ALTER TABLE "library_file_roles" ADD CONSTRAINT "library_file_roles_pkey" PRIMARY KEY ("file_id", "role_id");
ALTER TABLE "library_file_roles" ADD CONSTRAINT "library_file_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

DROP TYPE "system_role";
