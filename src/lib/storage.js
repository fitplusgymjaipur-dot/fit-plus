import { supabase, isSupabaseConfigured } from './supabase.js';
import { getDaysRemaining, toISODateString, addMonths, formatDate, suggestEarlyRenewalStart } from './dates.js';
import { normalizePhone } from './phone.js';
import { normalizeUsername } from './username.js';
import { generateInvoiceNumber, formatCurrency } from './invoice.js';

const STORAGE_KEY = 'fitplus_db_v1';

// Shared consistent benefits across all Fit Plus membership plans
export const STANDARD_PLAN_BENEFITS = [
  'Full Gym Access',
  'Strength & Cardio Equipment',
  'Flexible Training Access',
  'Fitness Support'
];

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
    },
    {
      id: 'user-001',
      full_name: 'Rohit Kumar',
      mobile: '+919876543210',
      username: 'rohit',
      password: 'fitplus123',
      role: 'member',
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
      tag: 'STANDARD',
      description: 'Ideal for establishing routine with complete gym privileges for 30 days.',
      features: [...STANDARD_PLAN_BENEFITS],
      active: true,
      featured: false
    },
    {
      id: 'plan-2',
      name: '3 MONTHS',
      original_amount: 3000,
      amount: 2500,
      discount_amount: 500,
      duration_months: 3,
      tag: 'MOST POPULAR',
      description: 'Our most popular quarterly commitment for real conditioning and lasting momentum.',
      features: [...STANDARD_PLAN_BENEFITS],
      active: true,
      featured: true
    },
    {
      id: 'plan-3',
      name: '6 MONTHS',
      original_amount: 5500,
      amount: 4500,
      discount_amount: 1000,
      duration_months: 6,
      tag: 'BEST VALUE',
      description: 'Half-year dedicated transformation with comprehensive training access.',
      features: [...STANDARD_PLAN_BENEFITS],
      active: true,
      featured: false
    },
    {
      id: 'plan-4',
      name: 'CUSTOM PLAN',
      original_amount: 0,
      amount: 0,
      discount_amount: 0,
      duration_months: 0,
      tag: 'TAILORED',
      description: 'Tailored specifically around your timeline, conditioning targets, and schedule.',
      features: [...STANDARD_PLAN_BENEFITS],
      active: true,
      featured: false
    }
  ],
  memberships: [
    {
      id: 'mem-001',
      user_id: 'user-001',
      plan_name_snapshot: '3 MONTHS',
      original_amount: 3000,
      discount_amount: 500,
      final_amount: 2500,
      paid_amount: 2500,
      balance_amount: 0,
      duration_months: 3,
      start_date: '2026-09-01',
      end_date: '2026-12-01',
      payment_status: 'paid',
      status: 'active',
      notes: 'Initial registered member',
      created_at: '2026-09-01T00:00:00.000Z'
    }
  ],
  attendance: [
    {
      id: 'att-001',
      user_id: 'user-001',
      day_number: 1,
      check_in_date: '2026-09-02',
      check_in_time: '2026-09-02T08:30:00.000Z',
      created_at: '2026-09-02T08:30:00.000Z'
    }
  ],
  invoices: [
    {
      id: 'inv-001',
      secure_token: 'inv_rohit_seed',
      invoice_number: 'FP-2026-000001',
      membership_id: 'mem-001',
      user_id: 'user-001',
      plan_name_snapshot: '3 MONTHS',
      original_amount: 3000,
      discount_amount: 500,
      final_amount: 2500,
      amount: 2500,
      paid_amount: 2500,
      balance_amount: 0,
      duration_months: 3,
      start_date_snapshot: '2026-09-01',
      end_date_snapshot: '2026-12-01',
      payment_status: 'paid',
      payment_method: 'UPI',
      generated_at: '2026-09-01T00:00:00.000Z',
      notes: 'Welcome package invoice'
    }
  ],
  payments: [
    {
      id: 'pay-001',
      membership_id: 'mem-001',
      invoice_id: 'inv-001',
      user_id: 'user-001',
      amount: 2500,
      status: 'paid',
      paid_at: '2026-09-01T00:00:00.000Z',
      payment_method: 'UPI',
      reference: 'UPI-SEED-01',
      notes: 'Initial subscription payment',
      created_at: '2026-09-01T00:00:00.000Z'
    }
  ],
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
    pending_payment_reminder_days: 5,
    member_announcement: 'Welcome to Fit Plus! Training floor is active. Check in daily to build your streak and reach Champion!',
    announcement_active: true
  },
  notifications: [],
  member_splashes: [],
  invoice_counter: 1
};

// Global reactive subscribers
const storageSubscribers = new Set();

function notifyStorageSubscribers() {
  storageSubscribers.forEach((fn) => {
    try {
      fn();
    } catch (err) {
      console.error('Storage subscriber error', err);
    }
  });
}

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
    
    // Ensure profiles contain seed profiles if missing
    if (!parsed.profiles) parsed.profiles = [];
    INITIAL_DATA.profiles.forEach(seedProfile => {
      if (!parsed.profiles.some(p => p.id === seedProfile.id || p.username.toLowerCase() === seedProfile.username.toLowerCase())) {
        parsed.profiles.push(seedProfile);
      }
    });

    // Ensure seed memberships exist if missing
    if (!parsed.memberships) parsed.memberships = [];
    INITIAL_DATA.memberships.forEach(seedMem => {
      if (!parsed.memberships.some(m => m.id === seedMem.id)) {
        parsed.memberships.push(seedMem);
      }
    });

    // Ensure plans don't carry obsolete "Locker access"
    if (parsed.plans) {
      parsed.plans = parsed.plans.map(p => ({
        ...p,
        features: (p.features || STANDARD_PLAN_BENEFITS).filter(f => !f.toLowerCase().includes('locker'))
      }));
    }

    return { ...INITIAL_DATA, ...parsed };
  } catch {
    return INITIAL_DATA;
  }
}

function saveLocalData(data) {
  try {
    if (typeof localStorage === 'undefined') {
      globalThis.__fitplus_mem_data = data;
      notifyStorageSubscribers();
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    notifyStorageSubscribers();
  } catch (err) {
    console.error('Failed to persist Fit Plus data', err);
  }
}

// Generates a unique secure token for public invoice links
function generateSecureToken() {
  return 'inv_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

export const GymStore = {
  // Reactive subscription
  subscribe(callback) {
    storageSubscribers.add(callback);
    return () => {
      storageSubscribers.delete(callback);
    };
  },

  getLocalData() {
    return getLocalData();
  },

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
    return getLocalData().plans.filter(p => p.active !== false);
  },

  getAllPlans() {
    return getLocalData().plans;
  },

  updatePlan(id, updates) {
    const data = getLocalData();
    data.plans = data.plans.map(p => {
      if (p.id === id) {
        return {
          ...p,
          ...updates,
          features: updates.features ? updates.features.filter(f => !f.toLowerCase().includes('locker')) : p.features
        };
      }
      return p;
    });
    saveLocalData(data);
    return data.plans;
  },

  addPlan(plan) {
    const data = getLocalData();
    const cleanFeatures = (plan.features || STANDARD_PLAN_BENEFITS).filter(f => !f.toLowerCase().includes('locker'));
    const newPlan = {
      id: `plan-${Date.now()}`,
      name: (plan.name || 'NEW PLAN').trim().toUpperCase(),
      original_amount: Number(plan.original_amount || plan.amount || 0),
      amount: Number(plan.amount || 0),
      discount_amount: Number(plan.discount_amount || 0),
      duration_months: Number(plan.duration_months || 1),
      tag: (plan.tag || 'STANDARD').trim().toUpperCase(),
      description: (plan.description || 'Full training floor privileges.').trim(),
      features: cleanFeatures.length > 0 ? cleanFeatures : [...STANDARD_PLAN_BENEFITS],
      active: plan.active !== false,
      featured: Boolean(plan.featured)
    };
    data.plans.push(newPlan);
    saveLocalData(data);
    return newPlan;
  },

  deletePlan(id) {
    const data = getLocalData();
    data.plans = data.plans.filter(p => p.id !== id);
    saveLocalData(data);
    return data.plans;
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

  getMemberships() {
    return getLocalData().memberships;
  },

  getUserMemberships(userId) {
    const data = getLocalData();
    return data.memberships
      .filter(m => m.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  getCurrentMembershipForUser(userId) {
    const mems = this.getUserMemberships(userId);
    if (!mems.length) return null;
    const activeOne = mems.find(m => m.status === 'active');
    return activeOne || mems[0];
  },

  getUserInvoices(userId) {
    const data = getLocalData();
    return data.invoices
      .filter(i => i.user_id === userId)
      .sort((a, b) => new Date(b.generated_at) - new Date(a.generated_at));
  },

  getUserPayments(userId) {
    const data = getLocalData();
    return data.payments
      .filter(p => p.user_id === userId)
      .sort((a, b) => new Date(b.created_at || b.paid_at) - new Date(a.created_at || a.paid_at));
  },

  getAllMembershipsWithDetails() {
    const data = getLocalData();
    return data.memberships.map(mem => {
      const profile = data.profiles.find(p => p.id === mem.user_id);
      return {
        ...mem,
        member_name: profile?.full_name || 'Unknown Member',
        member_username: profile?.username || 'unknown',
        member_mobile: profile?.mobile || '—'
      };
    }).sort((a, b) => new Date(b.created_at || b.start_date) - new Date(a.created_at || a.start_date));
  },

  getAllInvoices() {
    const data = getLocalData();
    return data.invoices.sort((a, b) => new Date(b.generated_at) - new Date(a.generated_at));
  },

  getAllInvoicesWithDetails() {
    const data = getLocalData();
    return data.invoices.map(inv => {
      const profile = data.profiles.find(p => p.id === inv.user_id);
      return {
        ...inv,
        member_name: profile?.full_name || 'Unknown Member',
        member_username: profile?.username || 'unknown',
        member_mobile: profile?.mobile || '—'
      };
    }).sort((a, b) => new Date(b.generated_at) - new Date(a.generated_at));
  },

  getInvoiceById(idOrToken) {
    const data = getLocalData();
    return data.invoices.find(i => i.id === idOrToken || i.secure_token === idOrToken || i.invoice_number === idOrToken);
  },

  getUserAttendance(userId) {
    const data = getLocalData();
    return data.attendance
      .filter(a => a.user_id === userId)
      .sort((a, b) => new Date(b.check_in_date) - new Date(a.check_in_date));
  },

  getAllAttendance() {
    const data = getLocalData();
    return data.attendance.sort((a, b) => new Date(b.check_in_time) - new Date(a.check_in_time));
  },

  getAllAttendanceWithDetails() {
    const data = getLocalData();
    return data.attendance.map(att => {
      const profile = data.profiles.find(p => p.id === att.user_id);
      return {
        ...att,
        member_name: profile?.full_name || 'Unknown Member',
        member_username: profile?.username || 'unknown'
      };
    }).sort((a, b) => new Date(b.check_in_time || b.created_at) - new Date(a.check_in_time || a.created_at));
  },

  getCelebratedMilestones(userId) {
    const data = getLocalData();
    return (data.milestones_celebrated && data.milestones_celebrated[userId]) || [];
  },

  recordMilestoneCelebrated(userId, milestoneKey) {
    const data = getLocalData();
    if (!data.milestones_celebrated) data.milestones_celebrated = {};
    if (!data.milestones_celebrated[userId]) data.milestones_celebrated[userId] = [];
    if (!data.milestones_celebrated[userId].includes(milestoneKey)) {
      data.milestones_celebrated[userId].push(milestoneKey);
      saveLocalData(data);
    }
  },

  getPendingPayments() {
    const data = getLocalData();
    const members = data.profiles.filter(p => p.role === 'member');
    const pendingList = [];

    members.forEach(member => {
      const activeMem = this.getCurrentMembershipForUser(member.id);
      if (activeMem && Number(activeMem.balance_amount || 0) > 0) {
        const inv = data.invoices.find(i => i.membership_id === activeMem.id) || null;
        const payments = data.payments.filter(p => p.membership_id === activeMem.id);
        const lastPayment = payments.length > 0 ? payments[payments.length - 1] : null;

        pendingList.push({
          member,
          membership: activeMem,
          invoice: inv,
          payments,
          lastPayment
        });
      }
    });

    return pendingList;
  },

  addMember({
    fullName,
    mobile,
    username,
    password,
    planName,
    originalAmount,
    discountAmount = 0,
    durationMonths,
    startDate,
    paymentStatus = 'paid',
    paidAmount = null,
    paymentMethod = 'UPI',
    reference = '',
    notes = ''
  }) {
    const data = getLocalData();

    // Validations
    const cleanPhone = normalizePhone(mobile);
    const cleanUser = normalizeUsername(username);

    if (data.profiles.some(p => p.mobile === cleanPhone)) {
      throw new Error('A member with this mobile number already exists.');
    }
    if (data.profiles.some(p => p.username.toLowerCase() === cleanUser.toLowerCase())) {
      throw new Error('This username is already taken. Please choose another.');
    }

    const orig = Number(originalAmount) || 0;
    const disc = Number(discountAmount) || 0;
    if (disc < 0) throw new Error('Discount amount cannot be negative.');
    if (orig < 0) throw new Error('Original amount cannot be negative.');
    if (disc > orig) throw new Error('Discount cannot exceed the original plan price.');

    const computedFinal = orig - disc;

    let actualPaid = 0;
    if (paymentStatus === 'paid') {
      actualPaid = computedFinal;
    } else if (paymentStatus === 'pending') {
      actualPaid = 0;
    } else {
      actualPaid = Number(paidAmount) || 0;
    }

    if (actualPaid < 0) throw new Error('Paid amount cannot be negative.');
    if (actualPaid > computedFinal) throw new Error('Paid amount cannot exceed the agreed final price.');

    const actualBalance = computedFinal - actualPaid;

    let finalPaymentStatus = 'paid';
    if (actualBalance <= 0) {
      finalPaymentStatus = 'paid';
    } else if (actualPaid > 0) {
      finalPaymentStatus = 'partially_paid';
    } else {
      finalPaymentStatus = 'pending';
    }

    const userId = `user-${Date.now()}`;
    const newProfile = {
      id: userId,
      full_name: fullName.trim(),
      mobile: cleanPhone,
      username: cleanUser,
      password: password || 'fitplus123',
      role: 'member',
      is_active: true,
      created_at: new Date().toISOString()
    };
    data.profiles.push(newProfile);

    // Membership creation
    const duration = Number(durationMonths) || 1;
    const start = startDate ? new Date(startDate) : new Date();
    const end = addMonths(start, duration);
    const membershipId = `mem-${Date.now()}`;

    const membership = {
      id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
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

    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: `notif-${Date.now()}-welcome`,
      user_id: userId,
      type: 'welcome',
      title: 'Welcome to Fit Plus!',
      message: `Your ${planName} membership has been activated. Start building your athletic streak today!`,
      created_at: new Date().toISOString(),
      read: false
    });

    saveLocalData(data);
    return { member: newProfile, profile: newProfile, membership, invoice };
  },

  collectPayment({
    membershipId,
    amount,
    paymentMethod = 'UPI',
    reference = '',
    notes = ''
  }) {
    const data = getLocalData();
    const mem = data.memberships.find(m => m.id === membershipId);
    if (!mem) throw new Error('Membership record not found.');

    const paymentAmount = Number(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      throw new Error('Please enter a valid payment amount greater than zero.');
    }

    const currentBalance = Number(mem.balance_amount || 0);
    if (paymentAmount > currentBalance) {
      throw new Error(`Payment amount (₹${paymentAmount.toLocaleString()}) cannot exceed the current balance (₹${currentBalance.toLocaleString()}).`);
    }

    const newPaidTotal = Number(mem.paid_amount || 0) + paymentAmount;
    const newBalance = currentBalance - paymentAmount;
    const newStatus = newBalance <= 0 ? 'paid' : 'partially_paid';

    mem.paid_amount = newPaidTotal;
    mem.balance_amount = newBalance;
    mem.payment_status = newStatus;

    const inv = data.invoices.find(i => i.membership_id === membershipId);
    if (inv) {
      inv.paid_amount = newPaidTotal;
      inv.balance_amount = newBalance;
      inv.payment_status = newStatus;
    }

    const paymentRecord = {
      id: `pay-${Date.now()}`,
      membership_id: membershipId,
      invoice_id: inv ? inv.id : null,
      user_id: mem.user_id,
      amount: paymentAmount,
      status: 'paid',
      paid_at: new Date().toISOString(),
      payment_method: paymentMethod,
      reference: reference.trim(),
      notes: notes.trim(),
      created_at: new Date().toISOString()
    };
    data.payments.push(paymentRecord);

    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: `notif-${Date.now()}-pay`,
      user_id: mem.user_id,
      type: 'payment',
      title: 'Payment Received',
      message: `Payment of ${formatCurrency(paymentAmount)} received via ${paymentMethod}. Remaining balance: ${formatCurrency(newBalance)}.`,
      created_at: new Date().toISOString(),
      read: false
    });

    saveLocalData(data);
    return {
      membership: mem,
      invoice: inv,
      payment: paymentRecord,
      isFullyPaid: newBalance <= 0
    };
  },

  renewMembership({
    userId,
    planName,
    originalAmount,
    discountAmount = 0,
    durationMonths,
    startDate,
    paymentStatus = 'paid',
    paidAmount = null,
    paymentMethod = 'UPI',
    reference = '',
    notes = ''
  }) {
    const data = getLocalData();
    const profile = data.profiles.find(p => p.id === userId);
    if (!profile) throw new Error('Member not found');

    const orig = Number(originalAmount) || 0;
    const disc = Number(discountAmount) || 0;
    if (disc < 0) throw new Error('Discount cannot be negative.');
    if (disc > orig) throw new Error('Discount cannot exceed original amount.');

    const computedFinal = orig - disc;

    let actualPaid = 0;
    if (paymentStatus === 'paid') {
      actualPaid = computedFinal;
    } else if (paymentStatus === 'pending') {
      actualPaid = 0;
    } else {
      actualPaid = Number(paidAmount) || 0;
    }

    if (actualPaid < 0) throw new Error('Paid amount cannot be negative.');
    if (actualPaid > computedFinal) throw new Error('Paid amount cannot exceed final price.');

    const actualBalance = computedFinal - actualPaid;

    let finalPaymentStatus = 'paid';
    if (actualBalance <= 0) {
      finalPaymentStatus = 'paid';
    } else if (actualPaid > 0) {
      finalPaymentStatus = 'partially_paid';
    } else {
      finalPaymentStatus = 'pending';
    }

    const duration = Number(durationMonths) || 1;
    const start = startDate ? new Date(startDate) : new Date();
    const end = addMonths(start, duration);
    const membershipId = `mem-${Date.now()}`;

    // Preserve previous membership history by transitioning status to 'renewed'
    data.memberships.forEach(m => {
      if (m.user_id === userId && m.status === 'active') {
        m.status = 'renewed';
      }
    });

    const membership = {
      id: membershipId,
      user_id: userId,
      plan_name_snapshot: planName,
      original_amount: orig,
      discount_amount: disc,
      final_amount: computedFinal,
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

    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: `notif-${Date.now()}-renew`,
      user_id: userId,
      type: 'renewal_confirmation',
      title: 'Membership Renewed!',
      message: `Your membership has been renewed for ${planName} until ${formatDate(end)}. Thank you for continuing your journey!`,
      created_at: new Date().toISOString(),
      read: false
    });

    saveLocalData(data);
    return { membership, invoice };
  },

  // 5. Attendance Check-in with Day Number & Active Membership Validation
  checkInUser(userId, confirmedUsername) {
    const data = getLocalData();
    const profile = data.profiles.find(p => p.id === userId);
    if (!profile) throw new Error('Member not found');

    if (profile.username.toLowerCase() !== confirmedUsername.trim().toLowerCase()) {
      throw new Error('Username confirmation did not match your account.');
    }

    // Membership eligibility validation
    const currentMembership = this.getCurrentMembershipForUser(userId);
    if (!currentMembership) {
      throw new Error('Active membership required to check in. Please contact front desk.');
    }
    const daysRemaining = getDaysRemaining(currentMembership.end_date);
    if (daysRemaining < 0) {
      throw new Error('Your membership has expired. Please renew your membership to continue tracking attendance.');
    }

    const todayStr = toISODateString(new Date());
    const alreadyCheckedIn = data.attendance.some(a => a.user_id === userId && a.check_in_date === todayStr);
    if (alreadyCheckedIn) {
      throw new Error('You have already checked in today! See you tomorrow.');
    }

    // Determine attendance sequence day number
    const userPastAttendance = data.attendance.filter(a => a.user_id === userId);
    const dayNumber = userPastAttendance.length + 1;

    const newAttendance = {
      id: `att-${Date.now()}`,
      user_id: userId,
      day_number: dayNumber,
      check_in_date: todayStr,
      check_in_time: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    data.attendance.push(newAttendance);
    saveLocalData(data);

    return {
      attendance: newAttendance,
      dayNumber
    };
  },

  // 6. Real-Time Admin Statistics Calculation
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

        if (Number(mem.balance_amount || 0) > 0) {
          pendingPaymentsCount++;
          totalBalanceDue += Number(mem.balance_amount);
        }
      }
    });

    const totalCollected = data.payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const todayStr = toISODateString(new Date());
    const todayCheckIns = data.attendance.filter(a => a.check_in_date === todayStr).length;
    const recentMembers = [...members].reverse().slice(0, 5);

    return {
      totalMembers: members.length,
      activeMembers: activeCount,
      expiringSoon: expiringSoonCount,
      expiredMembers: expiredCount,
      pendingPaymentsCount,
      totalBalanceDue,
      totalCollected,
      paidRevenue: totalCollected,
      todayCheckIns,
      todayAttendanceCount: todayCheckIns,
      recentMembers,
      enquiriesCount: data.enquiries.length
    };
  },

  // 7. Member Notifications System
  addNotification({ userId, type = 'general', title, message }) {
    const data = getLocalData();
    data.notifications = data.notifications || [];
    const notif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      user_id: userId,
      type,
      title: title || 'Notice from Fit Plus Gym',
      message: message || '',
      created_at: new Date().toISOString(),
      read: false
    };
    data.notifications.unshift(notif);
    saveLocalData(data);
    return notif;
  },

  getUserNotifications(userId) {
    const data = getLocalData();
    return (data.notifications || []).filter(n => n.user_id === userId);
  },

  dismissNotification(notificationId) {
    const data = getLocalData();
    data.notifications = (data.notifications || []).filter(n => n.id !== notificationId);
    saveLocalData(data);
  },

  markNotificationRead(notificationId) {
    const data = getLocalData();
    const notif = (data.notifications || []).find(n => n.id === notificationId);
    if (notif) {
      notif.read = true;
      saveLocalData(data);
    }
  },

  // 8. Member Splash Announcement System (Owner Triggered)
  sendMemberSplashMessage({
    userId,
    type = 'owner_message',
    title = 'Message from Fit Plus Gym',
    message
  }) {
    const data = getLocalData();
    data.member_splashes = data.member_splashes || [];
    const splash = {
      id: `splash-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      user_id: userId,
      type,
      title: title || 'Message from Fit Plus Gym',
      message: message || '',
      created_at: new Date().toISOString(),
      dismissed: false
    };
    data.member_splashes.unshift(splash);

    // Also register in member notifications feed
    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: `notif-${Date.now()}-msg`,
      user_id: userId,
      type,
      title,
      message,
      created_at: splash.created_at,
      read: false
    });

    saveLocalData(data);
    return splash;
  },

  getActiveMemberSplash(userId) {
    if (!userId) return null;
    const data = getLocalData();
    // Strict user isolation: only return splashes intended for this specific user
    const userSplashes = (data.member_splashes || []).filter(s => s.user_id === userId && !s.dismissed);
    return userSplashes[0] || null;
  },

  dismissMemberSplash(splashId, userId) {
    const data = getLocalData();
    const splash = (data.member_splashes || []).find(s => s.id === splashId && (!userId || s.user_id === userId));
    if (splash) {
      splash.dismissed = true;
      saveLocalData(data);
    }
  }
};
