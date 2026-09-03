// Comprehensive End-to-End Verification Test Suite for Fit Plus Gym
import { normalizePhone, formatPhoneDisplay, isValidPhone } from './src/lib/phone.js';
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
  getInvoiceWebUrl
} from './src/lib/whatsapp.js';
import { GymStore } from './src/lib/storage.js';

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
assert(normalizeUsername('Sumit Sharma') === 'sumit.sharma', 'Spaces converted to dots & lowercased');
assert(normalizeUsername('  Karan_Fit!!  ') === 'karan_fit', 'Special symbols stripped');
assert(isValidUsername('sumit.sharma'), 'Valid username recognized');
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

console.log('\n--- 5. Testing Financial Calculations & Partial Payments ---');
// Test Member with Partial Payment
const testMemberData = {
  fullName: 'Sumit Sharma',
  mobile: '9876500001',
  username: 'sumit.sharma',
  password: 'password123',
  planName: '3 MONTHS',
  originalAmount: 3000,
  discountAmount: 500,
  durationMonths: 3,
  startDate: '2026-09-15',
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

// Query Pending Payments
const pendingList = GymStore.getPendingPayments();
const sumitPending = pendingList.find(p => p.membership.id === memberResult.membership.id);
assert(Boolean(sumitPending), 'Sumit Sharma appears in Admin Pending Payments list');
assert(sumitPending.membership.balance_amount === 1000, 'Pending balance matches ₹1,000');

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

console.log('\n--- 6. Testing Validation Rules ---');
let discountErrorCaught = false;
try {
  GymStore.addMember({
    fullName: 'Invalid Disc',
    mobile: '9876500002',
    username: 'invalid.disc',
    planName: '1 MONTH',
    originalAmount: 1000,
    discountAmount: 1500, // Invalid discount > original
    durationMonths: 1
  });
} catch (e) {
  discountErrorCaught = true;
}
assert(discountErrorCaught, 'Rejects discount greater than original price');

let overpaymentErrorCaught = false;
try {
  GymStore.addMember({
    fullName: 'Over Paid',
    mobile: '9876500003',
    username: 'over.paid',
    planName: '1 MONTH',
    originalAmount: 1000,
    discountAmount: 200, // final = 800
    paidAmount: 900,     // Invalid paid > final
    paymentStatus: 'partially_paid',
    durationMonths: 1
  });
} catch (e) {
  overpaymentErrorCaught = true;
}
assert(overpaymentErrorCaught, 'Rejects paid amount greater than final price');

console.log('\n--- 7. Testing Upgraded Dynamic WhatsApp Messages ---');
const welcomeUrl = buildWelcomeWhatsAppUrl({
  memberName: 'Sumit Sharma',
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

const reminderUrl = buildPaymentReminderWhatsAppUrl({
  memberName: 'Sumit Sharma',
  memberMobile: '+919876543210',
  planName: '3 MONTHS',
  finalAmount: 2500,
  paidAmount: 1500,
  balanceAmount: 1000,
  invoiceIdOrToken: memberResult.invoice.secure_token
});

assert(reminderUrl.includes('Remaining%3A%0A%E2%82%B91%2C000'), 'Payment reminder contains remaining balance');
assert(reminderUrl.includes('invoice%3Fid%3D'), 'Payment reminder contains invoice URL');

console.log(`\n================================`);
console.log(`SUMMARY: ${passed} passed, ${failed} failed.`);
console.log(`================================\n`);

if (failed > 0) {
  process.exit(1);
}
