-- An event can address several lodges: move the single lodge_id into a join table.
CREATE TABLE "event_lodges" (
    "event_id" UUID NOT NULL,
    "lodge_id" UUID NOT NULL,

    CONSTRAINT "event_lodges_pkey" PRIMARY KEY ("event_id", "lodge_id")
);

CREATE INDEX "event_lodges_lodge_id_idx" ON "event_lodges"("lodge_id");

ALTER TABLE "event_lodges" ADD CONSTRAINT "event_lodges_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "lodge_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_lodges" ADD CONSTRAINT "event_lodges_lodge_id_fkey"
  FOREIGN KEY ("lodge_id") REFERENCES "lodges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "event_lodges" ("event_id", "lodge_id")
SELECT "id", "lodge_id" FROM "lodge_events" WHERE "audience" = 'LODGE' AND "lodge_id" IS NOT NULL;

ALTER TABLE "lodge_events" DROP CONSTRAINT "lodge_events_audience_lodge";
ALTER TABLE "lodge_events" DROP COLUMN "lodge_id";
