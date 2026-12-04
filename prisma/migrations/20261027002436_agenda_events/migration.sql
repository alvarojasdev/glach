-- CreateEnum
CREATE TYPE "event_kind" AS ENUM ('EVENT', 'ACTIVITY');

-- CreateTable
CREATE TABLE "lodge_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lodge_id" UUID NOT NULL,
    "kind" "event_kind" NOT NULL DEFAULT 'EVENT',
    "title" TEXT NOT NULL,
    "description" TEXT,
    "event_date" DATE NOT NULL,
    "start_time" TIME(0),
    "end_time" TIME(0),
    "location" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lodge_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lodge_events_lodge_id_event_date_idx" ON "lodge_events"("lodge_id", "event_date");

-- AddForeignKey
ALTER TABLE "lodge_events" ADD CONSTRAINT "lodge_events_lodge_id_fkey" FOREIGN KEY ("lodge_id") REFERENCES "lodges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lodge_events" ADD CONSTRAINT "lodge_events_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- An end time only makes sense with a start time, and cannot be before it.
ALTER TABLE "lodge_events" ADD CONSTRAINT "lodge_events_times"
  CHECK ("end_time" IS NULL OR ("start_time" IS NOT NULL AND "end_time" >= "start_time"));
