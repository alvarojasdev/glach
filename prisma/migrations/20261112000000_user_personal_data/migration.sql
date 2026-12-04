-- Personal data of a user (brother). All optional.
ALTER TABLE "users"
  ADD COLUMN "registration_number" TEXT,
  ADD COLUMN "birth_date" DATE,
  ADD COLUMN "birth_place" TEXT,
  ADD COLUMN "nationality" TEXT,
  ADD COLUMN "marital_status" TEXT,
  ADD COLUMN "profession" TEXT,
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "city" TEXT,
  ADD COLUMN "address" TEXT,
  ADD COLUMN "notes" TEXT;

-- The identity document is now free text (RUT, DNI, passport...), no longer RUN-only.
ALTER TABLE "users" DROP CONSTRAINT "users_national_id_format";
