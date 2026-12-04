-- Uploaded emblem of a grand body (storage key). When null, logo_url (a public asset) or a monogram is used.
ALTER TABLE "grand_bodies" ADD COLUMN "logo_key" TEXT;
