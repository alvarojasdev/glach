-- A user may belong to one symbolic lodge (users.lodge_id) and to 0..N capitular lodges.
CREATE TABLE "user_capitular_lodges" (
    "user_id" UUID NOT NULL,
    "lodge_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_capitular_lodges_pkey" PRIMARY KEY ("user_id", "lodge_id")
);
CREATE INDEX "user_capitular_lodges_lodge_id_idx" ON "user_capitular_lodges"("lodge_id");
ALTER TABLE "user_capitular_lodges" ADD CONSTRAINT "user_capitular_lodges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_capitular_lodges" ADD CONSTRAINT "user_capitular_lodges_lodge_id_fkey" FOREIGN KEY ("lodge_id") REFERENCES "lodges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "user_capitular_lodges" ("user_id", "lodge_id")
SELECT "id", "capitular_lodge_id" FROM "users" WHERE "capitular_lodge_id" IS NOT NULL;

DROP TRIGGER users_role_lodge ON "users";
ALTER TABLE "users" DROP COLUMN "capitular_lodge_id";

-- users.lodge_id must be a symbolic lodge. Whether a lodge role has at least one lodge (symbolic or
-- capitular) is checked by the application, since capitular memberships live in another table.
CREATE OR REPLACE FUNCTION check_user_role_lodge() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE found_type "lodge_type";
BEGIN
  IF NEW."lodge_id" IS NOT NULL THEN
    SELECT "type" INTO found_type FROM "lodges" WHERE "id" = NEW."lodge_id";
    IF found_type <> 'SYMBOLIC' THEN RAISE EXCEPTION 'lodge_id must be a symbolic lodge'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER users_role_lodge
  BEFORE INSERT OR UPDATE ON "users"
  FOR EACH ROW EXECUTE FUNCTION check_user_role_lodge();

-- Memberships here must point to capitular lodges.
CREATE FUNCTION check_capitular_membership() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE found_type "lodge_type";
BEGIN
  SELECT "type" INTO found_type FROM "lodges" WHERE "id" = NEW."lodge_id";
  IF found_type <> 'CAPITULAR' THEN RAISE EXCEPTION 'Only capitular lodges can be added here'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER user_capitular_lodges_type
  BEFORE INSERT OR UPDATE ON "user_capitular_lodges"
  FOR EACH ROW EXECUTE FUNCTION check_capitular_membership();
