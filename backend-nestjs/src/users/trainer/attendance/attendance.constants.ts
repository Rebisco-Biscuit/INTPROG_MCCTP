import { attendance_status_enum } from '../../../generated/prisma/client';
import { attendanceCountsTowardHours } from '../../../common/attendance/attendance-hours';

export const ATTENDANCE_STATUSES = Object.values(attendance_status_enum);
export const MIN_SESSION_HOURS = 0.01;
export const MAX_SESSION_HOURS = 24;
export const SESSION_HOURS_STEP = 0.25;
export const MAX_ATTENDANCE_REMARK_LENGTH = 500;
export const MIN_CORRECTION_REASON_LENGTH = 5;
export const MAX_CORRECTION_REASON_LENGTH = 500;
export const MAX_TOPICS_LENGTH = 500;

export function isHoursCompleted(status: attendance_status_enum): boolean {
  return attendanceCountsTowardHours(status);
}
