-- A current Gran Maestro term now gives global administrator access. Apply it to the terms that already exist.
UPDATE "users" u
SET "role_id" = (SELECT "id" FROM "roles" WHERE "code" = 'SUPER_ADMIN_GRAND_OFFICER'),
    "admin_lodge_id" = NULL,
    "updated_at" = now()
FROM "roles" r
WHERE r."id" = u."role_id"
  AND r."scope" <> 'GLOBAL'
  AND EXISTS (
    SELECT 1 FROM "user_offices" uo JOIN "offices" o ON o."id" = uo."office_id"
    WHERE uo."user_id" = u."id" AND uo."end_date" IS NULL AND o."code" = 'GRAND_MASTER'
  );
