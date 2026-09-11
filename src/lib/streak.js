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

// Check if a day is a closed gym day (Sunday by default, or configured in weekly_hours)
export function isGymDayClosed(dateInput, settings = null) {
  const d = parseLocalDate(dateInput);
  const dayIndex = d.getDay();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayKey = dayNames[dayIndex];

  if (dayKey === 'sunday') {
    if (!settings || settings.sunday_status !== 'open') {
      return true; // Sunday is closed unless explicitly set to 'open'
    }
  }

  const weekly = settings?.weekly_hours || null;
  if (weekly && weekly[dayKey]) {
    return Boolean(weekly[dayKey].closed);
  }

  return false;
}

/**
 * Calculates current streak and longest streak from an array of attendance records.
 * attendanceRecords: Array of { check_in_date: 'YYYY-MM-DD', ... }
 * settings: gym settings containing sunday_status and weekly_hours
 * joinDateInput: member registration / journey start date
 */
export function calculateStreak(attendanceRecords = [], settings = null, joinDateInput = null) {
  if (!attendanceRecords || attendanceRecords.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      checkedInToday: false,
      missedDay: null,
      lastCheckInDate: null,
      dayNumber: 1, // Ready for Day 1
      totalCheckIns: 0,
      nextRequiredDay: 1
    };
  }

  // Extract unique dates sorted descending (newest first)
  const sortedDates = Array.from(new Set(attendanceRecords.map(r => toISODateString(r.check_in_date)))).sort((a, b) => b.localeCompare(a));

  const today = new Date();
  const todayKey = getDateKey(today);

  const checkedInToday = sortedDates.includes(todayKey);
  const lastCheckInDate = sortedDates[0];
  const earliestCheckInDate = sortedDates[sortedDates.length - 1];

  // Join date or earliest check-in date is the earliest boundary for missed days
  const joinDateKey = joinDateInput ? toISODateString(joinDateInput) : earliestCheckInDate;
  const earliestBoundaryKey = joinDateKey < earliestCheckInDate ? joinDateKey : earliestCheckInDate;

  // Set of checked in dates for fast lookup
  const checkedSet = new Set(sortedDates);

  // Compute current streak:
  // Walk backwards starting from today (if checked in) or yesterday (if not checked in today)
  let currentStreak = 0;
  let cursor = parseLocalDate(today);

  if (isGymDayClosed(cursor, settings) && !checkedInToday) {
    cursor = subDays(cursor, 1); // Skip rest day
  } else if (!checkedInToday) {
    cursor = subDays(cursor, 1);
    if (isGymDayClosed(cursor, settings)) {
      cursor = subDays(cursor, 1);
    }
  }

  // Count consecutive active days
  while (true) {
    const key = getDateKey(cursor);
    const dayIsClosed = isGymDayClosed(cursor, settings);

    if (dayIsClosed) {
      cursor = subDays(cursor, 1);
      continue;
    }

    if (checkedSet.has(key)) {
      currentStreak++;
      cursor = subDays(cursor, 1);
    } else {
      break;
    }
  }

  // Calculate consecutive missed operational days immediately preceding today
  let missedDaysCount = 0;
  const todayParsed = parseLocalDate(today);
  todayParsed.setHours(0, 0, 0, 0);

  let backwardCursor = subDays(todayParsed, 1);
  while (true) {
    const key = getDateKey(backwardCursor);
    
    // Stop if we have gone before the member's join date or earliest check-in
    if (earliestBoundaryKey && key < earliestBoundaryKey) {
      break;
    }

    // Skip closed days (Sundays / configured closed days do not count as missed)
    if (isGymDayClosed(backwardCursor, settings)) {
      backwardCursor = subDays(backwardCursor, 1);
      continue;
    }

    if (!checkedSet.has(key)) {
      missedDaysCount++;
      backwardCursor = subDays(backwardCursor, 1);
      if (missedDaysCount >= 30) break; // cap search window
    } else {
      break;
    }
  }

  // Calculate Longest Historical Streak
  let longestStreak = 0;
  if (sortedDates.length > 0) {
    const ascDates = [...sortedDates].sort((a, b) => a.localeCompare(b));
    let tempStreak = 0;
    let prevDate = null;

    for (const dateStr of ascDates) {
      const curDate = parseLocalDate(dateStr);

      if (!prevDate) {
        tempStreak = 1;
      } else {
        let checkStep = parseLocalDate(prevDate);
        checkStep.setDate(checkStep.getDate() + 1);
        let gapIsOnlySunday = false;

        if (isSunday(checkStep)) {
          checkStep.setDate(checkStep.getDate() + 1);
          if (getDateKey(checkStep) === dateStr) {
            gapIsOnlySunday = true;
          }
        }

        const dayDiff = Math.round((curDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

        if (dayDiff === 1 || gapIsOnlySunday) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      }

      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }
      prevDate = curDate;
    }
  }

  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
  }

  // Determine current day number
  // If user is checked in today: dayNumber is current active streak
  // If user is not checked in today: dayNumber is the target day they will achieve upon checking in
  const totalCheckIns = sortedDates.length;
  const dayNumber = checkedInToday ? Math.max(1, currentStreak) : (currentStreak + 1);
  const nextRequiredDay = checkedInToday ? (currentStreak + 1) : Math.max(1, currentStreak + 1);

  return {
    currentStreak,
    longestStreak,
    checkedInToday,
    missedDay: missedDaysCount > 0 ? missedDaysCount : null,
    missedDaysCount,
    lastCheckInDate,
    dayNumber,
    totalCheckIns,
    nextRequiredDay
  };
}
