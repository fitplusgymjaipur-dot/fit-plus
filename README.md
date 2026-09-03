# FIT PLUS — Premium Gym & Athletic Management System

A production-grade, responsive fitness brand website, member portal, and gym management system.

## Key Features

1. **Public Website**:
   - High-performance 3D dumbbell intro animation (smooth transition, Skip Intro, reduced-motion support).
   - Hero with controlled 3D depth and clear CTAs.
   - About section & training philosophy.
   - 6 Interactive facility cards with subtle 3D tilt.
   - Membership pricing (1 Month, 3 Months, Custom Plan).
   - Membership Enquiry Modal: Captures name & mobile, saves enquiry, and redirects to gym owner via WhatsApp.
   - NO public Sign Up button. Public access is strictly "Login".
   - Contact section with hours (5:30 AM – 10:30 PM), phone, email, and social links (Strictly no map).
   - Floating WhatsApp and Call buttons.

2. **Member Portal (`/dashboard`)**:
   - App-like mobile experience and desktop layout.
   - Top App Bar with avatar, name, username, active status, and logout.
   - Primary Membership Card with live countdown of days remaining (`X DAYS REMAINING` or `MEMBERSHIP EXPIRED`).
   - Daily Streak (`🔥 X DAY STREAK`) with check-in button and confirmation modal requiring username re-entry and warning.
   - Sunday Rest-Day logic: "Sunday is a rest day. Your streak is safe." Missing Sunday does not break streak.
   - Missed-day alert modal: "You missed Day X. Don't let one missed day become a pattern. Come back stronger today."
   - 18-Month Fitness Journey: Computed from member's actual start date using real calendar months (Completed, Current, Upcoming).
   - Milestones: Bronze (3m), Silver (6m), Gold (12m), Champion (18m). Confetti celebration upon reaching Champion!
   - Invoices Card: View, Print, Download PDF, and WhatsApp share.

3. **Admin Panel (`/admin`)**:
   - Protected by dedicated Admin Login.
   - 10 Dedicated Sidebar Pages:
     - **Dashboard**: Live computed metrics (Total Members, Active Members, Expiring Soon, Expired, Paid Revenue strictly from confirmed paid records, Today's Attendance count). Zero fake numbers.
     - **Members**: Search by name/mobile/username, filter, sort, pagination, and actions (View, Edit, Renew, WhatsApp, Call).
     - **Member Detail Modal**: Comprehensive profile, current membership, membership history, payment records, attendance logs, streaks, and invoices.
     - **Add New Member Modal**: Full Name, Mobile (+91 normalized), Username, Password, Plan & Amount presets, atomic creation, success screen with WhatsApp welcome message.
     - **Memberships**: Dedicated transactions table separate from members, with month/year/plan filters and immutable snapshots.
     - **Renewals**: Grouped by Expiring Today, 3 Days, 7 Days, and Expired. Early renewal calculation preserves remaining days (defaults new start date to current expiry + 1 day). Pre-filled WhatsApp renewal reminders.
     - **Invoices**: Sequential `FP-YYYY-XXXXXX`, search, filter, view, print, download, and WhatsApp share.
     - **Attendance**: Gym-wide check-in logs and date filter.
     - **Enquiries**: Public membership enquiries table (New, Contacted, Converted, Rejected) with Call, WhatsApp, and "Convert to Member" action.
     - **Plans**: Configurable membership plans.
     - **Settings**: Gym profile, phone, WhatsApp, email, address, opening hours.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

## Supabase Deployment

1. Apply `supabase/migrations/001_fit_plus.sql` in your Supabase SQL editor.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env`.
3. Deploy to Vercel or your hosting platform.
