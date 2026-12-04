-- Lodges have a type. A user belongs to at most one symbolic lodge (lodge_id) and one capitular lodge
-- (capitular_lodge_id), and may administer one lodge of either type (admin_lodge_id, one admin per lodge).

CREATE TYPE "lodge_type" AS ENUM ('SYMBOLIC', 'CAPITULAR');

ALTER TABLE "lodges" ADD COLUMN "type" "lodge_type" NOT NULL DEFAULT 'SYMBOLIC';

ALTER TABLE "users" ADD COLUMN "capitular_lodge_id" UUID;
ALTER TABLE "users" ADD COLUMN "admin_lodge_id" UUID;

-- Existing lodge administrators (lodge-scoped roles with any management permission) administer their lodge.
UPDATE "users" u SET "admin_lodge_id" = u."lodge_id"
FROM "roles" r
WHERE r."id" = u."role_id" AND r."scope" = 'LODGE' AND u."lodge_id" IS NOT NULL
  AND (r."can_manage_users" OR r."can_manage_lodges" OR r."can_manage_agenda" OR r."can_manage_library" OR r."can_manage_catalogs")
  AND u."id" = (
    SELECT u2."id" FROM "users" u2 WHERE u2."lodge_id" = u."lodge_id" AND u2."role_id" = u."role_id"
    ORDER BY u2."created_at" LIMIT 1
  );

ALTER TABLE "users" ADD CONSTRAINT "users_capitular_lodge_id_fkey" FOREIGN KEY ("capitular_lodge_id") REFERENCES "lodges"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "users" ADD CONSTRAINT "users_admin_lodge_id_fkey" FOREIGN KEY ("admin_lodge_id") REFERENCES "lodges"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE UNIQUE INDEX "users_admin_lodge_id_key" ON "users"("admin_lodge_id");
CREATE INDEX "users_capitular_lodge_id_idx" ON "users"("capitular_lodge_id");

-- lodge_id must be a symbolic lodge and capitular_lodge_id a capitular one; lodge roles still need lodge_id.
CREATE OR REPLACE FUNCTION check_user_role_lodge() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE role_scope "role_scope"; found_type "lodge_type";
BEGIN
  SELECT "scope" INTO role_scope FROM "roles" WHERE "id" = NEW."role_id";
  IF role_scope = 'LODGE' AND NEW."lodge_id" IS NULL THEN
    RAISE EXCEPTION 'Lodge roles require a lodge';
  END IF;
  IF NEW."lodge_id" IS NOT NULL THEN
    SELECT "type" INTO found_type FROM "lodges" WHERE "id" = NEW."lodge_id";
    IF found_type <> 'SYMBOLIC' THEN RAISE EXCEPTION 'lodge_id must be a symbolic lodge'; END IF;
  END IF;
  IF NEW."capitular_lodge_id" IS NOT NULL THEN
    SELECT "type" INTO found_type FROM "lodges" WHERE "id" = NEW."capitular_lodge_id";
    IF found_type <> 'CAPITULAR' THEN RAISE EXCEPTION 'capitular_lodge_id must be a capitular lodge'; END IF;
  END IF;
  RETURN NEW;
END $$;
