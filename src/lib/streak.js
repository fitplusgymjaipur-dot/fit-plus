import { isSunday, toISODateString, parseLocalDate } from './dates.js';

/**
 * Attendance & Streak Calculation Engine
 * 
 * Rules:
 * 1. Exactly 1 check-in per user per day.
 * 2. Sunday is a rest day. Missing Sunday does NOT break the streak.
 * 3. If a non-Sunday day is missed, streak resets.
 * 4. Shows missed-day motivational notification if a required day was missed.
 * 5. Returns current attendance day number (Day 1 for first check-in, Day 2 for next, etc.).
 */

// Format date to YYYY-MM-DD
function getDateKey(d) {
  return toISODateString(d);
}

// Subtract days from date using parseLocalDate
function subDays(date, days) {
  const result = parseLocalDate(date);
  result.setDate(result.getDate() - days);
  return result;
}

// Check if a day is a closed gym day (Sunday by default, or configured in weekly_hours, or admin leave date)
export function isGymDayClosed(dateInput, settingsOrWeekly = null, leaveDates = []) {
  const d = parseLocalDate(dateInput);
  const dayIndex = d.getDay();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayKey = dayNames[dayIndex];
  const dateStr = toISODateString(d);

  const weekly = settingsOrWeekly?.weekly_hours || (settingsOrWeekly?.monday ? settingsOrWeekly : null);
  const leaves = Array.isArray(leaveDates) && leaveDates.length > 0
    ? leaveDates
    : (settingsOrWeekly?.leave_dates || []);

  if (leaves.includes(dateStr)) {
    return true;
  }

  if (weekly && weekly[dayKey] !== undefined) {
    if (weekly[dayKey]?.closed === true) return true;
    if (weekly[dayKey]?.closed === false) return false;
  }

  if (dayKey === 'sunday') {
    if (settingsOrWeekly?.sunday_status === 'open') return false;
    return true;
  }

  return false;
}

// Calculate open days strictly between lastCheckInDate and today (excluding today)
export function getMissedDays(lastCheckInDate, weeklyHours = null, leaveDates = []) {
  if (!lastCheckInDate) return 0;
  const last = parseLocalDate(lastCheckInDate);
  last.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let missedOpenDays = 0;
  let check = new Date(last);
  check.setDate(check.getDate() + 1);

  while (check < today) {
    const isClosed = isGymDayClosed(check, weeklyHours, leaveDates);
    if (!isClosed) {
      missedOpenDays++;
    }
    check.setDate(check.getDate() + 1);
  }

  return missedOpenDays;
}

/**
 * Calculates current streak and longest streak from an array of attendance records.
 * Counter A: STREAK (consecutive open days)
 * Counter B: TOTAL VISITS (attendanceRecords.length)
 */
export function calculateStreak(attendanceRecords = [], settingsOrWeekly = null, leaveDatesOrJoin = []) {
  if (!attendanceRecords || attendanceRecords.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalVisits: 0,
      checkedInToday: false,
      missedDay: null,
      lastCheckInDate: null,
      dayNumber: 1,
      totalCheckIns: 0,
      nextRequiredDay: 1
    };
  }

  const sortedDates = Array.from(new Set(
    attendanceRecords.map(r => toISODateString(r.check_in_date))
  )).sort((a, b) => b.localeCompare(a));

  const totalVisits = sortedDates.length;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toISODateString(today);
  const checkedInToday = sortedDates.includes(todayKey);
  const lastCheckInDate = sortedDates[0];

  const leaveDates = Array.isArray(leaveDatesOrJoin) ? leaveDatesOrJoin : (settingsOrWeekly?.leave_dates || []);

  // Compute current streak:
  let streak = 0;
  let checkDate = new Date(today);

  // If not checked in today and today is an open day, check from yesterday so active day isn't prematurely penalized
  const todayIsClosed = isGymDayClosed(checkDate, settingsOrWeekly, leaveDates);
  if (!checkedInToday && !todayIsClosed) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (true) {
    const dateStr = toISODateString(checkDate);
    const isClosed = isGymDayClosed(checkDate, settingsOrWeekly, leaveDates);

    if (isClosed) {
      checkDate.setDate(checkDate.getDate() - 1);
      continue;
    }

    if (sortedDates.includes(dateStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  const missedOpenDays = getMissedDays(lastCheckInDate, settingsOrWeekly, leaveDates);

  // Longest streak
  let longestStreak = streak;
  if (sortedDates.length > 0) {
    const ascDates = [...sortedDates].sort((a, b) => a.localeCompare(b));
    let tempStreak = 0;
    let prev = null;
    for (const dStr of ascDates) {
      if (!prev) {
        tempStreak = 1;
      } else {
        let cursor = parseLocalDate(prev);
        cursor.setDate(cursor.getDate() + 1);
        while (cursor < parseLocalDate(dStr) && isGymDayClosed(cursor, settingsOrWeekly, leaveDates)) {
          cursor.setDate(cursor.getDate() + 1);
        }
        if (toISODateString(cursor) === dStr) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      }
      if (tempStreak > longestStreak) longestStreak = tempStreak;
      prev = dStr;
    }
  }

  return {
    currentStreak: streak,
    longestStreak: Math.max(longestStreak, streak),
    totalVisits,
    checkedInToday,
    missedDay: missedOpenDays > 0 ? missedOpenDays : null,
    lastCheckInDate,
    dayNumber: checkedInToday ? Math.max(1, streak) : (streak + 1),
    totalCheckIns: totalVisits,
    nextRequiredDay: checkedInToday ? (streak + 1) : Math.max(1, streak + 1)
  };
}
