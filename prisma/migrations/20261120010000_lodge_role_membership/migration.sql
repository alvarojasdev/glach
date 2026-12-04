-- A lodge role needs at least one membership (symbolic or capitular).
CREATE OR REPLACE FUNCTION check_user_role_lodge() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE role_scope "role_scope"; found_type "lodge_type";
BEGIN
  SELECT "scope" INTO role_scope FROM "roles" WHERE "id" = NEW."role_id";
  IF role_scope = 'LODGE' AND NEW."lodge_id" IS NULL AND NEW."capitular_lodge_id" IS NULL THEN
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
