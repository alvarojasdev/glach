-- Remove the officer roles and rename the two administrator roles. Codes stay the same.
-- Deleting fails (and nothing changes) if any user still has one of the removed roles.
DELETE FROM "library_file_roles"
 WHERE "role_id" IN (SELECT "id" FROM "roles" WHERE "code" IN ('GRAND_OFFICER', 'LODGE_OFFICER'));

DELETE FROM "roles" WHERE "code" IN ('GRAND_OFFICER', 'LODGE_OFFICER');

UPDATE "roles" SET "name" = 'Muy Respetable Gran Maestro (MRGM)' WHERE "code" = 'SUPER_ADMIN_GRAND_OFFICER';
UPDATE "roles" SET "name" = 'Venerable Maestro (VM)' WHERE "code" = 'SUPER_ADMIN_LODGE';
