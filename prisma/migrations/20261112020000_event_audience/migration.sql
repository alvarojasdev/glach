-- Events can be general (all members), for one lodge, or for selected people.
CREATE TYPE "event_audience" AS ENUM ('EVERYONE', 'LODGE', 'SELECTED');

ALTER TABLE "lodge_events" ALTER COLUMN "lodge_id" DROP NOT NULL;
ALTER TABLE "lodge_events" ADD COLUMN "audience" "event_audience" NOT NULL DEFAULT 'LODGE';

ALTER TABLE "lodge_events" ADD CONSTRAINT "lodge_events_audience_lodge"
  CHECK (
    ("audience" = 'LODGE' AND "lodge_id" IS NOT NULL)
    OR ("audience" = 'EVERYONE' AND "lodge_id" IS NULL)
    OR "audience" = 'SELECTED'
  );

CREATE INDEX "lodge_events_event_date_idx" ON "lodge_events"("event_date");

CREATE TABLE "event_participants" (
    "event_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,

    CONSTRAINT "event_participants_pkey" PRIMARY KEY ("event_id", "user_id")
);

CREATE INDEX "event_participants_user_id_idx" ON "event_participants"("user_id");

ALTER TABLE "event_participants" ADD CONSTRAINT "event_participants_event_id_fkey"
  FOREIGN KEY ("event_id") REFERENCES "lodge_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_participants" ADD CONSTRAINT "event_participants_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
