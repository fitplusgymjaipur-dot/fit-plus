// Comprehensive End-to-End Verification Test Suite for Fit Plus Gym
import { normalizePhone, formatPhoneDisplay, isValidPhone, cleanPhoneForTel } from './src/lib/phone.js';
import { normalizeUsername, isValidUsername } from './src/lib/username.js';
import {
  formatDate,
  toISODateString,
  addMonths,
  getDaysRemaining,
  getMembershipStatus,
  suggestEarlyRenewalStart,
  isSunday,
  calculateExactMilestoneDate
} from './src/lib/dates.js';
import { calculateStreak } from './src/lib/streak.js';
import { generate18MonthJourney } from './src/lib/journey.js';
import { generateInvoiceNumber, formatCurrency } from './src/lib/invoice.js';
import {
  buildEnquiryWhatsAppUrl,
  buildWelcomeWhatsAppUrl,
  buildPaymentReminderWhatsAppUrl,
  buildRenewalWhatsAppUrl,
  buildInvoiceWhatsAppUrl,
  buildMemberRenewalRequestWhatsAppUrl,
  buildCategoryRenewalWhatsAppUrl,
  buildPaymentReceiptWhatsAppUrl,
  getInvoiceWebUrl,
  getOwnerWhatsApp,
  getOwnerPhone,
  getOwnerTelUrl
} from './src/lib/whatsapp.js';
import { GymStore, STANDARD_PLAN_BENEFITS } from './src/lib/storage.js';
import { AuthService } from './src/lib/auth.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`✗ FAIL: ${message}`);
    failed++;
  }
}

console.log('\n--- 1. Testing Phone Normalization ---');
assert(normalizePhone('9876543210') === '+919876543210', '10-digit phone normalized to +91');
assert(normalizePhone('+91 98765 43210') === '+919876543210', 'Spaced +91 phone normalized');
assert(normalizePhone('09876543210') === '+919876543210', 'Leading 0 phone normalized');
assert(isValidPhone('9876543210'), 'Valid phone recognized');
assert(!isValidPhone('12345'), 'Invalid short phone rejected');

console.log('\n--- 2. Testing Username Normalization ---');
assert(normalizeUsername('Rohit Kumar') === 'rohit.kumar', 'Spaces converted to dots & lowercased');
assert(normalizeUsername('  Karan_Fit!!  ') === 'karan_fit', 'Special symbols stripped');
assert(isValidUsername('rohit.kumar'), 'Valid username recognized');
assert(!isValidUsername('a'), 'Short username rejected');

console.log('\n--- 3. Testing Calendar Dates & Early Renewal Logic ---');
const aug16 = new Date('2026-08-16');
const nov16 = addMonths(aug16, 3);
assert(toISODateString(nov16) === '2026-11-16', '3 months added accurately');

// Early renewal test: current expiry in 15 days
const futureDate = new Date();
futureDate.setDate(futureDate.getDate() + 15);
const futureDateStr = toISODateString(futureDate);
const suggestedRenewal = suggestEarlyRenewalStart(futureDateStr);

const expectedDay = new Date(futureDate);
expectedDay.setDate(expectedDay.getDate() + 1);
assert(suggestedRenewal === toISODateString(expectedDay), 'Early renewal preserves remaining days and suggests day after current expiry');

console.log('\n--- 4. Testing Exact Date-Based 18-Month Journey ---');
const journey = generate18MonthJourney('2026-09-15');
assert(journey.startDate === '2026-09-15', 'Starts on exact join date (2026-09-15)');
assert(journey.months.length === 18, 'Timeline contains exactly 18 calendar months');
assert(journey.months[0].periodStartDate === '2026-09-15' && journey.months[0].periodEndDate === '2026-10-15', 'Month 1 is 15 Sep to 15 Oct');
assert(journey.months[1].periodStartDate === '2026-10-15' && journey.months[1].periodEndDate === '2026-11-15', 'Month 2 is 15 Oct to 15 Nov');
assert(journey.months[2].periodEndDate === '2026-12-15', 'Month 3 Bronze milestone ends exactly on 15 Dec 2026');
assert(journey.milestonesList[0].targetDateFormatted.includes('15 Dec 2026'), 'Bronze target date is 15 Dec 2026');
assert(journey.milestonesList[1].targetDateFormatted.includes('15 Mar 2027'), 'Silver target date is 15 Mar 2027');
assert(journey.milestonesList[2].targetDateFormatted.includes('15 Sep 2027'), 'Gold target date is 15 Sep 2027');
assert(journey.milestonesList[3].targetDateFormatted.includes('15 Mar 2028'), 'Champion target date is 15 Mar 2028');
assert(typeof journey.daysToChampion === 'number' && journey.daysToChampion > 0, `Dynamic days to Champion computed (${journey.daysToChampion} days)`);

// Test member joining today without check-in: 0 days completed, 0% progress (almost empty bar)
const todayStr = toISODateString(new Date());
const todayNoCheckInJourney = generate18MonthJourney(todayStr, []);
assert(todayNoCheckInJourney.daysCompleted === 0, 'Member joining today has 0 days completed before check-in');
assert(todayNoCheckInJourney.overallProgressPercent === 0, 'Member joining today has 0% progress (bar is empty)');
assert(todayNoCheckInJourney.daysRemaining === todayNoCheckInJourney.totalDaysIn18Months, 'Days remaining matches exact 18-month duration');

// Test member joining today WITH check-in: 1 day completed, advances progress bar
const todayCheckedInJourney = generate18MonthJourney(todayStr, [{ check_in_date: todayStr }]);
assert(todayCheckedInJourney.daysCompleted === 1, 'Check-in today advances days completed by 1');
assert(todayCheckedInJourney.overallProgressPercent > 0, 'Check-in today advances progress bar visually');
assert(todayCheckedInJourney.daysRemaining === todayCheckedInJourney.totalDaysIn18Months - 1, 'Days remaining decremented by 1 after today check-in');

// Test 3 check-ins does NOT artificially jump 3 months
const threeCheckInsJourney = generate18MonthJourney(todayStr, [
  { check_in_date: todayStr },
  { check_in_date: '2026-09-02' },
  { check_in_date: '2026-09-01' }
]);
assert(threeCheckInsJourney.months[0].status === 'current', '3 check-ins does not complete Month 1');
assert(threeCheckInsJourney.daysCompleted <= 3, '3 check-ins only counts as completed days, never 3 months');

console.log('\n--- 5. Testing Financial Calculations & Partial Payments ---');
const testMemberData = {
  fullName: 'Rohit Kumar',
  mobile: '9876500001',
  username: 'rohit.kumar',
  password: 'password123',
  planName: '3 MONTHS',
  originalAmount: 3000,
  discountAmount: 500,
  durationMonths: 3,
  startDate: toISODateString(new Date()),
  paymentStatus: 'partially_paid',
  paidAmount: 1500,
  paymentMethod: 'UPI',
  reference: 'UPI-TXN-101'
};

const memberResult = GymStore.addMember(testMemberData);
assert(memberResult.membership.original_amount === 3000, 'Original amount stored as ₹3,000');
assert(memberResult.membership.discount_amount === 500, 'Discount amount stored as ₹500');
assert(memberResult.membership.final_amount === 2500, 'Final price calculated as original - discount = ₹2,500');
assert(memberResult.membership.paid_amount === 1500, 'Paid amount recorded as ₹1,500');
assert(memberResult.membership.balance_amount === 1000, 'Balance due calculated as ₹1,000');
assert(memberResult.membership.payment_status === 'partially_paid', 'Status marked as partially_paid');
assert(memberResult.invoice.secure_token && memberResult.invoice.secure_token.startsWith('inv_'), 'Secure invoice token generated');
assert(Boolean(memberResult.profile && memberResult.member), 'Both memberResult.member and memberResult.profile are returned');

// Query Pending Payments
const pendingList = GymStore.getPendingPayments();
const rohitPending = pendingList.find(p => p.membership.id === memberResult.membership.id);
assert(Boolean(rohitPending), 'Rohit Kumar appears in Admin Pending Payments list');
assert(rohitPending.membership.balance_amount === 1000, 'Pending balance matches ₹1,000');

// Test Collecting Remaining Payment
const collectResult = GymStore.collectPayment({
  membershipId: memberResult.membership.id,
  amount: 1000,
  paymentMethod: 'Cash',
  notes: 'Collected balance at desk'
});

assert(collectResult.membership.paid_amount === 2500, 'Total paid updated to ₹2,500');
assert(collectResult.membership.balance_amount === 0, 'Remaining balance updated to ₹0');
assert(collectResult.membership.payment_status === 'paid', 'Status transitioned to paid');
assert(collectResult.isFullyPaid === true, 'Recognized as fully paid');

// Verify member disappears from pending list
const updatedPending = GymStore.getPendingPayments();
assert(!updatedPending.some(p => p.membership.id === memberResult.membership.id), 'Member disappears from pending payments once settled');

console.log('\n--- 6. Testing Attendance Check-in Day 1 Flow ---');
const checkInRes = GymStore.checkInUser(memberResult.member.id, 'rohit.kumar');
assert(checkInRes.dayNumber === 1, 'First valid check-in determined server-side as Day 1');
assert(checkInRes.attendance.day_number === 1, 'Attendance record tagged with day_number 1');

// Streak Calculation for Day 1
const userAttendance = GymStore.getUserAttendance(memberResult.member.id);
const streakAfterFirstCheckIn = calculateStreak(userAttendance);
assert(streakAfterFirstCheckIn.checkedInToday === true, 'Member marked checkedInToday: true');
assert(streakAfterFirstCheckIn.currentStreak === 1, 'Streak is 1 on Day 1');
assert(streakAfterFirstCheckIn.dayNumber === 1, 'Streak dayNumber is 1');

// Duplicate check-in protection
let duplicateCaught = false;
try {
  GymStore.checkInUser(memberResult.member.id, 'rohit.kumar');
} catch (e) {
  duplicateCaught = true;
}
assert(duplicateCaught, 'Prevents duplicate check-in on the same day');

console.log('\n--- 7. Testing Membership Plans Cleanup (No Locker Access) ---');
const allPlans = GymStore.getAllPlans();
const hasLockerAccess = allPlans.some(p => (p.features || []).some(f => f.toLowerCase().includes('locker')));
assert(!hasLockerAccess, 'No plans contain irrelevant "Locker access"');
assert(allPlans.every(p => p.features && p.features.length >= 4), 'All plans have consistent benefit structure');

// Test Add Plan
const createdPlan = GymStore.addPlan({
  name: '12 MONTHS VIP',
  amount: 8000,
  duration_months: 12,
  tag: 'VIP ANNUAL',
  description: 'Full year access.',
  features: STANDARD_PLAN_BENEFITS,
  active: true,
  featured: true
});
assert(createdPlan.id && createdPlan.name === '12 MONTHS VIP', 'New plan created successfully');

// Test Edit Plan
GymStore.updatePlan(createdPlan.id, { amount: 8500, tag: 'VIP PREMIUM' });
const updatedPlan = GymStore.getAllPlans().find(p => p.id === createdPlan.id);
assert(updatedPlan.amount === 8500 && updatedPlan.tag === 'VIP PREMIUM', 'Plan updated successfully with new pricing and tag');

// Clean up created plan
GymStore.deletePlan(createdPlan.id);
assert(!GymStore.getAllPlans().some(p => p.id === createdPlan.id), 'Plan deleted successfully');

console.log('\n--- 8. Testing Dynamic WhatsApp Messages ---');
const welcomeUrl = buildWelcomeWhatsAppUrl({
  memberName: 'Rohit Kumar',
  memberMobile: '+919876543210',
  planName: '3 MONTHS',
  durationMonths: 3,
  startDate: '2026-09-15',
  endDate: '2026-12-15',
  originalAmount: 3000,
  discountAmount: 500,
  finalAmount: 2500,
  paidAmount: 1500,
  balanceAmount: 1000,
  invoiceIdOrToken: memberResult.invoice.secure_token
});

assert(welcomeUrl.includes('Original%20Amount%3A%0A%E2%82%B93%2C000'), 'Original amount ₹3,000 formatted in message');
assert(welcomeUrl.includes('Discount%3A%0A%E2%82%B9500'), 'Discount ₹500 formatted in message');
assert(welcomeUrl.includes('Final%20Amount%3A%0A%E2%82%B92%2C500'), 'Final amount ₹2,500 formatted in message');
assert(welcomeUrl.includes('Paid%3A%0A%E2%82%B91%2C500'), 'Paid amount ₹1,500 formatted in message');
assert(welcomeUrl.includes('Balance%3A%0A%E2%82%B91%2C000'), 'Balance ₹1,000 formatted in message');
assert(welcomeUrl.includes('invoice%3Fid%3D'), 'Dynamic web invoice URL included in WhatsApp message');

console.log('\n--- 9. Testing Member Renewal Request to Gym Owner ---');
const renewalReqUrl = buildMemberRenewalRequestWhatsAppUrl({ username: 'rohit.kumar' });
assert(renewalReqUrl.includes(getOwnerWhatsApp()), 'Member renewal request opens to configured Gym Owner WhatsApp number');
assert(renewalReqUrl.includes('rohit.kumar'), 'Member renewal request includes username');
assert(renewalReqUrl.includes('expiring%20soon'), 'Member renewal request includes expiring soon text');
assert(renewalReqUrl.includes('renew%20my%20gym%20membership'), 'Member renewal request includes polite request');

console.log('\n--- 10. Testing Category-Specific Renewal WhatsApp Messages ---');
const wa3Days = buildCategoryRenewalWhatsAppUrl({
  username: 'rohit.kumar',
  memberMobile: '+919876543210',
  category: '3DAYS',
  daysRemaining: 3
});
assert(wa3Days.includes('expiring%20soon%20in%203%20days'), '3-Day renewal reminder template matches');

const wa7Days = buildCategoryRenewalWhatsAppUrl({
  username: 'rohit.kumar',
  memberMobile: '+919876543210',
  category: '7DAYS',
  daysRemaining: 7
});
assert(wa7Days.includes('expires%20in%207%20days'), '7-Day renewal reminder template matches');

const waToday = buildCategoryRenewalWhatsAppUrl({
  username: 'rohit.kumar',
  memberMobile: '+919876543210',
  category: 'TODAY',
  daysRemaining: 0
});
assert(waToday.includes('expires%20today'), 'Today renewal reminder template matches');

const waExpired = buildCategoryRenewalWhatsAppUrl({
  username: 'rohit.kumar',
  memberMobile: '+919876543210',
  category: 'EXPIRED',
  daysRemaining: -2
});
assert(waExpired.includes('has%20expired'), 'Expired renewal reminder template matches');

console.log('\n--- 11. Testing Admin Renewal Flow & History Preservation ---');
const renewResult = GymStore.renewMembership({
  userId: memberResult.member.id,
  planName: '6 MONTHS',
  originalAmount: 5500,
  discountAmount: 500,
  durationMonths: 6,
  startDate: suggestEarlyRenewalStart(memberResult.membership.end_date),
  paymentStatus: 'paid',
  paymentMethod: 'UPI',
  notes: 'Renewed via test'
});

const allUserMems = GymStore.getUserMemberships(memberResult.member.id);
assert(allUserMems.length >= 2, 'Previous membership history preserved');
const priorMem = allUserMems.find(m => m.id === memberResult.membership.id);
assert(priorMem && priorMem.status === 'renewed', 'Prior active membership transitioned to status "renewed"');
assert(renewResult.membership.status === 'active', 'New membership created as "active"');
assert(renewResult.invoice.invoice_number.startsWith('FP-'), 'New invoice generated with standardized sequence FP-YYYY-XXXXXX');

console.log('\n--- 12. Testing Clickable Protected Invoice URL ---');
const clickableUrl = getInvoiceWebUrl(renewResult.invoice.secure_token);
assert(clickableUrl.startsWith('http://') || clickableUrl.startsWith('https://'), 'Generated invoice URL is valid and absolute');
assert(clickableUrl.includes('/invoice?id='), 'Generated invoice URL points to verified invoice route');
assert(clickableUrl.includes(renewResult.invoice.secure_token), 'Generated invoice URL contains secure unguessable token');

console.log('\n--- 13. Testing Member Website Notifications System ---');
const memberNotifs = GymStore.getUserNotifications(memberResult.member.id);
assert(memberNotifs.length >= 2, 'Member notifications recorded on welcome and renewal');
assert(memberNotifs.some(n => n.type === 'welcome'), 'Welcome notification recorded in member portal');
assert(memberNotifs.some(n => n.type === 'renewal_confirmation'), 'Renewal notification recorded in member portal');

const manualNotif = GymStore.addNotification({
  userId: memberResult.member.id,
  type: 'expiry',
  title: 'Test Expiry Warning',
  message: 'Your membership is expiring soon.'
});
assert(GymStore.getUserNotifications(memberResult.member.id).some(n => n.id === manualNotif.id), 'Manual notification successfully delivered to member portal');
GymStore.dismissNotification(manualNotif.id);
assert(!GymStore.getUserNotifications(memberResult.member.id).some(n => n.id === manualNotif.id), 'Notification dismissed cleanly');

console.log('\n--- 14. Testing Payment Receipt WhatsApp Builder ---');
const receiptUrl = buildPaymentReceiptWhatsAppUrl({
  memberName: 'Rohit Kumar',
  memberMobile: '+919876543210',
  planName: '3 MONTHS',
  amountCollected: 1000,
  totalPaid: 2500,
  balanceAmount: 0,
  paymentMethod: 'UPI',
  receiptDate: '2026-09-15',
  invoiceIdOrToken: renewResult.invoice.secure_token
});
assert(receiptUrl.includes('Payment%20Received%3A%0A%E2%82%B91%2C000'), 'Amount collected formatted in receipt');
assert(receiptUrl.includes('Total%20Paid%20to%20Date%3A%0A%E2%82%B92%2C500'), 'Total paid formatted in receipt');
assert(receiptUrl.includes('Remaining%20Balance%3A%0A%E2%82%B90'), 'Zero balance formatted in receipt');
assert(receiptUrl.includes('invoice%3Fid%3D'), 'Clickable invoice URL included in receipt');

console.log('\n--- 15. Testing Champion Countdown Calculation ---');
const sampleStartDate = '2026-09-01';
const sampleJourney = generate18MonthJourney(sampleStartDate, []);
const calcChampDate = addMonths(new Date(sampleStartDate), 18);
calcChampDate.setHours(0, 0, 0, 0);
const nowDay = new Date();
nowDay.setHours(0, 0, 0, 0);
const expectedDaysToChamp = Math.max(0, Math.ceil((calcChampDate.getTime() - nowDay.getTime()) / (1000 * 60 * 60 * 24)));
assert(sampleJourney.daysToChampion === expectedDaysToChamp, `Champion countdown matches exact calendar days remaining (${expectedDaysToChamp} days left)`);

console.log('\n--- 16. Testing Champion Countdown vs Membership Duration Isolation ---');
// Member joined on 2026-09-03
const memberJoinDate = '2026-09-03';
const memberJourney = generate18MonthJourney(memberJoinDate, []);
// Say member bought a 1-month plan expiring in 30 days
const oneMonthRemaining = 30;
assert(memberJourney.daysToChampion > 500, `Champion countdown is full 18-month duration (~547 days), NOT 30 days (${memberJourney.daysToChampion} days left)`);
assert(memberJourney.daysToChampion !== oneMonthRemaining, 'Champion countdown is completely decoupled from 1-month membership days');

// Say member renewed with a 3-month plan expiring in 90 days
const threeMonthRemaining = 90;
assert(memberJourney.daysToChampion !== threeMonthRemaining, 'Champion countdown is completely decoupled from 3-month membership days');

// Live Check-in Advancement: Before check-in vs After check-in
const beforeJourney = generate18MonthJourney(memberJoinDate, []);
const afterJourney = generate18MonthJourney(memberJoinDate, [{ check_in_date: toISODateString(new Date()) }]);
assert(afterJourney.daysCompleted === beforeJourney.daysCompleted + 1, 'Days completed advances immediately by 1 after check-in');
assert(afterJourney.daysToChampion === beforeJourney.daysToChampion - 1, 'Days to Champion decrements immediately by 1 after check-in');
assert(afterJourney.overallProgressPercent > beforeJourney.overallProgressPercent, 'Progress percent increases immediately after check-in');

console.log('\n--- 17. Testing Member Splash Announcement System & Security Isolation ---');
const memberAId = memberResult.member.id;
const memberBId = 'user-test-isolation-b';

const splashMsg = GymStore.sendMemberSplashMessage({
  userId: memberAId,
  type: 'owner_message',
  title: 'Message from Fit Plus Gym',
  message: 'Hi Rohit, this is Fit Plus Gym. Keep crushing your fitness goals!'
});

assert(splashMsg && splashMsg.id && typeof splashMsg.id === 'string', 'Splash message created with unique ID');
assert(splashMsg.user_id === memberAId, 'Splash message recipient matches Member A');

const activeSplashA = GymStore.getActiveMemberSplash(memberAId);
assert(activeSplashA && activeSplashA.id === splashMsg.id, 'Member A receives their active splash announcement');
assert(activeSplashA.title === 'Message from Fit Plus Gym', 'Splash announcement contains correct title');

// Security check: Member B must never receive Member A's splash!
const activeSplashB = GymStore.getActiveMemberSplash(memberBId);
assert(activeSplashB === null, 'Security verified: Member B cannot see Member A splash announcement');

// Dismissal check
GymStore.dismissMemberSplash(splashMsg.id, memberAId);
const dismissedSplashA = GymStore.getActiveMemberSplash(memberAId);
assert(dismissedSplashA === null, 'Splash dismissed cleanly after member closes or timer expires');

console.log('\n--- 18. Testing WhatsApp Recipient Routing Isolation ---');
// Member communication MUST go to Member's mobile
const memberCommUrl = buildPaymentReminderWhatsAppUrl({
  memberName: 'Rohit Kumar',
  memberMobile: '+919876543210',
  planName: '3 MONTHS',
  finalAmount: 2500,
  paidAmount: 1500,
  balanceAmount: 1000
});
assert(memberCommUrl.includes('wa.me/919876543210'), 'Member communication addressed strictly to member mobile');

// Member renewal request MUST go to Gym Owner's mobile
const memberRenewalReqUrl = buildMemberRenewalRequestWhatsAppUrl({
  username: 'rohit.kumar'
});
assert(memberRenewalReqUrl.includes(`wa.me/${getOwnerWhatsApp()}`), 'Member renewal request addressed strictly to Gym Owner WhatsApp');
assert(!memberRenewalReqUrl.includes('919876543210'), 'Member renewal request is never routed to member mobile');

console.log('\n--- 19. Testing Two-Box Operating Hours & Sunday Status ---');
const { formatTime24to12, getTodayOperatingHours, DEFAULT_WEEKLY_HOURS } = await import('./src/lib/storage.js');

// 19.1 Time formatting 24h to 12h
assert(formatTime24to12('06:00') === '6:00 AM', '06:00 formatted to 6:00 AM');
assert(formatTime24to12('11:00') === '11:00 AM', '11:00 formatted to 11:00 AM');
assert(formatTime24to12('17:00') === '5:00 PM', '17:00 formatted to 5:00 PM');
assert(formatTime24to12('22:30') === '10:30 PM', '22:30 formatted to 10:30 PM');

// 19.2 Weekday operating hours resolution
const testWeekdaySettings = {
  sunday_status: 'closed',
  weekly_hours: {
    ...DEFAULT_WEEKLY_HOURS,
    monday: {
      closed: false,
      morning: { start: '06:00', end: '11:00' },
      evening: { start: '17:30', end: '22:00' }
    }
  }
};
// Test Sunday closed resolution
const testSundaySettings = {
  sunday_status: 'closed',
  weekly_hours: {
    ...DEFAULT_WEEKLY_HOURS,
    sunday: {
      closed: true,
      morning: { start: '06:00', end: '10:00' },
      evening: { start: '17:00', end: '21:00' }
    }
  }
};

const hoursNow = GymStore.getTodayOperatingHours();
assert(typeof hoursNow.dayKey === 'string', 'Resolved current day key in Indian Standard Time');
assert(typeof hoursNow.isClosed === 'boolean', 'Resolved current open/closed boolean');
if (hoursNow.isClosed) {
  assert(hoursNow.statusText.includes('CLOSED') || hoursNow.statusText.includes('HOLIDAY'), 'Closed day returns Closed/Holiday status');
} else {
  assert(hoursNow.morningText.length > 0 && hoursNow.eveningText.length > 0, 'Open day returns morning and evening time strings');
}

console.log('\n--- 20. Testing Plan Display Ordering & Tag Integrity ---');
// Add test plans with specific display orders
const planLow = GymStore.addPlan({
  name: 'STARTER PASS',
  amount: 800,
  duration_months: 1,
  display_order: 1,
  tag: 'Best for everyday athletes'
});

const planHigh = GymStore.addPlan({
  name: 'ANNUAL ELITE',
  amount: 9000,
  duration_months: 12,
  display_order: 9,
  tag: 'Best for everyday athletes'
});

const allSortedPlans = GymStore.getAllPlans();
const starterIdx = allSortedPlans.findIndex(p => p.id === planLow.id);
const eliteIdx = allSortedPlans.findIndex(p => p.id === planHigh.id);
assert(starterIdx < eliteIdx, 'Plans correctly ordered by display_order (lower order first)');
assert(planLow.tag.toUpperCase() === 'BEST FOR EVERYDAY ATHLETES', 'Plan contains exact correct tag without typo');

console.log('\n--- 21. Testing Dynamic Homepage Sections CMS (CRUD + Ordering) ---');
// Create custom sections
const sectionA = GymStore.addHomepageSection({
  title: 'Olympic Lifting Platform',
  subtitle: 'Calibrated Competition Plates',
  badge: 'NEW FACILITY',
  content: 'Experience heavy iron training on our competition platform.',
  secondary_text: 'Open to all active tiers',
  button_text: 'View Details',
  button_url: '#memberships',
  display_order: 2,
  is_active: true
});

assert(sectionA && sectionA.id, 'Custom section created with unique ID');
let activeSections = GymStore.getHomepageSections();
assert(activeSections.some(s => s.id === sectionA.id), 'Active section retrieved in public list');

// Update section
GymStore.updateHomepageSection(sectionA.id, {
  title: 'Olympic Lifting Sanctuary',
  display_order: 4
});
const updatedSec = GymStore.getAllHomepageSections().find(s => s.id === sectionA.id);
assert(updatedSec.title === 'Olympic Lifting Sanctuary', 'Section title updated successfully');
assert(updatedSec.display_order === 4, 'Section display_order updated to 4');

// Deactivate section
GymStore.updateHomepageSection(sectionA.id, { is_active: false });
activeSections = GymStore.getHomepageSections();
assert(!activeSections.some(s => s.id === sectionA.id), 'Deactivated section hidden from public list');

// Delete section
GymStore.deleteHomepageSection(sectionA.id);
const remainingSections = GymStore.getAllHomepageSections();
assert(!remainingSections.some(s => s.id === sectionA.id), 'Section deleted successfully from store');

console.log('\n--- 22. Testing Public & Member Splash Configuration ---');
const updatedSettings = GymStore.updateSettings({
  gym_name: 'Fit Plus Gym',
  owner_name: 'Raj Bhaiya',
  currency: '₹',
  homepage_splash: {
    active: true,
    headline: 'Transform in 2026',
    subtitle: 'Limited new year enrollment',
    button_text: 'Claim Pass',
    button_url: '#memberships',
    duration: 7
  },
  member_splash: {
    active: true,
    headline: 'Floor 2 Lifting Zone',
    subtitle: 'Olympic bars now available',
    duration: 7
  }
});
assert(updatedSettings.owner_name === 'Raj Bhaiya', 'Owner name persisted');
assert(updatedSettings.currency === '₹', 'Currency persisted');
assert(updatedSettings.homepage_splash.active === true, 'Public splash active state persisted');
assert(updatedSettings.homepage_splash.duration === 7, 'Public splash duration set to 7 seconds');
assert(updatedSettings.member_splash.active === true, 'Member splash active state persisted');

console.log('\n--- 23. Testing Global Contact Centralization & Normalization ---');
assert(cleanPhoneForTel('+91 92576 88282') === '+919257688282', 'cleanPhoneForTel strips spaces and formats +91 E.164');
assert(cleanPhoneForTel('9257688282') === '+919257688282', 'cleanPhoneForTel handles 10 digits without prefix');
assert(cleanPhoneForTel('+91-92576-88282') === '+919257688282', 'cleanPhoneForTel strips dashes');
assert(cleanPhoneForTel('tel:+919257688282') === '+919257688282', 'cleanPhoneForTel strips tel: scheme');

// Test dynamic resolution from settings
const currentOwnerPhone = getOwnerPhone();
assert(typeof currentOwnerPhone === 'string' && currentOwnerPhone.length > 0, 'getOwnerPhone returns configured phone string');
const currentTelUrl = getOwnerTelUrl();
assert(currentTelUrl.startsWith('tel:+91'), 'getOwnerTelUrl returns valid tel: link with +91 country code');

// Test dynamic updates when admin changes phone settings
GymStore.updateSettings({
  phone: '+91 98888 77777',
  whatsapp: '919888877777'
});
assert(getOwnerPhone() === '+91 98888 77777', 'getOwnerPhone dynamically returns newly updated admin phone');
assert(getOwnerTelUrl() === 'tel:+919888877777', 'getOwnerTelUrl dynamically updates to tel:+919888877777');
assert(getOwnerWhatsApp() === '919888877777', 'getOwnerWhatsApp dynamically returns newly updated admin whatsapp');

// Revert to standard Fit Plus production number
GymStore.updateSettings({
  phone: '+91 92576 88282',
  whatsapp: '919257688282'
});
assert(getOwnerPhone() === '+91 92576 88282', 'getOwnerPhone reverted to production number');
assert(getOwnerTelUrl() === 'tel:+919257688282', 'getOwnerTelUrl reverted to production tel: link');
assert(getOwnerWhatsApp() === '919257688282', 'getOwnerWhatsApp reverted to production WhatsApp');

console.log('\n--- 24. Testing Async Thenable Action Stability ---');
const asyncSettingsPromise = GymStore.updateSettings({ gym_name: 'Fit Plus Gym' });
assert(typeof asyncSettingsPromise.then === 'function', 'GymStore.updateSettings returns a thenable promise');
const resolvedSettings = await asyncSettingsPromise;
assert(resolvedSettings.gym_name === 'Fit Plus Gym', 'GymStore.updateSettings resolves with updated settings');

const asyncPlan = GymStore.addPlan({
  name: 'ASYNC TEST PASS',
  amount: 1200,
  duration_months: 1,
  tag: 'Best for everyday athletes'
});
assert(typeof asyncPlan.then === 'function', 'GymStore.addPlan returns a thenable promise');
const resolvedPlan = await asyncPlan;
assert(resolvedPlan && resolvedPlan.name === 'ASYNC TEST PASS', 'GymStore.addPlan resolves with created plan');

const asyncUpdatePlan = GymStore.updatePlan(resolvedPlan.id, { amount: 1500 });
assert(typeof asyncUpdatePlan.then === 'function', 'GymStore.updatePlan returns a thenable promise');
const resolvedUpdatedPlan = await asyncUpdatePlan;
assert(resolvedUpdatedPlan.amount === 1500, 'GymStore.updatePlan resolves with updated plan');

const asyncDeletePlan = GymStore.deletePlan(resolvedPlan.id);
assert(typeof asyncDeletePlan.then === 'function', 'GymStore.deletePlan returns a thenable promise');
const resolvedDelete = await asyncDeletePlan;
assert(resolvedDelete && resolvedDelete.success === true, 'GymStore.deletePlan resolves with success true');

console.log('\n--- 25. Testing Profile Photo & Avatar Persistence ---');
const currentPlans = GymStore.getPlans();
const testMemberWithPhoto = GymStore.addMember({
  full_name: 'Photo Test User',
  mobile: '9888899999',
  plan_id: currentPlans[0].id,
  original_amount: 1500,
  final_amount: 1500,
  paid_amount: 1500,
  payment_method: 'Cash',
  avatar_url: 'https://dgvkmxhumftguqenowsu.supabase.co/storage/v1/object/public/gym-assets/member-avatars/test-123.jpg'
});
assert(testMemberWithPhoto.profile.avatar_url === 'https://dgvkmxhumftguqenowsu.supabase.co/storage/v1/object/public/gym-assets/member-avatars/test-123.jpg', 'GymStore.addMember persists avatar_url in profile');

const photoUpdatePromise = GymStore.updateMemberProfile(testMemberWithPhoto.profile.id, {
  avatar_url: 'https://dgvkmxhumftguqenowsu.supabase.co/storage/v1/object/public/gym-assets/member-avatars/test-updated.jpg'
});
assert(typeof photoUpdatePromise.then === 'function', 'GymStore.updateMemberProfile returns a thenable promise');
const resolvedPhotoUpdate = await photoUpdatePromise;
assert(resolvedPhotoUpdate.avatar_url === 'https://dgvkmxhumftguqenowsu.supabase.co/storage/v1/object/public/gym-assets/member-avatars/test-updated.jpg', 'GymStore.updateMemberProfile updates profile avatar_url in store');
const reloadedProfile = GymStore.findProfileById(testMemberWithPhoto.profile.id);
assert(reloadedProfile.avatar_url === 'https://dgvkmxhumftguqenowsu.supabase.co/storage/v1/object/public/gym-assets/member-avatars/test-updated.jpg', 'findProfileById returns freshly updated avatar_url');

console.log('\n--- 26. Testing makeSyncPromise & Await Resolution (No Deadlocks) ---');
const asyncCreatedMember = await GymStore.addMember({
  fullName: 'Async Deadlock Test User',
  mobile: '9876500000',
  username: 'asyncdeadlocktest',
  planName: currentPlans[0].name,
  originalAmount: 1500,
  finalAmount: 1500,
  paidAmount: 1500,
  durationMonths: 1
});
assert(asyncCreatedMember && asyncCreatedMember.member, 'await GymStore.addMember resolves cleanly to member object');
assert(typeof asyncCreatedMember.then === 'undefined', 'Resolved addMember object is a clean POJO with no .then method (no recursive deadlock)');
assert(asyncCreatedMember.member.username === 'asyncdeadlocktest', 'Member record accessible directly on awaited result');

const asyncCheckIn = await GymStore.checkInUser(asyncCreatedMember.member.id, 'asyncdeadlocktest');
assert(asyncCheckIn && asyncCheckIn.attendance, 'await GymStore.checkInUser resolves cleanly to attendance object');
assert(typeof asyncCheckIn.then === 'undefined', 'Resolved checkInUser object has no .then method');
assert(asyncCheckIn.dayNumber === 1, 'Day number accessible on awaited checkIn result');

const asyncRenewal = await GymStore.renewMembership({
  userId: asyncCreatedMember.member.id,
  planName: currentPlans[0].name,
  originalAmount: 1500,
  durationMonths: 1,
  paymentStatus: 'pending',
  paidAmount: 0
});
assert(asyncRenewal && asyncRenewal.membership, 'await GymStore.renewMembership resolves cleanly');
assert(typeof asyncRenewal.then === 'undefined', 'Resolved renewMembership object has no .then method');

const asyncPayment = await GymStore.collectPayment({
  membershipId: asyncRenewal.membership.id,
  amount: 500,
  paymentMethod: 'Cash'
});
assert(asyncPayment && asyncPayment.payment, 'await GymStore.collectPayment resolves cleanly');
assert(typeof asyncPayment.then === 'undefined', 'Resolved collectPayment object has no .then method');

console.log(`\n================================`);
console.log(`SUMMARY: ${passed} passed, ${failed} failed.`);
console.log(`================================\n`);

if (failed > 0) {
  process.exit(1);
}
