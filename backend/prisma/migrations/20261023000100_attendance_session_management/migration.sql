-- Additive migration: preserves all existing sessions, attendance records and QR codes.
ALTER TYPE "ProtectedAction" ADD VALUE 'DELETE_ATTENDANCE_SESSION';
ALTER TABLE "AttendanceSession" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "AttendanceSession_deletedAt_status_startedAt_idx"
ON "AttendanceSession"("deletedAt", "status", "startedAt");
