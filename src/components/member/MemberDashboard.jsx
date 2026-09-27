import React, { useState, useEffect, useCallback } from 'react';
import { Dumbbell, LogOut, Phone, MessageCircle, AlertCircle, Clock, RefreshCw, Megaphone, X, Loader2 } from 'lucide-react';
import { AuthService } from '../../lib/auth.js';
import { GymStore } from '../../lib/storage.js';
import { calculateStreak, isGymDayClosed } from '../../lib/streak.js';
import { getMembershipStatus, getDaysRemaining, formatDate } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { generate18MonthJourney } from '../../lib/journey.js';
import { buildMemberRenewalRequestWhatsAppUrl, buildGeneralWhatsAppUrl, getOwnerTelUrl } from '../../lib/whatsapp.js';
import { supabase } from '../../lib/supabase.js';

const isBrowser = typeof window !== 'undefined';

import MembershipCard from './MembershipCard.jsx';
import DailyStreak from './DailyStreak.jsx';
import FitnessJourney from './FitnessJourney.jsx';
import BadgesGrid from './BadgesGrid.jsx';
import MemberInvoices from './MemberInvoices.jsx';
import MemberNotifications from './MemberNotifications.jsx';
import MissedDayModal from './MissedDayModal.jsx';
import CheckInSuccessModal from '../modals/CheckInSuccessModal.jsx';
import MilestoneCelebrationModal from '../modals/MilestoneCelebrationModal.jsx';
import MemberSplashModal from '../modals/MemberSplashModal.jsx';
import ProfilePhotoViewerModal from '../common/ProfilePhotoViewerModal.jsx';
import BottomTabBar from '../common/BottomTabBar.jsx';
import Avatar from '../common/Avatar.jsx';

export default function MemberDashboard({ navigate }) {
  const session = AuthService.getMemberSession();
  const initialProfile = session?.role === 'member' ? GymStore.findProfileById(session.userId) : null;
  const initialMem = initialProfile ? GymStore.getCurrentMembershipForUser(initialProfile.id) : null;
  const initialInvs = initialProfile ? GymStore.getUserInvoices(initialProfile.id) : [];
  const initialAttendance = initialProfile ? GymStore.getUserAttendance(initialProfile.id) : [];
  const initialStreak = calculateStreak(initialAttendance);
  const initialNotifs = initialProfile ? GymStore.getUserNotifications(initialProfile.id) : [];
  const initialSplash = initialProfile ? GymStore.getActiveMemberSplash(initialProfile.id) : null;

  const [profile, setProfile] = useState(initialProfile);
  const [membership, setMembership] = useState(initialMem);
  const [invoices, setInvoices] = useState(initialInvs);
  const [attendance, setAttendance] = useState(initialAttendance);
  const [notifications, setNotifications] = useState(initialNotifs);
  const [activeSplash, setActiveSplash] = useState(initialSplash);
  const [streakData, setStreakData] = useState(initialStreak);
  const [settings, setSettings] = useState(() => GymStore.getSettings());
  const [missedDayAlert, setMissedDayAlert] = useState(null);
  const [checkInCelebration, setCheckInCelebration] = useState(null);
  const [milestoneCelebration, setMilestoneCelebration] = useState(null);
  const [showExpiryModal, setShowExpiryModal] = useState(false);
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(() => {
    return !sessionStorage.getItem('fitplus_announcement_dismissed');
  });
  const [showPhotoViewer, setShowPhotoViewer] = useState(false);
  const [loading, setLoading] = useState(!initialProfile);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleCloseCelebration = useCallback(() => {
    setCheckInCelebration(null);
  }, []);

  const loadMemberData = useCallback(() => {
    const curSession = AuthService.getMemberSession();
    if (!curSession || curSession.role !== 'member') {
      navigate('login', true);
      return;
    }

    const p = GymStore.findProfileById(curSession.userId);
    if (!p) {
      // Backend fetch in progress; avoid immediate premature logout
      return;
    }

    const curMem = GymStore.getCurrentMembershipForUser(p.id);
    const userInvs = GymStore.getUserInvoices(p.id);
    const attendanceLogs = GymStore.getUserAttendance(p.id);
    const userNotifs = GymStore.getUserNotifications(p.id);
    const gymSettings = GymStore.getSettings();
    const splash = GymStore.getActiveMemberSplash(p.id);
    let resolvedSplash = splash;
    if (!resolvedSplash && gymSettings?.member_splash?.active) {
      const globalDismissed = sessionStorage.getItem('fitplus_member_global_splash_dismissed');
      if (!globalDismissed) {
        resolvedSplash = {
          id: 'global_member_splash',
          type: 'general',
          title: gymSettings.member_splash.headline || 'Official Notice',
          message: gymSettings.member_splash.subtitle || '',
          image_url: gymSettings.member_splash.image_url,
          duration: gymSettings.member_splash.duration || 7
        };
      }
    }
    const streak = calculateStreak(attendanceLogs, gymSettings, p.journey_start_date || p.created_at);

    setProfile(p);
    setMembership(curMem);
    setInvoices(userInvs);
    setAttendance(attendanceLogs);
    setNotifications(userNotifs);
    setStreakData(streak);
    setSettings(gymSettings);

    // Splash announcement resolution
    if (resolvedSplash) {
      const isGlobal = resolvedSplash.id === 'global_member_splash';
      const isDismissed = isGlobal 
        ? sessionStorage.getItem('fitplus_member_global_splash_dismissed')
        : sessionStorage.getItem('fitplus_splash_dismissed');

      if (!isDismissed) {
        setActiveSplash(resolvedSplash);
      } else {
        setActiveSplash(null);
      }
    } else {
      setActiveSplash(null);
    }

    const missedSeen = sessionStorage.getItem(`fitplus_missed_day_seen_${p.id}`);
    if (streak.missedDay && !missedSeen) {
      setMissedDayAlert(streak.missedDay);
    }

    // Check for newly unlocked milestones that haven't been celebrated yet
    // Journey start is strictly anchored to member join date, independent of renewals
    const journey = generate18MonthJourney(p.journey_start_date || p.created_at, attendanceLogs);
    const alreadyCelebrated = GymStore.getCelebratedMilestones(p.id);

    const milestoneKeys = ['bronze', 'silver', 'gold', 'champion'];
    for (const k of milestoneKeys) {
      if (journey.badges[k] && !alreadyCelebrated.includes(k)) {
        setMilestoneCelebration(k);
        GymStore.recordMilestoneCelebrated(p.id, k);
        break;
      }
    }

    // Check for expired membership splash or subtle expiry warning popup (once per session)
    if (curMem) {
      const days = getDaysRemaining(curMem.end_date);
      if (days <= 0) {
        const hasExpiredWarned = sessionStorage.getItem('fitplus_expired_splash_dismissed');
        if (!hasExpiredWarned) {
          setShowExpiredModal(true);
        }
      } else {
        const hasWarned = sessionStorage.getItem('fitplus_expiry_warned');
        if (days <= (gymSettings.reminder_days_threshold || 7) && !hasWarned) {
          setShowExpiryModal(true);
          sessionStorage.setItem('fitplus_expiry_warned', 'true');
        }
      }
    }

    setLoading(false);
  }, [navigate]);

  useEffect(() => {
    const curSession = AuthService.getMemberSession();
    if (!curSession || curSession.role !== 'member') {
      navigate('login', true);
      return;
    }

    // First load what's currently in memory
    loadMemberData();

    // Fetch fresh member data from backend Supabase
    GymStore.fetchMemberData(curSession.userId).then((serverData) => {
      if (!serverData && !GymStore.findProfileById(curSession.userId)) {
        AuthService.logoutMember();
        navigate('login', true);
      } else {
        loadMemberData();
      }
    });

    // Subscribe to GymStore for live updates
    const unsubscribe = GymStore.subscribe(() => {
      loadMemberData();
    });
    return unsubscribe;
  }, [loadMemberData, navigate]);

  const handleCheckIn = async (confirmedUsername) => {
    if (!profile) return false;
    if (!membership || daysRemaining <= 0) {
      alert('Your membership has expired. Please renew your membership to continue tracking attendance.');
      return false;
    }
    try {
      const result = await GymStore.checkInUser(profile.id, confirmedUsername);

      // Re-read attendance immediately
      const updatedLogs = GymStore.getUserAttendance(profile.id);
      const updatedStreak = calculateStreak(updatedLogs, settings, profile.journey_start_date || profile.created_at);

      setAttendance([...updatedLogs]);
      setStreakData(updatedStreak);

      // Launch Large Celebratory Popup
      setCheckInCelebration({
        member: profile,
        streakCount: updatedStreak.currentStreak,
        dayNumber: result.dayNumber,
        startDate: journeyStartDate
      });

      loadMemberData();
      return true;
    } catch (err) {
      console.error('Check-in error:', err);
      throw err;
    }
  };

  const handleDismissNotification = (notifId) => {
    GymStore.dismissNotification(notifId);
    if (profile) {
      setNotifications(GymStore.getUserNotifications(profile.id));
    }
  };

  const handleLogout = () => {
    setLoggingOut(true);
    AuthService.logout();
    navigate('public', true);
  };

  const dismissAnnouncement = () => {
    setShowAnnouncement(false);
    sessionStorage.setItem('fitplus_announcement_dismissed', 'true');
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
  const isExpired = !membership || daysRemaining <= 0;
  const isClosedToday = isGymDayClosed(new Date(), settings);
  const journeyStartDate = profile?.journey_start_date || profile?.created_at || new Date().toISOString();

  const handleCloseSplash = () => {
    sessionStorage.setItem('fitplus_splash_dismissed', 'true');
    if (activeSplash) {
      if (activeSplash.id === 'global_member_splash') {
        sessionStorage.setItem('fitplus_member_global_splash_dismissed', 'true');
      } else if (activeSplash.id !== 'db_fetched_splash' && profile) {
        GymStore.dismissMemberSplash(activeSplash.id, profile.id);
      }
      setActiveSplash(null);
    }
  };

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
          <div
            className="app-member-badge"
            title={`@${profile.username}`}
          >
            <Avatar
              src={profile.avatar_url}
              name={profile.full_name}
              size="sm"
              onClick={() => profile.avatar_url && setShowPhotoViewer(true)}
            />
            <div className="app-member-text">
              <strong className="app-member-name">{profile.full_name}</strong>
              <small className="app-member-username">@{profile.username}</small>
            </div>
          </div>
        </div>

        <div className="app-bar-right">
          <button
            className="btn-app-logout"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Sign Out"
          >
            {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
            <span className="logout-text">{loggingOut ? 'Signing out...' : 'Logout'}</span>
          </button>
        </div>
      </header>

      {/* Main Dashboard Container */}
      <main className="app-main-content">
        {/* Gym Announcement Banner (Owner Configurable) */}
        {settings?.announcement_active && settings?.member_announcement && showAnnouncement && (
          <div className="gym-announcement-banner mb-4 animate-rise-1">
            <div className="flex items-center gap-3 flex-1">
              <div className="announcement-icon-disc">
                <Megaphone size={16} className="text-green" />
              </div>
              <div className="announcement-text-block">
                <span className="announcement-tag">GYM ANNOUNCEMENT</span>
                <p className="announcement-message">{settings.member_announcement}</p>
              </div>
            </div>
            <button
              className="announcement-dismiss-btn"
              onClick={dismissAnnouncement}
              title="Dismiss announcement"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="app-welcome-banner">
          <span className="eyebrow">ATHLETE ECOSYSTEM</span>
          <h1 className="app-greeting">
            Stay consistent, <i className="text-green">{(profile.full_name || 'Athlete').split(' ')[0]}.</i>
          </h1>
        </div>

        {/* Missed-Days Banner (FIX 4) */}
        {!isExpired && streakData?.missedDay > 0 && !streakData?.checkedInToday && (
          <div className="missed-days-banner mb-4 animate-rise-1" style={{
            backgroundColor: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '12px',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}>
            <span style={{ fontSize: '20px', lineHeight: 1 }}>💪</span>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#F59E0B' }}>
                {streakData.missedDay === 1
                  ? 'You missed 1 day — get back on track! 💪'
                  : `You missed ${streakData.missedDay} days — streak reset but your journey continues!`}
              </p>
            </div>
          </div>
        )}

        {/* 1A. Expiring Soon Alert Banner */}
        {membership && daysRemaining > 0 && daysRemaining <= 7 && (
          <div className="pending-payment-member-card mb-4 animate-rise-1">
            <div className="flex items-start gap-3">
              <Clock size={22} className="text-orange flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase font-mono tracking-wider text-orange font-bold block">
                    MEMBERSHIP EXPIRING SOON
                  </span>
                  <span className="status-pill pill-expiring_soon font-mono font-bold text-xs">
                    [{daysRemaining === 1 ? '1 DAY LEFT' : `${daysRemaining} DAYS LEFT`}]
                  </span>
                </div>
                <p className="text-sm mt-1">
                  Your Fit Plus membership expires on <strong>{formatDate(membership.end_date)}</strong>. Renew your membership to continue your fitness journey.
                </p>
                <div className="flex gap-2 mt-2">
                  <a
                    href={buildMemberRenewalRequestWhatsAppUrl({ name: profile.full_name, username: profile.username })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary-xs"
                  >
                    <RefreshCw size={13} /> RENEW MEMBERSHIP
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 1B. Expired Membership Alert Banner (FIX 5) */}
        {isExpired && (
          <div className="membership-expired-alert-banner mb-4 animate-rise-1" style={{
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            border: '1.5px solid rgba(239, 68, 68, 0.45)',
            borderRadius: '16px',
            padding: '18px 20px',
          }}>
            <div className="flex items-start gap-3">
              <AlertCircle size={26} className="text-red flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="text-xs uppercase font-mono tracking-wider text-red font-bold block">
                  MEMBERSHIP EXPIRED
                </span>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff', margin: '4px 0 6px', lineHeight: 1.3 }}>
                  Your membership has expired. Renew to continue your champion journey. 🏆
                </h3>
                <p className="text-sm" style={{ color: '#CBD5E1', margin: '0 0 12px' }}>
                  {membership?.end_date ? `Expired on ${formatDate(membership.end_date)}. ` : ''}Your journey progress and badges are preserved.
                </p>
                <div>
                  <a
                    href={buildMemberRenewalRequestWhatsAppUrl({ name: profile.full_name, username: profile.username })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary-xs"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '10px 18px',
                      fontSize: '13px',
                      fontWeight: 700,
                      backgroundColor: '#25D366',
                      color: '#040711',
                      border: 'none',
                      borderRadius: '10px',
                      textDecoration: 'none',
                    }}
                  >
                    <MessageCircle size={15} color="#040711" />
                    <span>Renew via WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. Pending Balance Alert Card (If member has outstanding dues) */}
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
                    href={getOwnerTelUrl()}
                    className="btn-ghost-xs"
                    title={`Call ${settings?.phone || ''}`}
                  >
                    <Phone size={13} /> Call Fit Plus
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. Official Gym Owner Notifications Feed */}
        <MemberNotifications
          notifications={notifications}
          onDismiss={handleDismissNotification}
        />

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
            isExpired={isExpired}
            isClosedToday={isClosedToday}
          />
        </div>

        {/* 18-Month Journey Row (Strictly tied to attendance check-ins) */}
        <div className="dashboard-middle-row">
          <FitnessJourney
            key={`journey-${attendance.length}-${attendance.map(a => a.check_in_date).join('_')}`}
            startDate={journeyStartDate}
            attendanceRecords={attendance}
            isExpired={isExpired}
            username={profile.username || profile.full_name}
            onRenew={() => window.open(buildMemberRenewalRequestWhatsAppUrl({ name: profile.full_name, username: profile.username }), '_blank', 'noopener,noreferrer')}
          />
        </div>

        {/* Lower Row: Badges & Invoices */}
        <div className="dashboard-bottom-grid">
          <BadgesGrid
            startDate={journeyStartDate}
            attendanceRecords={attendance}
          />

          <MemberInvoices
            invoices={invoices}
            member={profile}
          />
        </div>
      </main>

      {/* Official In-App Member Splash Announcement (Auto-fades after ~10s with large X close) */}
      {activeSplash && (
        <MemberSplashModal
          splash={activeSplash}
          onClose={handleCloseSplash}
        />
      )}

      {/* Celebratory Check-In Modal (5-second auto fade out) */}
      {checkInCelebration && (
        <CheckInSuccessModal
          member={checkInCelebration.member}
          streakCount={checkInCelebration.streakCount}
          startDate={checkInCelebration.startDate}
          attendanceRecords={attendance}
          onClose={handleCloseCelebration}
        />
      )}

      {/* Lightbox Profile Photo Viewer (View Only for Members) */}
      {showPhotoViewer && profile?.avatar_url && (
        <ProfilePhotoViewerModal
          photoUrl={profile.avatar_url}
          name={profile.full_name}
          username={profile.username}
          onClose={() => setShowPhotoViewer(false)}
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
          onClose={() => {
            try {
              if (profile?.id) sessionStorage.setItem(`fitplus_missed_day_seen_${profile.id}`, 'true');
            } catch {}
            setMissedDayAlert(null);
          }}
        />
      )}

      {/* Official Expired Membership Splash Modal */}
      {showExpiredModal && (
        <div className="modal-overlay" onClick={() => {
          sessionStorage.setItem('fitplus_expired_splash_dismissed', 'true');
          setShowExpiredModal(false);
        }}>
          <div className="modal-card max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => {
              sessionStorage.setItem('fitplus_expired_splash_dismissed', 'true');
              setShowExpiredModal(false);
            }}>
              <X size={20} />
            </button>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.15)', border: '1.5px solid rgba(239, 68, 68, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
              <AlertCircle size={32} className="text-red" />
            </div>
            <span className="eyebrow text-red">MEMBERSHIP EXPIRED</span>
            <h3 className="modal-title">Renew Your Membership</h3>
            <p className="text-sm text-muted mt-2" style={{ lineHeight: 1.5 }}>
              Your Fit Plus membership expired on <strong style={{ color: '#F0F6FC' }}>{formatDate(membership?.end_date)}</strong>. Renew your plan to continue training and keep building your fitness streak.
            </p>

            <div className="flex flex-col gap-2.5 mt-5">
              <a
                href={buildMemberRenewalRequestWhatsAppUrl({ name: profile.full_name, username: profile.username })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary w-full"
                style={{ backgroundColor: '#3B82F6', minHeight: '46px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontWeight: 700 }}
                onClick={() => {
                  sessionStorage.setItem('fitplus_expired_splash_dismissed', 'true');
                  setShowExpiredModal(false);
                }}
              >
                <RefreshCw size={16} /> ENQUIRE NOW / RENEW
              </a>
              <button
                className="btn-ghost w-full"
                style={{ minHeight: '42px', fontSize: '13px' }}
                onClick={() => {
                  sessionStorage.setItem('fitplus_expired_splash_dismissed', 'true');
                  setShowExpiredModal(false);
                }}
              >
                View Dashboard
              </button>
            </div>
          </div>
        </div>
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
                href={buildMemberRenewalRequestWhatsAppUrl({ name: profile.full_name, username: profile.username })}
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

      <BottomTabBar
        activeTab="profile"
        onTabChange={(tabId) => {
          if (tabId === 'home') {
            navigate('public');
          } else if (tabId === 'plans') {
            navigate('public');
          } else if (tabId === 'profile') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
      />
    </div>
  );
}
