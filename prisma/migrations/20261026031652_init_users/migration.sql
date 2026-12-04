-- CreateEnum
CREATE TYPE "system_role" AS ENUM ('SUPER_ADMIN', 'SUPER_ADMIN_GRAND_OFFICER', 'GRAND_OFFICER', 'SUPER_ADMIN_LODGE', 'LODGE_OFFICER', 'BROTHER');

-- CreateEnum
CREATE TYPE "degree" AS ENUM ('APPRENTICE', 'FELLOW_CRAFT', 'MASTER_MASON');

-- CreateEnum
CREATE TYPE "office_scope" AS ENUM ('GRAND', 'LODGE');

-- CreateEnum
CREATE TYPE "lodge_status" AS ENUM ('ACTIVE', 'SUSPENDED', 'DORMANT');

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('INVITED', 'ACTIVE', 'DISABLED');

-- CreateEnum
CREATE TYPE "token_type" AS ENUM ('INVITATION', 'PASSWORD_RESET');

-- CreateTable
CREATE TABLE "lodges" (
    "id" UUID NOT NULL,
    "number" INTEGER,
    "name" TEXT NOT NULL,
    "valley" TEXT,
    "status" "lodge_status" NOT NULL DEFAULT 'ACTIVE',
    "founded_at" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lodges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "lodge_id" UUID,
    "email" TEXT NOT NULL,
    "password_hash" TEXT,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "national_id" TEXT,
    "role" "system_role" NOT NULL DEFAULT 'BROTHER',
    "degree" "degree" NOT NULL DEFAULT 'APPRENTICE',
    "status" "user_status" NOT NULL DEFAULT 'INVITED',
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offices" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scope" "office_scope" NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "offices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_offices" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "office_id" INTEGER NOT NULL,
    "lodge_id" UUID,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_offices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "token_type" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" BIGSERIAL NOT NULL,
    "actor_id" UUID,
    "lodge_id" UUID,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT,
    "before" JSONB,
    "after" JSONB,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lodges_number_valley_key" ON "lodges"("number", "valley");

-- CreateIndex
CREATE UNIQUE INDEX "users_national_id_key" ON "users"("national_id");

-- CreateIndex
CREATE INDEX "users_lodge_id_status_idx" ON "users"("lodge_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "offices_code_key" ON "offices"("code");

-- CreateIndex
CREATE INDEX "user_offices_user_id_idx" ON "user_offices"("user_id");

-- CreateIndex
CREATE INDEX "user_offices_lodge_id_office_id_idx" ON "user_offices"("lodge_id", "office_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_tokens_token_hash_key" ON "user_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "user_tokens_user_id_type_idx" ON "user_tokens"("user_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_entity_id_idx" ON "audit_logs"("entity", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_lodge_id_created_at_idx" ON "audit_logs"("lodge_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_lodge_id_fkey" FOREIGN KEY ("lodge_id") REFERENCES "lodges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_offices" ADD CONSTRAINT "user_offices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_offices" ADD CONSTRAINT "user_offices_office_id_fkey" FOREIGN KEY ("office_id") REFERENCES "offices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_offices" ADD CONSTRAINT "user_offices_lodge_id_fkey" FOREIGN KEY ("lodge_id") REFERENCES "lodges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_tokens" ADD CONSTRAINT "user_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Rules Prisma cannot express
-- ---------------------------------------------------------------------------

-- Emails are unique ignoring case.
CREATE UNIQUE INDEX "users_email_lower_key" ON "users" (lower("email"));

-- Lodge-scoped roles must belong to a lodge. Global roles may or may not have a home lodge.
ALTER TABLE "users" ADD CONSTRAINT "users_lodge_required_for_lodge_roles"
  CHECK ("role" NOT IN ('SUPER_ADMIN_LODGE', 'LODGE_OFFICER', 'BROTHER') OR "lodge_id" IS NOT NULL);

ALTER TABLE "users" ADD CONSTRAINT "users_national_id_format"
  CHECK ("national_id" IS NULL OR "national_id" ~ '^[0-9]{7,8}-[0-9Kk]$');

ALTER TABLE "user_offices" ADD CONSTRAINT "user_offices_dates"
  CHECK ("end_date" IS NULL OR "end_date" >= "start_date");

-- GRAND offices carry no lodge; LODGE offices require one.
CREATE FUNCTION check_user_office_scope() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE office_scope "office_scope";
BEGIN
  SELECT "scope" INTO office_scope FROM "offices" WHERE "id" = NEW."office_id";
  IF office_scope = 'GRAND' AND NEW."lodge_id" IS NOT NULL THEN
    RAISE EXCEPTION 'Grand Lodge offices cannot be tied to a lodge';
  END IF;
  IF office_scope = 'LODGE' AND NEW."lodge_id" IS NULL THEN
    RAISE EXCEPTION 'Lodge offices require a lodge';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER user_offices_scope
  BEFORE INSERT OR UPDATE ON "user_offices"
  FOR EACH ROW EXECUTE FUNCTION check_user_office_scope();

-- Audit log is append-only.
CREATE FUNCTION audit_logs_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'audit_logs is append-only'; END $$;

CREATE TRIGGER audit_logs_no_change
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION audit_logs_append_only();

-- ---------------------------------------------------------------------------
-- Office catalog
-- ---------------------------------------------------------------------------
INSERT INTO "offices" ("code", "name", "scope", "sort_order") VALUES
  ('GRAND_MASTER',        'Grand Master',        'GRAND', 1),
  ('GRAND_FIRST_WARDEN',  'Grand First Warden',  'GRAND', 2),
  ('GRAND_SECOND_WARDEN', 'Grand Second Warden', 'GRAND', 3),
  ('GRAND_SECRETARY',     'Grand Secretary',     'GRAND', 4),
  ('GRAND_TREASURER',     'Grand Treasurer',     'GRAND', 5),
  ('GRAND_CHAPLAIN',      'Grand Chaplain',      'GRAND', 6),
  ('GRAND_HOSPITALLER',   'Grand Hospitaller',   'GRAND', 7),
  ('GRAND_INSPECTOR',     'Grand Inspector',     'GRAND', 8),
  ('WORSHIPFUL_MASTER',     'Worshipful Master',     'LODGE', 1),
  ('SENIOR_WARDEN',         'Senior Warden',         'LODGE', 2),
  ('JUNIOR_WARDEN',         'Junior Warden',         'LODGE', 3),
  ('SECRETARY',             'Secretary',             'LODGE', 4),
  ('TREASURER',             'Treasurer',             'LODGE', 5),
  ('MASTER_OF_CEREMONIES',  'Master of Ceremonies',  'LODGE', 6),
  ('SENIOR_DEACON',         'Senior Deacon',         'LODGE', 7),
  ('JUNIOR_DEACON',         'Junior Deacon',         'LODGE', 8),
  ('INNER_GUARD',           'Inner Guard',           'LODGE', 9),
  ('TYLER',                 'Tyler',                 'LODGE', 10);
