import React, { useState, useEffect } from 'react';
import { Dumbbell, LogOut, Phone, MessageCircle, AlertCircle, Clock, RefreshCw, X } from 'lucide-react';
import { AuthService } from '../../lib/auth.js';
import { GymStore } from '../../lib/storage.js';
import { calculateStreak } from '../../lib/streak.js';
import { getMembershipStatus, getDaysRemaining } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { generate18MonthJourney } from '../../lib/journey.js';
import { buildRenewalWhatsAppUrl, buildGeneralWhatsAppUrl } from '../../lib/whatsapp.js';

import MembershipCard from './MembershipCard.jsx';
import DailyStreak from './DailyStreak.jsx';
import FitnessJourney from './FitnessJourney.jsx';
import BadgesGrid from './BadgesGrid.jsx';
import MemberInvoices from './MemberInvoices.jsx';
import MissedDayModal from './MissedDayModal.jsx';
import CheckInSuccessModal from '../modals/CheckInSuccessModal.jsx';
import MilestoneCelebrationModal from '../modals/MilestoneCelebrationModal.jsx';

export default function MemberDashboard({ navigate }) {
  const session = AuthService.getSession();
  const [profile, setProfile] = useState(null);
  const [membership, setMembership] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [streakData, setStreakData] = useState(null);
  const [missedDayAlert, setMissedDayAlert] = useState(null);
  const [checkInCelebration, setCheckInCelebration] = useState(null);
  const [milestoneCelebration, setMilestoneCelebration] = useState(null);
  const [showExpiryModal, setShowExpiryModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadMemberData = () => {
    if (!session || session.role !== 'member') {
      navigate('login');
      return;
    }

    const p = GymStore.findProfileById(session.userId);
    if (!p) {
      AuthService.logout();
      navigate('login');
      return;
    }

    const curMem = GymStore.getCurrentMembershipForUser(p.id);
    const userInvs = GymStore.getUserInvoices(p.id);
    const attendanceLogs = GymStore.getUserAttendance(p.id);
    const streak = calculateStreak(attendanceLogs);

    setProfile(p);
    setMembership(curMem);
    setInvoices(userInvs);
    setStreakData(streak);

    if (streak.missedDay) {
      setMissedDayAlert(streak.missedDay);
    }

    // Check for newly unlocked milestones that haven't been celebrated yet
    const journey = generate18MonthJourney(curMem?.start_date || p.created_at);
    const alreadyCelebrated = GymStore.getCelebratedMilestones(p.id);

    const milestoneKeys = ['bronze', 'silver', 'gold', 'champion'];
    for (const k of milestoneKeys) {
      if (journey.badges[k] && !alreadyCelebrated.includes(k)) {
        setMilestoneCelebration(k);
        GymStore.recordMilestoneCelebrated(p.id, k);
        break;
      }
    }

    // Check for subtle expiry warning popup (once per session)
    if (curMem) {
      const days = getDaysRemaining(curMem.end_date);
      const hasWarned = sessionStorage.getItem('fitplus_expiry_warned');
      if (days >= 0 && days <= 7 && !hasWarned) {
        setShowExpiryModal(true);
        sessionStorage.setItem('fitplus_expiry_warned', 'true');
      }
    }

    setLoading(false);
  };

  useEffect(() => {
    loadMemberData();
  }, []);

  const handleCheckIn = (confirmedUsername) => {
    if (!profile) return;
    try {
      GymStore.checkInUser(profile.id, confirmedUsername);

      // Re-read attendance to get updated streak count
      const updatedLogs = GymStore.getUserAttendance(profile.id);
      const updatedStreak = calculateStreak(updatedLogs);

      // Launch Large Celebratory Popup
      setCheckInCelebration({
        member: profile,
        streakCount: updatedStreak.currentStreak,
        startDate: membership?.start_date || profile.created_at
      });

      loadMemberData();
    } catch (err) {
      alert(err.message || 'Check-in failed');
    }
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate('public');
  };

  if (loading || !profile) {
    return (
      <div className="dashboard-loading-screen">
        <div className="loading-spinner" />
        <p>Loading Member Dashboard...</p>
      </div>
    );
  }

  const daysRemaining = membership ? getDaysRemaining(membership.end_date) : 0;
  const isExpiringSoon = daysRemaining >= 0 && daysRemaining <= 7;
  const hasPendingBalance = Number(membership?.balance_amount || 0) > 0;

  return (
    <div className="member-dashboard-app">
      {/* Top App Bar */}
      <header className="app-top-bar">
        <div className="app-bar-left">
          <div className="app-brand" onClick={() => navigate('public')}>
            <Dumbbell className="text-green" size={20} />
            <span>FIT <em>PLUS</em></span>
          </div>
        </div>

        <div className="app-bar-center">
          <div className="app-member-badge">
            <div className="avatar-circle">
              {profile.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="app-member-text">
              <strong className="app-member-name">{profile.full_name}</strong>
              <small className="app-member-username">@{profile.username}</small>
            </div>
          </div>
        </div>

        <div className="app-bar-right">
          <button className="btn-app-logout" onClick={handleLogout} title="Sign Out">
            <LogOut size={16} />
            <span className="logout-text">Logout</span>
          </button>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="app-main-content">
        <div className="app-welcome-banner">
          <span className="eyebrow">ATHLETE ECOSYSTEM</span>
          <h1 className="app-greeting">
            Stay consistent, <i className="text-green">{profile.full_name.split(' ')[0]}.</i>
          </h1>
        </div>

        {/* 1. Pending Balance Alert Card (If member has outstanding dues) */}
        {hasPendingBalance && (
          <div className="pending-payment-member-card mb-4 animate-rise-1">
            <div className="flex items-start gap-3">
              <AlertCircle size={22} className="text-orange flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="text-xs uppercase font-mono tracking-wider text-orange font-bold block">
                  PAYMENT PENDING
                </span>
                <p className="text-sm mt-0.5">
                  Amount Remaining: <strong className="font-mono text-orange">{formatCurrency(membership.balance_amount)}</strong>.
                  Your membership is active, but <strong>{formatCurrency(membership.balance_amount)}</strong> remains unpaid. Contact Fit Plus to complete your payment.
                </p>
                <div className="flex gap-2 mt-2">
                  <a
                    href={buildGeneralWhatsAppUrl(`Hi Fit Plus, I want to clear my pending balance of ${formatCurrency(membership.balance_amount)} for ${membership.plan_name_snapshot}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary-xs"
                  >
                    <MessageCircle size={13} /> WhatsApp Fit Plus
                  </a>
                  <a
                    href="tel:+919999999999"
                    className="btn-ghost-xs"
                  >
                    <Phone size={13} /> Call Fit Plus
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Primary Row: Membership Card & Daily Streak */}
        <div className="dashboard-top-grid">
          <MembershipCard
            membership={membership}
            profile={profile}
          />

          <DailyStreak
            streakData={streakData}
            profile={profile}
            onCheckInSuccess={handleCheckIn}
          />
        </div>

        {/* 18-Month Journey Row */}
        <div className="dashboard-middle-row">
          <FitnessJourney
            startDate={membership?.start_date || profile.created_at}
          />
        </div>

        {/* Lower Row: Badges & Invoices */}
        <div className="dashboard-bottom-grid">
          <BadgesGrid
            startDate={membership?.start_date || profile.created_at}
          />

          <MemberInvoices
            invoices={invoices}
            member={profile}
          />
        </div>
      </main>

      {/* Celebratory Check-In Modal (5-second auto fade out) */}
      {checkInCelebration && (
        <CheckInSuccessModal
          member={checkInCelebration.member}
          streakCount={checkInCelebration.streakCount}
          startDate={checkInCelebration.startDate}
          onClose={() => setCheckInCelebration(null)}
        />
      )}

      {/* Milestone Splash Modal (Only once per newly unlocked milestone) */}
      {milestoneCelebration && (
        <MilestoneCelebrationModal
          milestoneId={milestoneCelebration}
          onClose={() => setMilestoneCelebration(null)}
        />
      )}

      {/* Missed Day Alert Modal */}
      {missedDayAlert && (
        <MissedDayModal
          missedDayNumber={missedDayAlert}
          onClose={() => setMissedDayAlert(null)}
        />
      )}

      {/* Subtle Expiry Reminder Modal */}
      {showExpiryModal && (
        <div className="modal-overlay" onClick={() => setShowExpiryModal(false)}>
          <div className="modal-card max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <Clock size={36} className="text-orange mx-auto mb-2" />
            <span className="eyebrow text-orange">EXPIRY NOTICE</span>
            <h3 className="modal-title">Membership Ending Soon</h3>
            <p className="text-sm text-muted mt-1">
              You have <strong className="text-orange">{daysRemaining} days remaining</strong> on your {membership?.plan_name_snapshot} plan.
              Renew your membership to keep your momentum going.
            </p>

            <div className="flex flex-col gap-2 mt-4">
              <a
                href={buildRenewalWhatsAppUrl({
                  memberName: profile.full_name,
                  memberMobile: profile.mobile,
                  planName: membership?.plan_name_snapshot,
                  finalAmount: membership?.final_amount,
                  expiryDate: membership?.end_date
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary w-full"
                onClick={() => setShowExpiryModal(false)}
              >
                <RefreshCw size={15} /> RENEW MEMBERSHIP
              </a>
              <button
                className="btn-ghost w-full"
                onClick={() => setShowExpiryModal(false)}
              >
                LATER
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
