import { formatDate } from './dates.js';
import { cleanPhoneForWhatsApp, cleanPhoneForTel } from './phone.js';
export { cleanPhoneForWhatsApp, cleanPhoneForTel };
import { formatCurrency } from './invoice.js';
import { GymStore } from './storage.js';
import {
  GYM_NAME,
  GYM_NAME_FULL,
  GYM_PHONE,
  GYM_WHATSAPP,
  GYM_DOMAIN,
} from '../config/gym.config.js';

const DEFAULT_OWNER_WHATSAPP = GYM_WHATSAPP;
const DEFAULT_OWNER_PHONE = GYM_PHONE;

export function getOwnerWhatsApp() {
  const storeSettings = typeof GymStore !== 'undefined' && GymStore?.getSettings ? GymStore.getSettings() : null;
  if (storeSettings?.whatsapp) {
    return cleanPhoneForWhatsApp(storeSettings.whatsapp);
  }
  return DEFAULT_OWNER_WHATSAPP;
}

export function getOwnerPhone() {
  const storeSettings = typeof GymStore !== 'undefined' && GymStore?.getSettings ? GymStore.getSettings() : null;
  if (storeSettings?.phone) {
    return storeSettings.phone;
  }
  return DEFAULT_OWNER_PHONE;
}

export function getOwnerTelUrl() {
  return `tel:${cleanPhoneForTel(getOwnerPhone())}`;
}

export function getInvoiceWebUrl(invoiceIdOrToken) {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/invoice?id=${encodeURIComponent(invoiceIdOrToken)}`;
  }
  return `https://${GYM_DOMAIN}/invoice?id=${encodeURIComponent(invoiceIdOrToken)}`;
}

/**
 * 1. Public Membership Enquiry
 */
export function buildEnquiryWhatsAppUrl({ name, mobile, planName, amount }) {
  const text = `Hi ${GYM_NAME},
I am interested in the ${planName} Membership.
Name: ${name}
Mobile: ${mobile}
Plan: ${planName}
Amount: ${amount}
I would like to know the next steps.`;

  return `https://wa.me/${getOwnerWhatsApp()}?text=${encodeURIComponent(text)}`;
}

/**
 * 2. Complete Membership / Welcome WhatsApp (Sent to Member)
 * Includes: Plan, Duration, Start Date, Expiry Date, Original Amount, Discount, Final Amount, Paid, Balance, Invoice URL, Gym Name.
 */
export function buildWelcomeWhatsAppUrl({
  memberName,
  memberMobile,
  planName,
  durationMonths,
  startDate,
  endDate,
  originalAmount,
  discountAmount = 0,
  finalAmount,
  paidAmount,
  balanceAmount = 0,
  invoiceIdOrToken,
  username,
  password
}) {
  const cleanPhone = cleanPhoneForWhatsApp(memberMobile);
  const invoiceUrl = getInvoiceWebUrl(invoiceIdOrToken);
  const loginUrl = (typeof window !== 'undefined' && window.location?.origin)
    ? `${window.location.origin}/login`
    : (GYM_DOMAIN ? `https://${GYM_DOMAIN}/login` : '');
  const loginBlock = username
    ? `

Member Portal Login:
Username: ${username}${password ? `
Password: ${password}` : ''}${loginUrl ? `
Login here: ${loginUrl}` : ''}`
    : '';

  const origFormatted = formatCurrency(originalAmount || finalAmount);
  const discFormatted = formatCurrency(discountAmount || 0);
  const finalFormatted = formatCurrency(finalAmount);
  const paidFormatted = formatCurrency(paidAmount ?? finalAmount);
  const balFormatted = formatCurrency(balanceAmount || 0);

  const durationText = durationMonths ? `${durationMonths} Month${durationMonths > 1 ? 's' : ''}` : 'Standard';

  const text = `Hello ${memberName},

Your ${planName} membership at ${GYM_NAME_FULL} has been successfully added.

Membership:
${planName} (${durationText})

Start Date:
${formatDate(startDate)}

Expiry Date:
${formatDate(endDate)}

Original Amount:
${origFormatted}

Discount:
${discFormatted}

Final Amount:
${finalFormatted}

Paid:
${paidFormatted}

Balance:
${balFormatted}

Please find your invoice here:
${invoiceUrl}${loginBlock}

Thank you,
${GYM_NAME_FULL}`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * 3. Payment Reminder WhatsApp (For Pending Balance)
 */
export function buildPaymentReminderWhatsAppUrl({
  memberName,
  memberMobile,
  planName,
  finalAmount,
  paidAmount,
  balanceAmount,
  startDate,
  endDate,
  invoiceIdOrToken
}) {
  const cleanPhone = cleanPhoneForWhatsApp(memberMobile);
  const invoiceUrl = invoiceIdOrToken ? getInvoiceWebUrl(invoiceIdOrToken) : null;

  const finalFormatted = formatCurrency(finalAmount);
  const paidFormatted = formatCurrency(paidAmount);
  const balFormatted = formatCurrency(balanceAmount);

  let text = `Hi ${memberName},

This is a reminder regarding your ${GYM_NAME} membership.

Membership:
${planName}`;

  if (startDate && endDate) {
    text += `\nValid Period:\n${formatDate(startDate)} to ${formatDate(endDate)}`;
  }

  text += `\n\nTotal Amount:
${finalFormatted}

Paid:
${paidFormatted}

Remaining Balance:
${balFormatted}`;

  if (invoiceUrl) {
    text += `\n\nPlease find your invoice here:\n${invoiceUrl}`;
  }

  text += `\n\nPlease complete the remaining payment when convenient.

Thank you,
${GYM_NAME_FULL}`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * 4. Renewal WhatsApp Reminder (Sent to Member nearing expiry)
 */
export function buildRenewalWhatsAppUrl({
  memberName,
  memberMobile,
  planName,
  finalAmount,
  expiryDate,
  invoiceIdOrToken,
  isExpired = false
}) {
  const cleanPhone = cleanPhoneForWhatsApp(memberMobile);
  const invoiceUrl = invoiceIdOrToken ? getInvoiceWebUrl(invoiceIdOrToken) : null;

  const statusLine = isExpired
    ? `Your ${GYM_NAME} membership expired on ${formatDate(expiryDate)}.`
    : `Your ${GYM_NAME} membership is expiring on ${formatDate(expiryDate)}.`;

  let text = `Hi ${memberName},

${statusLine}

Renewal Plan: ${planName}
Renewal Amount: ${formatCurrency(finalAmount)}

Renew your membership to continue your fitness journey uninterrupted.`;

  if (invoiceUrl) {
    text += `\n\nPrevious Invoice: ${invoiceUrl}`;
  }

  text += `\n\nContact ${GYM_NAME} to renew.

Thank you,
${GYM_NAME_FULL}`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * 5. Official Invoice WhatsApp Notification
 */
export function buildInvoiceWhatsAppUrl({
  memberName,
  memberMobile,
  planName,
  originalAmount,
  discountAmount = 0,
  finalAmount,
  paidAmount,
  balanceAmount = 0,
  startDate,
  endDate,
  invoiceNumber,
  invoiceIdOrToken
}) {
  const cleanPhone = cleanPhoneForWhatsApp(memberMobile);
  const invoiceUrl = getInvoiceWebUrl(invoiceIdOrToken || invoiceNumber);

  const text = `Hello ${memberName},

Your ${GYM_NAME} membership invoice has been generated.

Invoice No:
${invoiceNumber}

Membership:
${planName}

Valid Period:
${formatDate(startDate)} to ${formatDate(endDate)}

Original Amount:
${formatCurrency(originalAmount || finalAmount)}

Discount:
${formatCurrency(discountAmount || 0)}

Final Amount:
${formatCurrency(finalAmount)}

Paid:
${formatCurrency(paidAmount ?? finalAmount)}

Balance Due:
${formatCurrency(balanceAmount || 0)}

View your official invoice document:
${invoiceUrl}

Thank you for training with ${GYM_NAME_FULL}.`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * 6. Member Renewal Request (Sent by Member TO Gym Owner WhatsApp)
 * When member clicks "RENEW MEMBERSHIP", opens WhatsApp addressed to the GYM OWNER only.
 */
export function buildMemberRenewalRequestWhatsAppUrl({ name, username, customMessage }) {
  const memberName = name || username || 'Member';
  const defaultText = `Hi, I want to renew my Fit Plus Gym membership. Name: ${memberName}, Username: ${username}`;
  const text = customMessage || defaultText;
  return `https://wa.me/${getOwnerWhatsApp()}?text=${encodeURIComponent(text)}`;
}

/**
 * 7. Category-Specific Renewal Reminders (Sent by Admin TO Member)
 * Distinct messages for TODAY, 3 DAYS, 7 DAYS, and EXPIRED.
 */
export function buildCategoryRenewalWhatsAppUrl({
  username,
  memberMobile,
  category,
  daysRemaining
}) {
  const cleanPhone = cleanPhoneForWhatsApp(memberMobile);
  const cat = (category || '').toUpperCase();
  let msg = '';

  if (cat === 'TODAY' || daysRemaining === 0) {
    msg = `Hey ${username}, your ${GYM_NAME} membership expires today. Please renew to continue your fitness journey.`;
  } else if (cat === '3DAYS' || (daysRemaining > 0 && daysRemaining <= 3)) {
    msg = `Hey ${username}, your ${GYM_NAME} membership is expiring soon in 3 days. Renew it to continue your fitness journey and progress.`;
  } else if (cat === '7DAYS' || (daysRemaining > 3 && daysRemaining <= 7)) {
    msg = `Hey ${username}, your ${GYM_NAME} membership expires in 7 days. Renew it to continue your ${GYM_NAME} journey.`;
  } else {
    msg = `Hey ${username}, your ${GYM_NAME} membership has expired. Renew your membership to continue your ${GYM_NAME} journey.`;
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
}

/**
 * 8. Payment Receipt WhatsApp (Sent to Member after payment collected)
 */
export function buildPaymentReceiptWhatsAppUrl({
  memberName,
  memberMobile,
  planName,
  amountCollected,
  totalPaid,
  balanceAmount,
  paymentMethod,
  receiptDate,
  invoiceIdOrToken
}) {
  const cleanPhone = cleanPhoneForWhatsApp(memberMobile);
  const invoiceUrl = invoiceIdOrToken ? getInvoiceWebUrl(invoiceIdOrToken) : null;

  let text = `Hello ${memberName},

Thank you for your payment at ${GYM_NAME_FULL}.

Payment Received:
${formatCurrency(amountCollected)} (${paymentMethod})

Membership:
${planName}

Total Paid to Date:
${formatCurrency(totalPaid)}

Remaining Balance:
${formatCurrency(balanceAmount || 0)}

Date:
${formatDate(receiptDate || new Date())}`;

  if (invoiceUrl) {
    text += `\n\nPlease find your updated invoice here:\n${invoiceUrl}`;
  }

  text += `\n\nThank you for training with ${GYM_NAME_FULL}.`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * 9. General Message
 */
export function buildGeneralWhatsAppUrl(message = `Hi ${GYM_NAME}!`) {
  return `https://wa.me/${getOwnerWhatsApp()}?text=${encodeURIComponent(message)}`;
}

/**
 * 10. Member Pause Request WhatsApp (Sent to Gym Owner)
 */
export function buildMemberPauseRequestWhatsAppUrl({
  memberName,
  memberMobile,
  days,
  reason
}) {
  const text = `Hi ${GYM_NAME}, I would like to request a membership pause for ${days} days. Reason: ${reason || 'Personal reasons'}. Member: ${memberName} (${memberMobile || 'N/A'})`;
  return `https://wa.me/${getOwnerWhatsApp()}?text=${encodeURIComponent(text)}`;
}

/**
 * 11. Member Early Resume Request WhatsApp (Sent to Gym Owner)
 */
export function buildMemberResumeRequestWhatsAppUrl({
  memberName,
  memberMobile
}) {
  const text = `Hi ${GYM_NAME}, I would like to resume my membership early. Member: ${memberName} (${memberMobile || 'N/A'})`;
  return `https://wa.me/${getOwnerWhatsApp()}?text=${encodeURIComponent(text)}`;
}
