-- Runs just before 20261123000000_lodge_catalogs, which copies the generic lodge offices into every lodge and
-- fails on a new database: with no lodges there is nothing to copy them into and the originals stay behind.
-- Databases that already have lodges are not touched.
DELETE FROM "offices" WHERE "scope" = 'LODGE' AND NOT EXISTS (SELECT 1 FROM "lodges");
