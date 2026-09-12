import { supabaseAdmin } from '../_lib/supabaseAdmin.js';
import { hashPassword, getAuthSession } from '../_lib/security.js';
import { parseBody, sendJson, generateUUID } from '../_lib/helpers.js';

function normalizePhone(raw) {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return digits ? `+${digits}` : '';
}

function normalizeUsername(raw) {
  if (!raw) return '';
  return String(raw)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 30);
}

function addMonthsToDate(dateStr, months) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetMonth = (m - 1) + months;
  const targetYear = y + Math.floor(targetMonth / 12);
  const adjustedMonth = ((targetMonth % 12) + 12) % 12;
  const daysInTargetMonth = new Date(targetYear, adjustedMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, daysInTargetMonth);
  const mm = String(adjustedMonth + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
}

export default async function handler(req, res) {
  if (!supabaseAdmin) {
    return sendJson(res, 500, { error: 'Database service is not configured.' });
  }

  // GET: Fetch all shared gym data from Supabase
  if (req.method === 'GET') {
    try {
      const [
        { data: profiles },
        { data: memberships },
        { data: invoices },
        { data: payments },
        { data: attendance },
        { data: plans },
        { data: settings },
        { data: notifications },
        { data: splashes },
        { data: enquiries },
        { data: homepageSections }
      ] = await Promise.all([
        supabaseAdmin.from('profiles').select('id, full_name, mobile, username, role, is_active, avatar_url, journey_start_date, created_at').order('created_at', { ascending: false }),
        supabaseAdmin.from('memberships').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('invoices').select('*').order('generated_at', { ascending: false }),
        supabaseAdmin.from('payments').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('attendance').select('*').order('check_in_date', { ascending: false }),
        supabaseAdmin.from('membership_plans').select('*').order('created_at', { ascending: true }),
        supabaseAdmin.from('gym_settings').select('*').limit(1),
        supabaseAdmin.from('notifications').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('member_splashes').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('membership_enquiries').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('homepage_sections').select('*').order('display_order', { ascending: true }).then(r => r, () => ({ data: [] }))
      ]);

      const rawSettings = settings && settings.length > 0 ? settings[0] : null;
      const extended = rawSettings?.social_links?.__extended_cms || {};
      const fallbackSections = rawSettings?.social_links?.__homepage_sections || [];

      const mergedSettings = rawSettings ? {
        ...rawSettings,
        gym_name: rawSettings.gym_name || 'FIT PLUS',
        gym_email: rawSettings.gym_email || rawSettings.email || extended.email || '',
        email: rawSettings.email || rawSettings.gym_email || extended.email || '',
        gym_phone: rawSettings.gym_phone || rawSettings.phone || extended.phone || '',
        phone: rawSettings.phone || rawSettings.gym_phone || extended.phone || '',
        gym_whatsapp: rawSettings.gym_whatsapp || rawSettings.whatsapp || extended.whatsapp || '',
        whatsapp: rawSettings.whatsapp || rawSettings.gym_whatsapp || extended.whatsapp || '',
        gym_address: rawSettings.gym_address || rawSettings.address || extended.address || '',
        address: rawSettings.address || rawSettings.gym_address || extended.address || '',
        gym_tagline: rawSettings.gym_tagline || rawSettings.tagline || extended.tagline || '',
        tagline: rawSettings.tagline || rawSettings.gym_tagline || extended.tagline || '',
        owner_name: rawSettings.owner_name || extended.owner_name || 'Gym Owner',
        currency: rawSettings.currency || extended.currency || '₹',
        sunday_status: rawSettings.sunday_status || extended.sunday_status || 'closed',
        weekly_hours: rawSettings.weekly_hours || extended.weekly_hours || null,
        homepage_splash: rawSettings.homepage_splash || extended.homepage_splash || null,
        member_splash: rawSettings.member_splash || extended.member_splash || null
      } : null;

      const finalSections = (homepageSections && homepageSections.length > 0)
        ? homepageSections
        : fallbackSections;

      return sendJson(res, 200, {
        success: true,
        data: {
          profiles: profiles || [],
          memberships: memberships || [],
          invoices: invoices || [],
          payments: payments || [],
          attendance: attendance || [],
          plans: plans || [],
          settings: mergedSettings,
          notifications: notifications || [],
          splashes: splashes || [],
          enquiries: enquiries || [],
          homepage_sections: finalSections || []
        }
      });
    } catch (err) {
      console.error('Error fetching admin members data:', err);
      return sendJson(res, 500, { error: 'Failed to fetch gym records from database.' });
    }
  }

  // POST: Create New Member Transaction
  if (req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const {
        fullName,
        email,
        mobile,
        username,
        password,
        planName,
        originalAmount = 0,
        discountAmount = 0,
        durationMonths = 1,
        startDate,
        paymentStatus = 'paid',
        paidAmount = null,
        paymentMethod = 'UPI',
        reference = '',
        notes = '',
        avatarUrl = null,
        avatar_url = null
      } = body;

      // 1. Validations
      if (!fullName || !String(fullName).trim()) {
        return sendJson(res, 400, { error: 'Member full name is required.' });
      }
      const cleanPhone = normalizePhone(mobile);
      if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 12) {
        return sendJson(res, 400, { error: 'Valid 10-digit mobile number is required.' });
      }
      const phoneDigits = cleanPhone.replace(/\D/g, '').slice(-10);
      let cleanUser = normalizeUsername(username);
      if (!cleanUser || cleanUser.length < 3) {
        cleanUser = `m${phoneDigits}`;
      }

      if (!password || String(password).trim().length < 4) {
        return sendJson(res, 400, { error: 'Member portal password is required (minimum 4 characters).' });
      }
      const resolvedPassword = String(password).trim();

      // Email calculation (user provided or auto-generated fallback)
      const userEmail = (email && String(email).trim())
        ? String(email).trim().toLowerCase()
        : `${cleanUser}@fitplus.local`;

      // 2. Concurrently check Uniqueness and query current invoice sequence
      const [
        { data: existingProfiles, error: checkErr },
        { count: invoiceCount }
      ] = await Promise.all([
        supabaseAdmin
          .from('profiles')
          .select('id, mobile, username')
          .or(`mobile.eq.${cleanPhone},username.ilike.${cleanUser}`),
        supabaseAdmin
          .from('invoices')
          .select('*', { count: 'exact', head: true })
      ]);

      if (checkErr) {
        console.error('Uniqueness check error:', checkErr);
        if (checkErr.code === 'PGRST205') {
          return sendJson(res, 500, {
            error: "Database table 'public.profiles' not found. Please run the SQL migration (000_complete_production_setup.sql) in your Supabase SQL Editor."
          });
        }
        return sendJson(res, 500, { error: `Database check failed: ${checkErr.message}` });
      }

      if (existingProfiles && existingProfiles.length > 0) {
        const phoneMatch = existingProfiles.find(p => p.mobile === cleanPhone);
        if (phoneMatch) {
          return sendJson(res, 400, { error: 'A member with this mobile number already exists.' });
        }
        return sendJson(res, 400, { error: 'This username is already taken. Please choose another.' });
      }

      // 3. Financial calculations
      const orig = Number(originalAmount) || 0;
      const disc = Number(discountAmount) || 0;
      if (disc < 0 || orig < 0) {
        return sendJson(res, 400, { error: 'Amounts cannot be negative.' });
      }
      if (disc > orig) {
        return sendJson(res, 400, { error: 'Discount cannot exceed original plan price.' });
      }
      const computedFinal = Math.max(0, orig - disc);
      const duration = Math.max(1, Number(durationMonths) || 1);

      let actualPaid = 0;
      let finalPaymentStatus = paymentStatus;

      if (paidAmount !== null && paidAmount !== undefined && paidAmount !== '') {
        const parsed = Number(paidAmount);
        actualPaid = isNaN(parsed) ? 0 : Math.max(0, parsed);
        if (actualPaid >= computedFinal) {
          actualPaid = computedFinal;
          finalPaymentStatus = 'paid';
        } else if (actualPaid > 0) {
          finalPaymentStatus = 'partially_paid';
        } else {
          finalPaymentStatus = 'pending';
        }
      } else {
        if (paymentStatus === 'paid') {
          actualPaid = computedFinal;
        } else {
          actualPaid = 0;
        }
      }
      const actualBalance = Math.max(0, computedFinal - actualPaid);

      const start = startDate ? String(startDate).slice(0, 10) : new Date().toISOString().slice(0, 10);
      const end = addMonthsToDate(start, duration);

      // 4. Create user in Supabase Auth (auth.users)
      let userId = null;
      if (supabaseAdmin?.auth?.admin?.createUser) {
        try {
          const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.createUser({
            email: userEmail,
            password: resolvedPassword,
            email_confirm: true,
            user_metadata: {
              full_name: String(fullName).trim(),
              username: cleanUser,
              mobile: cleanPhone,
              role: 'member'
            }
          });

          if (authErr) {
            console.warn('Supabase Auth createUser notice:', authErr.message);
            if (authErr.status === 422 || authErr.message?.toLowerCase().includes('already')) {
              const fallbackEmail = `${cleanUser}.${Date.now()}@fitplus.local`;
              const { data: retryAuth } = await supabaseAdmin.auth.admin.createUser({
                email: fallbackEmail,
                password: resolvedPassword,
                email_confirm: true,
                user_metadata: { full_name: String(fullName).trim(), username: cleanUser, mobile: cleanPhone, role: 'member' }
              }).catch(() => ({}));
              if (retryAuth?.user) {
                userId = retryAuth.user.id;
              }
            }
          } else if (authData?.user) {
            userId = authData.user.id;
          }
        } catch (authException) {
          console.warn('Supabase Auth createUser exception:', authException);
        }
      }

      if (!userId) {
        userId = generateUUID();
      }

      const membershipId = generateUUID();
      const invoiceId = generateUUID();
      const secureToken = 'inv_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);

      // Sequence for Invoice Number
      const seqNum = (invoiceCount || 0) + 1;
      const currentYear = new Date().getFullYear();
      const invoiceNumber = `FP-${currentYear}-${String(seqNum).padStart(6, '0')}`;

      // 5. Create Profile (with hashed password)
      const passwordHash = hashPassword(resolvedPassword);
      const profileRow = {
        id: userId,
        full_name: String(fullName).trim(),
        mobile: cleanPhone,
        username: cleanUser,
        password_hash: passwordHash,
        role: 'member',
        is_active: true,
        avatar_url: avatarUrl || avatar_url || null,
        journey_start_date: start,
        created_at: new Date().toISOString()
      };

      let { error: profErr } = await supabaseAdmin.from('profiles').insert([{ ...profileRow, email: userEmail }]);
      if (profErr && (profErr.message?.includes('email') || profErr.code === '42703')) {
        // Fallback retry without email column if table doesn't have email column
        const { error: retryErr } = await supabaseAdmin.from('profiles').insert([profileRow]);
        profErr = retryErr;
      }

      if (profErr) {
        console.error('Profile insert error:', profErr);
        return sendJson(res, 500, { error: `Failed to create profile: ${profErr.message}` });
      }

      // 6. Create Membership
      const membershipRow = {
        id: membershipId,
        user_id: userId,
        plan_name_snapshot: planName || 'STANDARD',
        original_amount: orig,
        discount_amount: disc,
        final_amount: computedFinal,
        amount_snapshot: computedFinal,
        paid_amount: actualPaid,
        balance_amount: actualBalance,
        duration_months: duration,
        start_date: start,
        end_date: end,
        status: 'active',
        payment_status: finalPaymentStatus,
        notes: String(notes || '').trim(),
        created_at: new Date().toISOString()
      };

      const { error: memErr } = await supabaseAdmin.from('memberships').insert([membershipRow]);
      if (memErr) {
        console.error('Membership insert error:', memErr);
        return sendJson(res, 500, { error: `Failed to create membership: ${memErr.message}` });
      }

      // 7. Prepare Invoice, Payment, and Notification
      const invoiceRow = {
        id: invoiceId,
        secure_token: secureToken,
        invoice_number: invoiceNumber,
        membership_id: membershipId,
        user_id: userId,
        plan_name_snapshot: planName || 'STANDARD',
        original_amount: orig,
        discount_amount: disc,
        final_amount: computedFinal,
        amount: computedFinal,
        paid_amount: actualPaid,
        balance_amount: actualBalance,
        duration_months: duration,
        start_date_snapshot: start,
        end_date_snapshot: end,
        payment_status: finalPaymentStatus,
        payment_method: paymentMethod || 'UPI',
        notes: String(notes || '').trim(),
        generated_at: new Date().toISOString()
      };

      let paymentRow = null;
      if (actualPaid > 0) {
        paymentRow = {
          id: generateUUID(),
          membership_id: membershipId,
          invoice_id: invoiceId,
          user_id: userId,
          amount: actualPaid,
          status: 'paid',
          payment_method: paymentMethod || 'UPI',
          reference: String(reference || '').trim(),
          notes: String(notes || '').trim(),
          paid_at: new Date().toISOString(),
          created_at: new Date().toISOString()
        };
      }

      const notifRow = {
        id: generateUUID(),
        user_id: userId,
        type: 'welcome',
        title: 'Welcome to Fit Plus!',
        message: `Your ${planName} membership has been activated. Start building your athletic streak today!`,
        read: false,
        created_at: new Date().toISOString()
      };

      // Execute Invoice, Payment, and Notification inserts concurrently
      const insertTasks = [
        supabaseAdmin.from('invoices').insert([invoiceRow]),
        actualPaid > 0 && paymentRow ? supabaseAdmin.from('payments').insert([paymentRow]) : Promise.resolve({ error: null }),
        supabaseAdmin.from('notifications').insert([notifRow])
      ];

      const [invRes] = await Promise.all(insertTasks);
      if (invRes?.error) {
        console.error('Invoice insert error:', invRes.error);
        return sendJson(res, 500, { error: `Failed to create invoice: ${invRes.error.message}` });
      }

      // Return sanitized member data (no password_hash)
      const sanitizedProfile = {
        id: profileRow.id,
        full_name: profileRow.full_name,
        mobile: profileRow.mobile,
        username: profileRow.username,
        role: profileRow.role,
        is_active: profileRow.is_active,
        avatar_url: profileRow.avatar_url,
        journey_start_date: profileRow.journey_start_date,
        created_at: profileRow.created_at
      };

      return sendJson(res, 201, {
        success: true,
        member: sanitizedProfile,
        profile: sanitizedProfile,
        membership: membershipRow,
        invoice: invoiceRow,
        payment: paymentRow
      });
    } catch (err) {
      console.error('Error in addMember transaction:', err);
      return sendJson(res, 500, { error: 'Internal server error creating member.' });
    }
  }

  // PATCH: Update Member Profile (e.g. photo, name, mobile)
  if (req.method === 'PATCH') {
    try {
      const body = await parseBody(req);
      const { id, userId, avatar_url, avatarUrl, fullName, full_name, mobile } = body;
      const memberId = id || userId;

      if (!memberId) {
        return sendJson(res, 400, { error: 'Member ID is required.' });
      }

      const updates = { updated_at: new Date().toISOString() };
      if (avatar_url !== undefined || avatarUrl !== undefined) {
        updates.avatar_url = avatar_url !== undefined ? avatar_url : avatarUrl;
      }
      if (fullName || full_name) {
        updates.full_name = String(fullName || full_name).trim();
      }
      if (mobile) {
        updates.mobile = normalizePhone(mobile);
      }

      // Check if previous avatar existed to clean up replaced file if needed
      if (updates.avatar_url !== undefined) {
        const { data: existingProf } = await supabaseAdmin
          .from('profiles')
          .select('avatar_url')
          .eq('id', memberId)
          .limit(1);

        const oldAvatar = existingProf && existingProf.length > 0 ? existingProf[0].avatar_url : null;
        if (oldAvatar && oldAvatar !== updates.avatar_url && oldAvatar.includes('gym-assets/')) {
          try {
            const parts = oldAvatar.split('gym-assets/');
            if (parts.length > 1) {
              const oldPath = decodeURIComponent(parts[1]);
              await supabaseAdmin.storage.from('gym-assets').remove([oldPath]);
            }
          } catch (cleanErr) {
            console.warn('Old avatar cleanup skipped:', cleanErr);
          }
        }
      }

      const { data, error } = await supabaseAdmin
        .from('profiles')
        .update(updates)
        .eq('id', memberId)
        .select('id, full_name, mobile, username, role, is_active, avatar_url, journey_start_date, created_at, updated_at');

      if (error) {
        console.error('Member profile update error:', error);
        return sendJson(res, 500, { error: error.message });
      }

      return sendJson(res, 200, {
        success: true,
        profile: data && data.length > 0 ? data[0] : null
      });
    } catch (err) {
      console.error('Member PATCH error:', err);
      return sendJson(res, 500, { error: 'Internal server error updating member profile.' });
    }
  }

  // DELETE: Delete a member and associated memberships, invoices, payments
  if (req.method === 'DELETE') {
    try {
      const url = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
      const body = await parseBody(req).catch(() => ({}));
      const id = url.searchParams.get('id') || body.id || body.userId;

      if (!id) {
        return sendJson(res, 400, { error: 'Member ID is required.' });
      }

      // Delete child records first to ensure foreign key integrity
      await supabaseAdmin.from('payments').delete().eq('profile_id', id);
      await supabaseAdmin.from('invoices').delete().eq('profile_id', id);
      await supabaseAdmin.from('memberships').delete().eq('profile_id', id);
      await supabaseAdmin.from('attendance').delete().eq('profile_id', id);
      await supabaseAdmin.from('notifications').delete().eq('profile_id', id);

      // Delete member profile
      const { error: profErr } = await supabaseAdmin.from('profiles').delete().eq('id', id);
      if (profErr) {
        return sendJson(res, 500, { error: profErr.message });
      }

      // Try to clean up auth user as well
      try {
        await supabaseAdmin.auth.admin.deleteUser(id);
      } catch (authErr) {
        console.warn('Auth user delete error (non-fatal):', authErr);
      }

      return sendJson(res, 200, { success: true, message: 'Member deleted successfully.' });
    } catch (err) {
      console.error('Member DELETE error:', err);
      return sendJson(res, 500, { error: 'Failed to delete member.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'DELETE']);
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}
