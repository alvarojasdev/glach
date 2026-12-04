-- Current Venerable Master terms now give administrator access to their lodge. Apply it to the terms that
-- already exist: only brothers who administer nothing, and only lodges without an administrator.
WITH "candidates" AS (
  SELECT u."id" AS "user_id", o."lodge_id", uo."start_date"
  FROM "user_offices" uo
  JOIN "offices" o ON o."id" = uo."office_id"
  JOIN "users" u ON u."id" = uo."user_id"
  JOIN "roles" r ON r."id" = u."role_id"
  WHERE uo."end_date" IS NULL
    AND o."code" ~ '^(WORSHIPFUL_MASTER|VENERABLE_MAESTRO)_[0-9A-F]{8}$'
    AND r."code" = 'BROTHER'
    AND u."admin_lodge_id" IS NULL
    AND NOT EXISTS (SELECT 1 FROM "users" a WHERE a."admin_lodge_id" = o."lodge_id")
),
"one_per_lodge" AS (
  SELECT DISTINCT ON ("lodge_id") "user_id", "lodge_id", "start_date" FROM "candidates" ORDER BY "lodge_id", "start_date" DESC, "user_id"
),
"chosen" AS (
  SELECT DISTINCT ON ("user_id") "user_id", "lodge_id" FROM "one_per_lodge" ORDER BY "user_id", "start_date" DESC, "lodge_id"
)
UPDATE "users" u
SET "admin_lodge_id" = c."lodge_id",
    "role_id" = (SELECT "id" FROM "roles" WHERE "code" = 'SUPER_ADMIN_LODGE'),
    "updated_at" = now()
FROM "chosen" c
WHERE u."id" = c."user_id";
