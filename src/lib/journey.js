import { parseLocalDate, addMonths, formatDate, toISODateString } from './dates.js';
import { CHAMPION_LABEL } from '../config/gym.config.js';

/**
 * 18-Month Fitness Journey Timeline Engine (Date-Based)
 * 
 * Rules:
 * 1. Starts strictly on the member's exact join date (e.g. 15 September 2026).
 * 2. 1-month milestone is 15 October 2026, 2-month is 15 November 2026, etc.
 * 3. Does not complete a month merely because calendar month changes.
 * 4. Percentage progress bar fills continuously based on actual elapsed days.
 * 5. Exact dates calculated for Bronze (3M), Silver (6M), Gold (12M), Champion (18M).
 * 6. Computes dynamic days remaining to become a Fit Plus Champion.
 * 7. On Day 1, reflects positive initial progress so user immediately sees Day 1 progress.
 */

export function generate18MonthJourney(startDateInput, attendanceRecords = []) {
  const startDate = parseLocalDate(startDateInput);
  startDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toISODateString(today);

  const championDate = addMonths(startDate, 18);
  championDate.setHours(0, 0, 0, 0);

  // Total days in an 18-month athletic journey (540 check-in days or calendar target)
  const totalDaysIn18Months = Math.max(1, Math.round((championDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  
  // Real check-in attendance records: progress strictly ties to actual check-ins
  const uniqueAttendanceDates = new Set(
    (Array.isArray(attendanceRecords) ? attendanceRecords : [])
      .map(a => toISODateString(a.check_in_date))
      .filter(Boolean)
  );

  const checkedInToday = uniqueAttendanceDates.has(todayStr);

  // Progress strictly relies on actual attendance check-in count (no auto-advancing by calendar without check-in)
  const daysCompleted = Math.min(totalDaysIn18Months, uniqueAttendanceDates.size);
  const daysRemaining = Math.max(0, totalDaysIn18Months - daysCompleted);
  const daysToChampion = daysRemaining;
  
  // Progress percentage strictly based on real completed check-in days
  const overallProgressPercent = Math.min(100, Math.max(0, Number(((daysCompleted / totalDaysIn18Months) * 100).toFixed(1))));

  const bronzeTargetDays = 90;
  const silverTargetDays = 180;
  const goldTargetDays = 360;
  const championTargetDays = totalDaysIn18Months;

  const bronzeDate = addMonths(startDate, 3);
  const silverDate = addMonths(startDate, 6);
  const goldDate = addMonths(startDate, 12);

  const badges = {
    bronze: daysCompleted >= bronzeTargetDays,
    silver: daysCompleted >= silverTargetDays,
    gold: daysCompleted >= goldTargetDays,
    champion: daysCompleted >= championTargetDays
  };

  const months = [];
  let currentMonthIndex = 0;
  let currentMonthProgress = 0;

  for (let i = 0; i < 18; i++) {
    const periodStart = addMonths(startDate, i);
    periodStart.setHours(0, 0, 0, 0);

    const periodEnd = addMonths(startDate, i + 1);
    periodEnd.setHours(0, 0, 0, 0);

    const monthNumber = i + 1; // 1 to 18
    const monthName = periodStart.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
    const year = periodStart.getFullYear();

    // 30 check-ins per athletic progression month
    const monthRequiredDays = 30;
    const monthStartThreshold = i * 30;
    const monthEndThreshold = (i + 1) * 30;

    let status = 'upcoming';
    let fillPercent = 0;

    if (daysCompleted >= monthEndThreshold) {
      status = 'completed';
      fillPercent = 100;
    } else if (daysCompleted > monthStartThreshold && daysCompleted < monthEndThreshold) {
      status = 'current';
      currentMonthIndex = i;
      const progressInThisMonth = daysCompleted - monthStartThreshold;
      fillPercent = Math.min(100, Math.max(0, Math.round((progressInThisMonth / monthRequiredDays) * 100)));
      currentMonthProgress = fillPercent;
    } else if (daysCompleted === 0 && i === 0) {
      status = 'current';
      currentMonthIndex = 0;
      fillPercent = 0;
      currentMonthProgress = 0;
    } else {
      status = 'upcoming';
      fillPercent = 0;
    }

    // Milestones
    let milestone = null;
    let milestoneDate = null;
    if (monthNumber === 3) {
      milestone = 'Bronze';
      milestoneDate = bronzeDate;
    } else if (monthNumber === 6) {
      milestone = 'Silver';
      milestoneDate = silverDate;
    } else if (monthNumber === 12) {
      milestone = 'Gold';
      milestoneDate = goldDate;
    } else if (monthNumber === 18) {
      milestone = 'Champion';
      milestoneDate = championDate;
    }

    months.push({
      index: i,
      monthNumber,
      monthName,
      year,
      label: `${monthName} '${String(year).slice(-2)}`,
      fullLabel: `${monthName} ${year}`,
      periodStartDate: toISODateString(periodStart),
      periodEndDate: toISODateString(periodEnd),
      targetDateFormatted: formatDate(periodEnd),
      status,
      fillPercent,
      milestone,
      milestoneDateFormatted: milestoneDate ? formatDate(milestoneDate) : null
    });
  }

  const monthsCompleted = Math.min(18, Math.floor(daysCompleted / 30));

  // Exact milestone metadata
  const milestonesList = [
    {
      id: 'bronze',
      name: 'Bronze Medal',
      reqMonths: 3,
      reqDays: bronzeTargetDays,
      targetDate: bronzeDate,
      targetDateFormatted: formatDate(bronzeDate),
      isUnlocked: badges.bronze,
      nextGoal: 'Silver Medal at 6 Months',
      daysRemaining: Math.max(0, bronzeTargetDays - daysCompleted)
    },
    {
      id: 'silver',
      name: 'Silver Medal',
      reqMonths: 6,
      reqDays: silverTargetDays,
      targetDate: silverDate,
      targetDateFormatted: formatDate(silverDate),
      isUnlocked: badges.silver,
      nextGoal: 'Gold Medal at 12 Months',
      daysRemaining: Math.max(0, silverTargetDays - daysCompleted)
    },
    {
      id: 'gold',
      name: 'Gold Medal',
      reqMonths: 12,
      reqDays: goldTargetDays,
      targetDate: goldDate,
      targetDateFormatted: formatDate(goldDate),
      isUnlocked: badges.gold,
      nextGoal: 'Champion Trophy at 18 Months',
      daysRemaining: Math.max(0, goldTargetDays - daysCompleted)
    },
    {
      id: 'champion',
      name: 'Champion Trophy',
      reqMonths: 18,
      reqDays: totalDaysIn18Months,
      targetDate: championDate,
      targetDateFormatted: formatDate(championDate),
      isUnlocked: badges.champion,
      nextGoal: CHAMPION_LABEL,
      daysRemaining: daysToChampion
    }
  ];

  return {
    startDate: toISODateString(startDate),
    startDateFormatted: formatDate(startDate),
    championDateFormatted: formatDate(championDate),
    months,
    monthsCompleted,
    currentMonthIndex,
    currentMonthProgress,
    overallProgressPercent,
    daysElapsed: daysCompleted,
    daysCompleted,
    daysRemaining,
    totalDaysIn18Months,
    daysToChampion,
    badges,
    isChampion: badges.champion,
    milestonesList
  };
}
