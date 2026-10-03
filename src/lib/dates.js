/**
 * Comprehensive date calculations for memberships, renewals, and streaks.
 * Uses robust local date handling to avoid timezone-boundary off-by-one errors.
 */

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Parses date inputs (including YYYY-MM-DD strings) safely in local timezone
export function parseLocalDate(dateInput) {
  if (!dateInput) return new Date();
  if (dateInput instanceof Date) return new Date(dateInput.getTime());
  
  if (typeof dateInput === 'string') {
    const parts = dateInput.split('T')[0].split('-');
    if (parts.length === 3) {
      const year = Number(parts[0]);
      const month = Number(parts[1]) - 1;
      const day = Number(parts[2]);
      return new Date(year, month, day, 12, 0, 0); // Mid-day prevents any timezone rollover
    }
  }
  return new Date(dateInput);
}

// Formats a date object or ISO string to YYYY-MM-DD in local time
export function toISODateString(dateInput) {
  const d = parseLocalDate(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Formats a date to consistent '16 Aug 2026'
export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const d = parseLocalDate(dateInput);
  if (isNaN(d.getTime())) return '—';
  const day = d.getDate();
  const month = MONTH_NAMES[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

// Adds months accurately (handling month ends like 31 Jan + 1 month = 28 Feb)
export function addMonths(dateInput, months) {
  let d;
  if (typeof dateInput === 'string' && dateInput.includes('-')) {
    const [y, m, day] = dateInput.split('T')[0].split('-').map(Number);
    d = new Date(y, m - 1, day, 12, 0, 0);
  } else {
    d = parseLocalDate(dateInput);
  }
  const targetDay = d.getDate();
  d.setMonth(d.getMonth() + Number(months));
  
  // If month overshot due to fewer days in target month
  if (d.getDate() !== targetDay) {
    d.setDate(0); // Sets to last day of previous month
  }
  return d;
}

// Calculates exact member subscription dates from plan duration in months
export function calculateMemberDates(planDurationMonths, startInput = new Date()) {
  const start = parseLocalDate(startInput);
  const expiry = new Date(start);
  expiry.setMonth(expiry.getMonth() + parseInt(planDurationMonths, 10));

  return {
    startDate: toISODateString(start),
    expiryDate: toISODateString(expiry),
    start_date: toISODateString(start),
    end_date: toISODateString(expiry),
    daysTotal: Math.round(parseInt(planDurationMonths, 10) * 30.44), // average days per month
    membershipStatus: 'active'
  };
}

// Calculates dynamic days remaining from today (accepts member object, Date, Firestore Timestamp, or string)
export function getDaysLeft(memberOrDate) {
  if (!memberOrDate) return 0;

  let rawExpiry = memberOrDate;
  if (typeof memberOrDate === 'object' && !(memberOrDate instanceof Date)) {
    rawExpiry = memberOrDate.expiryDate || memberOrDate.end_date || memberOrDate.endDate || memberOrDate;
  }
  if (!rawExpiry) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let expiry;
  if (typeof rawExpiry.toDate === 'function') {
    expiry = rawExpiry.toDate();
  } else if (rawExpiry instanceof Date) {
    expiry = new Date(rawExpiry.getTime());
  } else if (typeof rawExpiry === 'string') {
    expiry = parseLocalDate(rawExpiry);
  } else {
    expiry = new Date(rawExpiry);
  }

  if (isNaN(expiry.getTime())) return 0;

  expiry.setHours(0, 0, 0, 0);
  const diffMs = expiry.getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  return Math.max(0, diffDays);
}

// Retains backwards compatibility for getDaysRemaining
export function getDaysRemaining(endDateInput) {
  return getDaysLeft(endDateInput);
}

// Determines status string: active, expiring_soon, expired, paused
export function getMembershipStatus(endDateInput, thresholdDays = 7, rawStatus = null) {
  if (rawStatus === 'paused') return 'paused';
  const days = getDaysLeft(endDateInput);
  if (days <= 0) return 'expired';
  if (days <= thresholdDays) return 'expiring_soon';
  return 'active';
}

// Early renewal logic: NEVER destroy remaining days!
// If member has remaining days, new membership starts currentEndDate + 1 day
export function suggestEarlyRenewalStart(currentEndDateInput) {
  if (!currentEndDateInput) return toISODateString(new Date());
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const currentEnd = parseLocalDate(currentEndDateInput);
  currentEnd.setHours(0, 0, 0, 0);
  
  if (currentEnd >= today) {
    const nextDay = new Date(currentEnd);
    nextDay.setDate(nextDay.getDate() + 1);
    return toISODateString(nextDay);
  }
  return toISODateString(today);
}

// Checks if a given date is Sunday
export function isSunday(dateInput = new Date()) {
  const d = parseLocalDate(dateInput);
  return d.getDay() === 0;
}

// Calculates the exact calendar date for a milestone from start date
export function calculateExactMilestoneDate(startDateInput, months) {
  return addMonths(startDateInput, months);
}

// Universal plan tag/label helper for custom plans and standard plans
export function getPlanLabel(memberOrMem) {
  if (!memberOrMem) return 'No Plan';
  const dur = Number(memberOrMem.planDuration || memberOrMem.duration_months || memberOrMem.duration || 1);
  const pType = memberOrMem.planType;
  const rawName = String(memberOrMem.planLabel || memberOrMem.plan_name_snapshot || memberOrMem.plan_name || '').trim();

  if (pType === 'custom' || rawName.toUpperCase().includes('CUSTOM')) {
    return `${dur} Month Plan`;
  }
  if (rawName) return rawName;
  return `${dur} Month Plan`;
}

export function getPlanTag(memberOrMem) {
  return getPlanLabel(memberOrMem);
}

