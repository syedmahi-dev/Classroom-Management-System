// src/lib/routine-logic.ts
import { DAY_NAMES, type AppSettings, type DayName } from './app-settings-defaults';

type WeekSettings = Pick<AppSettings, 'workingDays' | 'weekStartDay'>;

/**
 * Determine student lab group from studentId last digit.
 * Returns null when lab groups are turned off in platform settings.
 */
export function getStudentGroup(
  studentId: string | null | undefined,
  labGrouping: AppSettings['labGrouping'] = 'STUDENT_ID_PARITY',
): 'ODD' | 'EVEN' | null {
  if (labGrouping === 'NONE' || !studentId) return null;
  const lastDigit = parseInt(studentId.slice(-1), 10);
  if (isNaN(lastDigit)) return null;
  return lastDigit % 2 === 0 ? 'EVEN' : 'ODD';
}

/**
 * Get the first day of the week containing `d` (0 = Sunday … 6 = Saturday, default Monday)
 */
export function getWeekStart(d: Date, weekStartDay = 1): Date {
  const date = new Date(d);
  date.setDate(date.getDate() - ((date.getDay() - weekStartDay + 7) % 7));
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

/**
 * Working days in calendar order, starting from the configured first day of the week
 */
export function getOrderedWorkingDays({ workingDays, weekStartDay }: WeekSettings): DayName[] {
  return Array.from({ length: 7 }, (_, i) => DAY_NAMES[(weekStartDay + i) % 7]).filter((day) => workingDays.includes(day));
}

/**
 * Days from the week start to the last working day (Mon–Fri with a Monday start → 4)
 */
export function getWeekSpan(settings: WeekSettings): number {
  const days = getOrderedWorkingDays(settings);
  return (DAY_NAMES.indexOf(days[days.length - 1]) - settings.weekStartDay + 7) % 7;
}

/**
 * Today if it is a working day, otherwise the next working day (e.g. a weekend rolls to Monday).
 * `date` is a local YYYY-MM-DD string.
 */
export function getNextWorkingDate(now: Date, workingDays: readonly string[]): { date: string; dayName: DayName; isUpcoming: boolean } {
  const target = new Date(now);
  let skipped = 0;
  while (skipped < 7 && !workingDays.includes(DAY_NAMES[target.getDay()])) {
    target.setDate(target.getDate() + 1);
    skipped++;
  }
  const date = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
  return { date, dayName: DAY_NAMES[target.getDay()], isUpcoming: skipped > 0 };
}

/**
 * Get the day name from a Date
 */
export function getDayName(d: Date): string {
  return d.toLocaleDateString('en-US', { weekday: 'long' });
}

/**
 * Map weekType + studentGroup to weekParity for BaseRoutine filtering.
 */
export function getEffectiveWeekParity(weekType: 'A' | 'B', studentGroup: 'ODD' | 'EVEN' | null): 'ODD' | 'EVEN' {
  if (!studentGroup) return weekType === 'A' ? 'EVEN' : 'ODD';
  if (studentGroup === 'EVEN') {
    return weekType === 'A' ? 'EVEN' : 'ODD';
  } else {
    return weekType === 'A' ? 'ODD' : 'EVEN';
  }
}

/**
 * Determine if a routine entry should be shown this week.
 * With week rotation turned off, every entry shows every week.
 */
export function matchesWeekParity(
  routine: { weekParity: string; isLab: boolean; courseCode: string; targetGroup: string },
  effectiveParity: 'ODD' | 'EVEN',
  weekRotation: AppSettings['weekRotation'] = 'ALTERNATING',
): boolean {
  if (weekRotation === 'ALTERNATING' && routine.weekParity !== 'ALL') {
    return routine.weekParity === effectiveParity;
  }
  return true;
}

/**
 * Merge base routines with overrides
 */
export function mergeRoutines(baseRoutines: any[], overrides: any[]) {
  return baseRoutines.map((base) => {
    const override = overrides.find(
      (o) => o.baseRoutineId === base.id &&
             (o.type === 'CANCELLED' || o.type === 'ROOM_CHANGE' || o.type === 'TIME_CHANGE')
    );

    if (override?.type === 'CANCELLED') {
      return {
        ...base,
        status: 'CANCELLED' as const,
        reason: override.reason,
        overrideId: override.id,
      };
    }

    if (override?.type === 'ROOM_CHANGE') {
      return {
        ...base,
        room: override.room || base.room,
        status: 'ROOM_CHANGED' as const,
        originalRoom: base.room,
        reason: override.reason,
        overrideId: override.id,
      };
    }

    if (override?.type === 'TIME_CHANGE') {
      return {
        ...base,
        startTime: override.startTime || base.startTime,
        endTime: override.endTime || base.endTime,
        room: override.room || base.room,
        status: 'TIME_CHANGED' as const,
        originalStartTime: base.startTime,
        originalEndTime: base.endTime,
        reason: override.reason,
        overrideId: override.id,
      };
    }

    return { ...base, status: 'NORMAL' as const };
  });
}
