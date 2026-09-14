-- =============================================================================
-- Classroom Management System: performance indexes for existing databases
-- =============================================================================
-- HOW TO RUN: Neon Console -> your project -> SQL Editor -> paste -> Run
--
-- Only needed if your database was created with an older setup.sql. Safe to run
-- more than once (IF NOT EXISTS). New databases already have every index.
-- =============================================================================

-- Routine: weekly timetable lookups by day and lab group
CREATE INDEX IF NOT EXISTS "base_routines_dayOfWeek_targetGroup_idx" ON "base_routines"("dayOfWeek", "targetGroup");

-- Routine: cancellations / makeup classes in a date range
CREATE INDEX IF NOT EXISTS "routine_overrides_date_targetGroup_idx" ON "routine_overrides"("date", "targetGroup");
CREATE INDEX IF NOT EXISTS "routine_overrides_baseRoutineId_idx" ON "routine_overrides"("baseRoutineId");

-- Files: newest-first listings and per-drive lookups
CREATE INDEX IF NOT EXISTS "file_uploads_createdAt_idx" ON "file_uploads"("createdAt");
CREATE INDEX IF NOT EXISTS "file_uploads_connectedDriveId_idx" ON "file_uploads"("connectedDriveId");

-- Notifications page: a user's newest notifications first
CREATE INDEX IF NOT EXISTS "notifications_userId_createdAt_idx" ON "notifications"("userId", "createdAt");

-- Newest-first lists
CREATE INDEX IF NOT EXISTS "polls_createdAt_idx" ON "polls"("createdAt");
CREATE INDEX IF NOT EXISTS "study_groups_createdAt_idx" ON "study_groups"("createdAt");

-- Foreign keys Postgres does not index automatically
CREATE INDEX IF NOT EXISTS "announcement_courses_courseId_idx" ON "announcement_courses"("courseId");
CREATE INDEX IF NOT EXISTS "study_group_members_userId_idx" ON "study_group_members"("userId");
CREATE INDEX IF NOT EXISTS "shared_drive_folders_addedById_idx" ON "shared_drive_folders"("addedById");
CREATE INDEX IF NOT EXISTS "push_tokens_userId_idx" ON "push_tokens"("userId");
