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

  // Total calendar days in this specific 18-month journey (e.g. 548 days)
  const totalDaysIn18Months = Math.max(1, Math.round((championDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  
  // Real elapsed calendar days from journey start date to today
  const rawElapsed = Math.max(0, Math.round((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  
  // Check if member completed today's check-in
  const checkedInToday = Array.isArray(attendanceRecords) && attendanceRecords.some(a => toISODateString(a.check_in_date) === todayStr);

  // When member checks in today, today's day is marked completed visually
  // If member joined today and has NOT checked in: 0 days completed, 0% progress (bar is empty)
  // If member joined today and HAS checked in: 1 day completed, advances progress bar for that day
  const daysCompleted = Math.min(totalDaysIn18Months, rawElapsed + (checkedInToday ? 1 : 0));
  const daysRemaining = Math.max(0, totalDaysIn18Months - daysCompleted);
  
  // Progress percentage strictly based on real completed days
  const overallProgressPercent = Math.min(100, Math.max(0, Number(((daysCompleted / totalDaysIn18Months) * 100).toFixed(1))));

  const daysToChampion = Math.max(0, totalDaysIn18Months - daysCompleted);

  const bronzeDate = addMonths(startDate, 3);
  const silverDate = addMonths(startDate, 6);
  const goldDate = addMonths(startDate, 12);

  const badges = {
    bronze: today.getTime() >= bronzeDate.getTime(),
    silver: today.getTime() >= silverDate.getTime(),
    gold: today.getTime() >= goldDate.getTime(),
    champion: today.getTime() >= championDate.getTime()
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

    let status = 'upcoming';
    let fillPercent = 0;

    if (today.getTime() >= periodEnd.getTime()) {
      status = 'completed';
      fillPercent = 100;
    } else if (today.getTime() >= periodStart.getTime() && today.getTime() < periodEnd.getTime()) {
      status = 'current';
      currentMonthIndex = i;
      const periodTotalDays = Math.max(1, Math.round((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)));
      const rawPeriodDays = Math.max(0, Math.round((today.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)));
      const periodDaysDone = rawPeriodDays + (checkedInToday ? 1 : 0);
      fillPercent = Math.min(100, Math.max(0, Math.round((periodDaysDone / periodTotalDays) * 100)));
      currentMonthProgress = fillPercent;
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

  // Exact milestone metadata
  const milestonesList = [
    {
      id: 'bronze',
      name: 'Bronze Medal',
      reqMonths: 3,
      targetDate: bronzeDate,
      targetDateFormatted: formatDate(bronzeDate),
      isUnlocked: badges.bronze,
      nextGoal: 'Silver Medal at 6 Months',
      daysRemaining: Math.max(0, Math.ceil((bronzeDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)))
    },
    {
      id: 'silver',
      name: 'Silver Medal',
      reqMonths: 6,
      targetDate: silverDate,
      targetDateFormatted: formatDate(silverDate),
      isUnlocked: badges.silver,
      nextGoal: 'Gold Medal at 12 Months',
      daysRemaining: Math.max(0, Math.ceil((silverDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)))
    },
    {
      id: 'gold',
      name: 'Gold Medal',
      reqMonths: 12,
      targetDate: goldDate,
      targetDateFormatted: formatDate(goldDate),
      isUnlocked: badges.gold,
      nextGoal: 'Champion Trophy at 18 Months',
      daysRemaining: Math.max(0, Math.ceil((goldDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)))
    },
    {
      id: 'champion',
      name: 'Champion Trophy',
      reqMonths: 18,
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
