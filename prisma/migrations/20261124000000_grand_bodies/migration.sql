-- Grand bodies: the organizations lodges belong to (GLACH for symbolic lodges, Gran Logia de Marca for capitular ones).
CREATE TABLE "grand_bodies" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "short_name" TEXT NOT NULL,
  -- Public path of the emblem shown in the menu; NULL = no emblem yet (a monogram is shown).
  "logo_url" TEXT
);

INSERT INTO "grand_bodies" ("code", "name", "short_name", "logo_url") VALUES
  ('GLACH', 'Gran Logia Autónoma de Chile', 'GLACH', '/assets/logo.svg'),
  ('MARCA', 'Gran Logia de Marca', 'MARCA', NULL);

ALTER TABLE "lodges" ADD COLUMN "grand_body_id" UUID;
UPDATE "lodges" SET "grand_body_id" = (SELECT "id" FROM "grand_bodies" WHERE "code" = CASE "lodges"."type" WHEN 'CAPITULAR' THEN 'MARCA' ELSE 'GLACH' END);
ALTER TABLE "lodges" ALTER COLUMN "grand_body_id" SET NOT NULL;
ALTER TABLE "lodges" ADD CONSTRAINT "lodges_grand_body_id_fkey" FOREIGN KEY ("grand_body_id") REFERENCES "grand_bodies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "lodges_grand_body_id_idx" ON "lodges"("grand_body_id");
