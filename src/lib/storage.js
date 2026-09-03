import { supabase, isSupabaseConfigured } from './supabase.js';
import { getDaysRemaining, toISODateString, addMonths, formatDate, suggestEarlyRenewalStart } from './dates.js';
import { normalizePhone } from './phone.js';
import { normalizeUsername } from './username.js';
import { generateInvoiceNumber } from './invoice.js';

const STORAGE_KEY = 'fitplus_db_v1';

// Initial baseline seed state
const INITIAL_DATA = {
  profiles: [
    {
      id: 'admin-001',
      full_name: 'Gym Owner',
      mobile: '+919999999999',
      username: 'admin',
      password: 'admin123',
      role: 'admin',
      is_active: true,
      created_at: new Date().toISOString()
    }
  ],
  plans: [
    {
      id: 'plan-1',
      name: '1 MONTH',
      original_amount: 1200,
      amount: 1000,
      discount_amount: 200,
      duration_months: 1,
      tag: 'QUICK START',
      features: ['Full gym floor access', 'Locker access', 'Trainer floor support', 'Streak & attendance tracking'],
      active: true
    },
    {
      id: 'plan-2',
      name: '3 MONTHS',
      original_amount: 3000,
      amount: 2500,
      discount_amount: 500,
      duration_months: 3,
      tag: 'MOST POPULAR',
      features: ['Full gym floor access', 'Personal fitness journey', 'Locker access', 'Streak & attendance tracking', 'Fitness consultation'],
      active: true
    },
    {
      id: 'plan-3',
      name: 'CUSTOM PLAN',
      original_amount: 0,
      amount: 0,
      discount_amount: 0,
      duration_months: 0,
      tag: 'TAILORED',
      features: ['Personalized duration', 'Tailored workout coaching', 'Priority facility access', 'Flexible timing'],
      active: true
    }
  ],
  memberships: [],
  attendance: [],
  invoices: [],
  payments: [],
  enquiries: [],
  milestones_celebrated: {}, // { [userId]: ['bronze', 'silver'] }
  settings: {
    gym_name: 'Fit Plus Gym',
    phone: '+91 99999 99999',
    whatsapp: '919999999999',
    email: 'contact@fitplusgym.com',
    address: 'Fit Plus Gym · Elite Sports District',
    opening_hours: '5:30 AM – 10:30 PM',
    reminder_days_threshold: 7,
    pending_payment_reminder_days: 5
  },
  invoice_counter: 1
};

function getLocalData() {
  try {
    if (typeof localStorage === 'undefined') {
      if (!globalThis.__fitplus_mem_data) {
        globalThis.__fitplus_mem_data = JSON.parse(JSON.stringify(INITIAL_DATA));
      }
      return globalThis.__fitplus_mem_data;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATA));
      return INITIAL_DATA;
    }
    const parsed = JSON.parse(raw);
    return { ...INITIAL_DATA, ...parsed };
  } catch {
    return INITIAL_DATA;
  }
}

function saveLocalData(data) {
  try {
    if (typeof localStorage === 'undefined') {
      globalThis.__fitplus_mem_data = data;
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to persist Fit Plus data', err);
  }
}

// Generates a unique secure token for public invoice links
function generateSecureToken() {
  return 'inv_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

export const GymStore = {
  // 1. Settings
  getSettings() {
    return getLocalData().settings;
  },

  updateSettings(newSettings) {
    const data = getLocalData();
    data.settings = { ...data.settings, ...newSettings };
    saveLocalData(data);
    return data.settings;
  },

  // 2. Plans
  getPlans() {
    return getLocalData().plans.filter(p => p.active);
  },

  getAllPlans() {
    return getLocalData().plans;
  },

  updatePlan(id, updates) {
    const data = getLocalData();
    data.plans = data.plans.map(p => p.id === id ? { ...p, ...updates } : p);
    saveLocalData(data);
    return data.plans;
  },

  addPlan(plan) {
    const data = getLocalData();
    const newPlan = { ...plan, id: `plan-${Date.now()}`, active: true };
    data.plans.push(newPlan);
    saveLocalData(data);
    return newPlan;
  },

  // 3. Enquiries (Public Website)
  async addEnquiry({ name, mobile, plan_name, notes }) {
    const data = getLocalData();
    const enquiry = {
      id: `enq-${Date.now()}`,
      name: name.trim(),
      mobile: normalizePhone(mobile),
      plan_name,
      notes: notes || '',
      status: 'new', // 'new', 'contacted', 'converted', 'rejected'
      created_at: new Date().toISOString()
    };
    data.enquiries.unshift(enquiry);
    saveLocalData(data);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('membership_enquiries').insert([enquiry]);
      } catch (e) {
        console.warn('Supabase enquiry sync skipped', e);
      }
    }
    return enquiry;
  },

  getEnquiries() {
    return getLocalData().enquiries;
  },

  updateEnquiryStatus(id, status) {
    const data = getLocalData();
    data.enquiries = data.enquiries.map(e => e.id === id ? { ...e, status } : e);
    saveLocalData(data);
    return data.enquiries;
  },

  // 4. Member Management (Admin only)
  findMemberByIdentifier(identifier) {
    const data = getLocalData();
    const clean = String(identifier).trim().toLowerCase();
    const cleanPhone = normalizePhone(identifier);

    return data.profiles.find(p => 
      p.role === 'member' && (
        p.username.toLowerCase() === clean ||
        p.mobile === cleanPhone ||
        p.mobile.replace(/\D/g, '') === clean.replace(/\D/g, '')
      )
    );
  },

  findProfileById(id) {
    const data = getLocalData();
    return data.profiles.find(p => p.id === id);
  },

  findAdmin(identifier, password) {
    const data = getLocalData();
    const clean = String(identifier).trim().toLowerCase();
    return data.profiles.find(p => 
      p.role === 'admin' &&
      (p.username.toLowerCase() === clean || p.mobile === clean) &&
      p.password === password
    );
  },

  getMembers() {
    const data = getLocalData();
    return data.profiles.filter(p => p.role === 'member');
  },

  getCurrentMembershipForUser(userId) {
    const data = getLocalData();
    const userMemberships = data.memberships
      .filter(m => m.user_id === userId)
      .sort((a, b) => new Date(b.end_date) - new Date(a.end_date));
    return userMemberships[0] || null;
  },

  getUserMemberships(userId) {
    const data = getLocalData();
    return data.memberships
      .filter(m => m.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  getUserInvoices(userId) {
    const data = getLocalData();
    return data.invoices
      .filter(inv => inv.user_id === userId)
      .sort((a, b) => new Date(b.generated_at) - new Date(a.generated_at));
  },

  getUserAttendance(userId) {
    const data = getLocalData();
    return data.attendance
      .filter(a => a.user_id === userId)
      .sort((a, b) => b.check_in_date.localeCompare(a.check_in_date));
  },

  getUserPayments(userId) {
    const data = getLocalData();
    return data.payments
      .filter(p => p.user_id === userId)
      .sort((a, b) => new Date(b.paid_at || b.created_at) - new Date(a.paid_at || a.created_at));
  },

  getInvoiceById(idOrToken) {
    const data = getLocalData();
    if (!idOrToken) return null;
    const inv = data.invoices.find(
      i => i.id === idOrToken || i.secure_token === idOrToken || i.invoice_number === idOrToken
    );
    if (!inv) return null;

    const profile = data.profiles.find(p => p.id === inv.user_id);
    const membership = data.memberships.find(m => m.id === inv.membership_id);
    const payments = data.payments.filter(p => p.membership_id === inv.membership_id || p.invoice_id === inv.id);

    return {
      ...inv,
      member: profile || null,
      membership: membership || null,
      payments,
      settings: data.settings
    };
  },

  // Milestone Celebration Tracking (Prevents repetitive popups)
  getCelebratedMilestones(userId) {
    const data = getLocalData();
    return data.milestones_celebrated[userId] || [];
  },

  recordMilestoneCelebrated(userId, milestoneId) {
    const data = getLocalData();
    if (!data.milestones_celebrated[userId]) {
      data.milestones_celebrated[userId] = [];
    }
    if (!data.milestones_celebrated[userId].includes(milestoneId)) {
      data.milestones_celebrated[userId].push(milestoneId);
      saveLocalData(data);
    }
  },

  // Atomic Member Creation (Admin only)
  addMember({
    fullName,
    mobile,
    username,
    password,
    planName,
    originalAmount,
    discountAmount = 0,
    finalAmount,
    durationMonths,
    startDate,
    paymentStatus = 'paid', // 'paid', 'partially_paid', 'pending'
    paidAmount = null,
    paymentMethod = 'Direct Gym Payment',
    reference = '',
    notes = ''
  }) {
    const data = getLocalData();
    const normPhone = normalizePhone(mobile);
    const normUsername = normalizeUsername(username);

    // 1. Validation checks
    if (data.profiles.some(p => p.mobile === normPhone)) {
      throw new Error(`A member with mobile number ${normPhone} already exists.`);
    }
    if (data.profiles.some(p => p.username.toLowerCase() === normUsername.toLowerCase())) {
      throw new Error(`The username '${normUsername}' is already taken.`);
    }

    const orig = Number(originalAmount) || 0;
    const disc = Math.max(0, Number(discountAmount) || 0);

    if (disc > orig) {
      throw new Error('Discount amount cannot be greater than the original price.');
    }

    const computedFinal = orig - disc;
    let actualPaid = 0;

    if (paymentStatus === 'paid') {
      actualPaid = computedFinal;
    } else if (paymentStatus === 'pending') {
      actualPaid = 0;
    } else {
      // partially_paid
      actualPaid = Math.max(0, Number(paidAmount) || 0);
      if (actualPaid > computedFinal) {
        throw new Error('Paid amount cannot exceed final membership price.');
      }
    }

    const actualBalance = Math.max(0, computedFinal - actualPaid);

    // Re-verify canonical payment status
    let finalPaymentStatus = 'pending';
    if (actualBalance <= 0 && computedFinal > 0) {
      finalPaymentStatus = 'paid';
    } else if (actualPaid > 0) {
      finalPaymentStatus = 'partially_paid';
    } else {
      finalPaymentStatus = 'pending';
    }

    const userId = `usr-${Date.now()}`;
    const profile = {
      id: userId,
      full_name: fullName.trim(),
      mobile: normPhone,
      username: normUsername,
      password: password || 'fitplus123',
      role: 'member',
      is_active: true,
      created_at: new Date().toISOString()
    };
    data.profiles.push(profile);

    // 2. Calculate Expiry Date
    const start = startDate ? new Date(startDate) : new Date();
    const duration = Number(durationMonths) || 1;
    const end = addMonths(start, duration);

    // 3. Create Membership
    const membershipId = `mem-${Date.now()}`;
    const membership = {
      id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      amount_snapshot: computedFinal, // Alias for backward compatibility
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date: toISODateString(start),
      end_date: toISODateString(end),
      payment_status: finalPaymentStatus,
      status: 'active',
      notes: notes.trim(),
      created_at: new Date().toISOString()
    };
    data.memberships.push(membership);

    // 4. Create Invoice
    const invoiceNumber = generateInvoiceNumber(data.invoice_counter++);
    const invoiceId = `inv-${Date.now()}`;
    const secureToken = generateSecureToken();

    const invoice = {
      id: invoiceId,
      secure_token: secureToken,
      invoice_number: invoiceNumber,
      membership_id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      amount: computedFinal, // Alias for backward compatibility
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date_snapshot: toISODateString(start),
      end_date_snapshot: toISODateString(end),
      payment_status: finalPaymentStatus,
      payment_method: paymentMethod,
      generated_at: new Date().toISOString(),
      notes: notes.trim()
    };
    data.invoices.push(invoice);

    // 5. Create Payment record if any amount paid
    if (actualPaid > 0) {
      const payment = {
        id: `pay-${Date.now()}`,
        membership_id: membershipId,
        invoice_id: invoiceId,
        user_id: userId,
        amount: actualPaid,
        status: 'paid',
        paid_at: new Date().toISOString(),
        payment_method: paymentMethod,
        reference: reference || '',
        notes: notes.trim(),
        created_at: new Date().toISOString()
      };
      data.payments.push(payment);
    }

    saveLocalData(data);

    return {
      profile,
      membership,
      invoice
    };
  },

  // Collect Payment (Full or Partial)
  collectPayment({ membershipId, amount, paymentMethod = 'Cash', reference = '', notes = '', paidAt = null }) {
    const data = getLocalData();
    const membership = data.memberships.find(m => m.id === membershipId);
    if (!membership) throw new Error('Membership record not found.');

    const paymentAmount = Number(amount);
    if (paymentAmount <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }

    const currentBalance = Number(membership.balance_amount || 0);
    if (paymentAmount > currentBalance) {
      throw new Error(`Collected amount (₹${paymentAmount}) cannot exceed outstanding balance (₹${currentBalance}).`);
    }

    const invoice = data.invoices.find(i => i.membership_id === membershipId);
    const newPaidTotal = Number(membership.paid_amount || 0) + paymentAmount;
    const newBalance = Math.max(0, Number(membership.final_amount) - newPaidTotal);
    const newStatus = newBalance <= 0 ? 'paid' : 'partially_paid';

    // 1. Update Membership
    membership.paid_amount = newPaidTotal;
    membership.balance_amount = newBalance;
    membership.payment_status = newStatus;

    // 2. Update Invoice
    if (invoice) {
      invoice.paid_amount = newPaidTotal;
      invoice.balance_amount = newBalance;
      invoice.payment_status = newStatus;
    }

    // 3. Record Payment
    const payment = {
      id: `pay-${Date.now()}`,
      membership_id: membership.id,
      invoice_id: invoice?.id || null,
      user_id: membership.user_id,
      amount: paymentAmount,
      status: 'paid',
      paid_at: paidAt || new Date().toISOString(),
      payment_method: paymentMethod,
      reference: reference || '',
      notes: notes || 'Balance payment collected',
      created_at: new Date().toISOString()
    };
    data.payments.push(payment);

    saveLocalData(data);

    return {
      membership,
      invoice,
      payment,
      newBalance,
      isFullyPaid: newBalance <= 0
    };
  },

  // Pending Payments Query
  getPendingPayments() {
    const data = getLocalData();
    const pendingList = [];

    data.memberships.forEach(m => {
      const balance = Number(m.balance_amount || 0);
      if (balance > 0) {
        const profile = data.profiles.find(p => p.id === m.user_id);
        const invoice = data.invoices.find(i => i.membership_id === m.id);
        const userPayments = data.payments.filter(p => p.membership_id === m.id);
        const lastPayment = userPayments.sort((a, b) => new Date(b.paid_at) - new Date(a.paid_at))[0];

        pendingList.push({
          membership: m,
          invoice,
          member: profile || { full_name: 'Unknown', mobile: '—', username: '—' },
          lastPayment,
          daysRemaining: getDaysRemaining(m.end_date)
        });
      }
    });

    return pendingList.sort((a, b) => (b.membership.balance_amount || 0) - (a.membership.balance_amount || 0));
  },

  // Renew Membership
  renewMembership({
    userId,
    planName,
    originalAmount,
    discountAmount = 0,
    finalAmount,
    durationMonths,
    startDate,
    paymentStatus = 'paid',
    paidAmount = null,
    paymentMethod = 'Direct Payment',
    reference = '',
    notes = ''
  }) {
    const data = getLocalData();
    const profile = data.profiles.find(p => p.id === userId);
    if (!profile) throw new Error('Member not found');

    const duration = Number(durationMonths) || 1;
    const start = startDate ? new Date(startDate) : new Date();
    const end = addMonths(start, duration);

    const orig = Number(originalAmount) || 0;
    const disc = Math.max(0, Number(discountAmount) || 0);
    if (disc > orig) throw new Error('Discount cannot exceed original amount.');

    const computedFinal = orig - disc;
    let actualPaid = 0;

    if (paymentStatus === 'paid') {
      actualPaid = computedFinal;
    } else if (paymentStatus === 'pending') {
      actualPaid = 0;
    } else {
      actualPaid = Math.max(0, Number(paidAmount) || 0);
      if (actualPaid > computedFinal) throw new Error('Paid amount cannot exceed final amount.');
    }

    const actualBalance = Math.max(0, computedFinal - actualPaid);
    let finalPaymentStatus = 'pending';
    if (actualBalance <= 0 && computedFinal > 0) finalPaymentStatus = 'paid';
    else if (actualPaid > 0) finalPaymentStatus = 'partially_paid';

    const membershipId = `mem-${Date.now()}`;
    const membership = {
      id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      amount_snapshot: computedFinal,
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date: toISODateString(start),
      end_date: toISODateString(end),
      payment_status: finalPaymentStatus,
      status: 'active',
      notes: notes.trim(),
      created_at: new Date().toISOString()
    };
    data.memberships.push(membership);

    // Invoice
    const invoiceNumber = generateInvoiceNumber(data.invoice_counter++);
    const invoiceId = `inv-${Date.now()}`;
    const secureToken = generateSecureToken();

    const invoice = {
      id: invoiceId,
      secure_token: secureToken,
      invoice_number: invoiceNumber,
      membership_id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
      amount: computedFinal,
      paid_amount: actualPaid,
      balance_amount: actualBalance,
      duration_months: duration,
      start_date_snapshot: toISODateString(start),
      end_date_snapshot: toISODateString(end),
      payment_status: finalPaymentStatus,
      payment_method: paymentMethod,
      generated_at: new Date().toISOString(),
      notes: notes.trim()
    };
    data.invoices.push(invoice);

    if (actualPaid > 0) {
      data.payments.push({
        id: `pay-${Date.now()}`,
        membership_id: membershipId,
        invoice_id: invoiceId,
        user_id: userId,
        amount: actualPaid,
        status: 'paid',
        paid_at: new Date().toISOString(),
        payment_method: paymentMethod,
        reference: reference || '',
        notes: notes.trim(),
        created_at: new Date().toISOString()
      });
    }

    saveLocalData(data);
    return { membership, invoice };
  },

  // 5. Attendance Check-in
  checkInUser(userId, confirmedUsername) {
    const data = getLocalData();
    const profile = data.profiles.find(p => p.id === userId);
    if (!profile) throw new Error('Member not found');

    if (profile.username.toLowerCase() !== confirmedUsername.trim().toLowerCase()) {
      throw new Error('Username confirmation did not match your account.');
    }

    const todayStr = toISODateString(new Date());
    const alreadyCheckedIn = data.attendance.some(a => a.user_id === userId && a.check_in_date === todayStr);
    if (alreadyCheckedIn) {
      throw new Error('You have already checked in today! See you tomorrow.');
    }

    const newAttendance = {
      id: `att-${Date.now()}`,
      user_id: userId,
      check_in_date: todayStr,
      check_in_time: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    data.attendance.push(newAttendance);
    saveLocalData(data);

    return newAttendance;
  },

  // 6. Real-Time Admin Statistics Calculation (Zero fake numbers!)
  getAdminStats() {
    const data = getLocalData();
    const members = data.profiles.filter(p => p.role === 'member');
    const threshold = data.settings.reminder_days_threshold || 7;

    let activeCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;
    let pendingPaymentsCount = 0;
    let totalBalanceDue = 0;

    members.forEach(m => {
      const mem = this.getCurrentMembershipForUser(m.id);
      if (mem) {
        const days = getDaysRemaining(mem.end_date);
        if (days < 0) {
          expiredCount++;
        } else if (days <= threshold) {
          expiringSoonCount++;
        } else {
          activeCount++;
        }

        const bal = Number(mem.balance_amount || 0);
        if (bal > 0) {
          pendingPaymentsCount++;
          totalBalanceDue += bal;
        }
      }
    });

    // Revenue strictly from confirmed 'paid' payments
    const paidRevenue = data.payments
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    // Today's attendance
    const todayStr = toISODateString(new Date());
    const todayAttendanceCount = data.attendance.filter(a => a.check_in_date === todayStr).length;

    return {
      totalMembers: members.length,
      activeMembers: activeCount,
      expiringSoon: expiringSoonCount,
      expiredMembers: expiredCount,
      paidRevenue,
      todayAttendanceCount,
      pendingPaymentsCount,
      totalBalanceDue,
      recentMembers: members.slice(-5).reverse(),
      recentMemberships: [...data.memberships].slice(-5).reverse(),
      recentInvoices: [...data.invoices].slice(-5).reverse()
    };
  },

  // All memberships with member details attached
  getAllMembershipsWithDetails() {
    const data = getLocalData();
    return data.memberships.map(m => {
      const profile = data.profiles.find(p => p.id === m.user_id);
      return {
        ...m,
        member_name: profile?.full_name || 'Unknown',
        member_mobile: profile?.mobile || '—',
        member_username: profile?.username || '—'
      };
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  // All invoices with member details
  getAllInvoicesWithDetails() {
    const data = getLocalData();
    return data.invoices.map(inv => {
      const profile = data.profiles.find(p => p.id === inv.user_id);
      return {
        ...inv,
        member_name: profile?.full_name || 'Unknown',
        member_mobile: profile?.mobile || '—',
        member_username: profile?.username || '—'
      };
    }).sort((a, b) => new Date(b.generated_at) - new Date(a.generated_at));
  },

  // All attendance records with member details
  getAllAttendanceWithDetails() {
    const data = getLocalData();
    return data.attendance.map(att => {
      const profile = data.profiles.find(p => p.id === att.user_id);
      return {
        ...att,
        member_name: profile?.full_name || 'Unknown',
        member_username: profile?.username || '—'
      };
    }).sort((a, b) => b.check_in_date.localeCompare(a.check_in_date));
  }
};
