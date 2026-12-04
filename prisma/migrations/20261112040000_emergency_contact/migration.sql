-- Close relative to contact in case of need. All optional.
ALTER TABLE "users"
  ADD COLUMN "emergency_contact_name" TEXT,
  ADD COLUMN "emergency_contact_relationship" TEXT,
  ADD COLUMN "emergency_contact_phone" TEXT,
  ADD COLUMN "emergency_contact_email" TEXT,
  ADD COLUMN "emergency_contact_address" TEXT;
