-- Each lodge (symbolic or capitular) owns its lodge-level offices and a list of informational roles.
-- Grand Lodge offices stay global (lodge_id NULL).

ALTER TABLE "offices" ADD COLUMN "lodge_id" UUID;
ALTER TABLE "offices" ADD CONSTRAINT "offices_lodge_id_fkey" FOREIGN KEY ("lodge_id") REFERENCES "lodges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "offices_lodge_id_idx" ON "offices"("lodge_id");

-- One copy of every lodge-level office per existing lodge.
CREATE TEMP TABLE "office_copy" AS
SELECT o."id" AS "old_id", l."id" AS "lodge_id", nextval(pg_get_serial_sequence('offices', 'id')) AS "new_id",
       o."code" || '_' || upper(substr(replace(l."id"::text, '-', ''), 1, 8)) AS "code"
FROM "offices" o CROSS JOIN "lodges" l
WHERE o."scope" = 'LODGE' AND o."lodge_id" IS NULL;

INSERT INTO "offices" ("id", "code", "name", "scope", "sort_order", "lodge_id")
SELECT c."new_id", c."code", o."name", 'LODGE', o."sort_order", c."lodge_id"
FROM "office_copy" c JOIN "offices" o ON o."id" = c."old_id";

-- Office history points at the copy of its own lodge.
UPDATE "user_offices" uo SET "office_id" = c."new_id"
FROM "office_copy" c
WHERE uo."office_id" = c."old_id" AND uo."lodge_id" = c."lodge_id";

-- Library files granted to a lodge-level office are granted to that office in every lodge.
INSERT INTO "library_file_offices" ("file_id", "office_id")
SELECT lfo."file_id", c."new_id" FROM "library_file_offices" lfo JOIN "office_copy" c ON c."old_id" = lfo."office_id";
DELETE FROM "library_file_offices" WHERE "office_id" IN (SELECT "old_id" FROM "office_copy");

DELETE FROM "offices" WHERE "id" IN (SELECT "old_id" FROM "office_copy");
DROP TABLE "office_copy";

ALTER TABLE "offices" ADD CONSTRAINT "offices_scope_lodge"
  CHECK (("scope" = 'GRAND' AND "lodge_id" IS NULL) OR ("scope" = 'LODGE' AND "lodge_id" IS NOT NULL));

-- A lodge office can only be held in its own lodge.
CREATE OR REPLACE FUNCTION check_user_office_scope() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE office_scope "office_scope"; office_lodge UUID;
BEGIN
  SELECT "scope", "lodge_id" INTO office_scope, office_lodge FROM "offices" WHERE "id" = NEW."office_id";
  IF office_scope = 'GRAND' AND NEW."lodge_id" IS NOT NULL THEN
    RAISE EXCEPTION 'Grand Lodge offices cannot be tied to a lodge';
  END IF;
  IF office_scope = 'LODGE' AND NEW."lodge_id" IS NULL THEN
    RAISE EXCEPTION 'Lodge offices require a lodge';
  END IF;
  IF office_scope = 'LODGE' AND office_lodge <> NEW."lodge_id" THEN
    RAISE EXCEPTION 'This office belongs to another lodge';
  END IF;
  RETURN NEW;
END $$;

-- Informational roles defined by each lodge (no permissions) and their assignment to members.
CREATE TABLE "lodge_roles" (
  "id" SERIAL PRIMARY KEY,
  "lodge_id" UUID NOT NULL REFERENCES "lodges"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL
);
CREATE UNIQUE INDEX "lodge_roles_lodge_name_key" ON "lodge_roles"("lodge_id", lower("name"));

CREATE TABLE "user_lodge_roles" (
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "lodge_role_id" INTEGER NOT NULL REFERENCES "lodge_roles"("id") ON DELETE RESTRICT,
  PRIMARY KEY ("user_id", "lodge_role_id")
);
CREATE INDEX "user_lodge_roles_role_idx" ON "user_lodge_roles"("lodge_role_id");
