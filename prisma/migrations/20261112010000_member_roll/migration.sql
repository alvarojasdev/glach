-- Member roll: uninitiated members, suspended/deceased statuses and the initiation date.
ALTER TYPE "degree" ADD VALUE 'PROFANE' BEFORE 'APPRENTICE';
ALTER TYPE "user_status" ADD VALUE 'SUSPENDED' BEFORE 'DISABLED';
ALTER TYPE "user_status" ADD VALUE 'DECEASED' BEFORE 'DISABLED';

ALTER TABLE "users" ADD COLUMN "initiation_date" DATE;
