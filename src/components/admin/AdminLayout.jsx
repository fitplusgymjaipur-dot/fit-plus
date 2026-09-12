import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Clock3,
  ReceiptText,
  Activity,
  MessageCircle,
  Settings,
  Plus,
  LogOut,
  Dumbbell,
  Menu,
  X,
  CreditCard,
  Loader2,
  Sparkles
} from 'lucide-react';
import { AuthService } from '../../lib/auth.js';
import { GymStore } from '../../lib/storage.js';
import { GYM_NAME } from '../../config/gym.config.js';
import AdminDashboard from './AdminDashboard.jsx';
import AdminMembers from './AdminMembers.jsx';
import AdminMemberships from './AdminMemberships.jsx';
import AdminPendingPayments from './AdminPendingPayments.jsx';
import AdminRenewals from './AdminRenewals.jsx';
import AdminInvoices from './AdminInvoices.jsx';
import AdminAttendance from './AdminAttendance.jsx';
import AdminEnquiries from './AdminEnquiries.jsx';
import AdminPlans from './AdminPlans.jsx';
import AdminHomepageContent from './AdminHomepageContent.jsx';
import AdminSettings from './AdminSettings.jsx';
import AddMemberModal from './AddMemberModal.jsx';
import MemberDetailModal from './MemberDetailModal.jsx';
import RenewModal from './RenewModal.jsx';

const NAV_ITEMS = [
  { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'Members', label: 'Members', icon: Users },
  { id: 'Memberships', label: 'Memberships', icon: ClipboardList },
  { id: 'Pending Payments', label: 'Pending Payments', icon: CreditCard, hasBadge: true },
  { id: 'Renewals', label: 'Renewals', icon: Clock3 },
  { id: 'Invoices', label: 'Invoices', icon: ReceiptText },
  { id: 'Attendance', label: 'Attendance', icon: Activity },
  { id: 'Enquiries', label: 'Enquiries', icon: MessageCircle },
  { id: 'Plans', label: 'Plans', icon: CreditCard },
  { id: 'Homepage CMS', label: 'Homepage CMS', icon: Sparkles },
  { id: 'Settings', label: 'Settings', icon: Settings }
];

export default function AdminLayout({ navigate }) {
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('tab');
      if (t) {
        const matched = NAV_ITEMS.find(n => n.id.toLowerCase() === t.toLowerCase() || n.label.toLowerCase() === t.toLowerCase());
        if (matched) return matched.id;
      }
    } catch {}
    return 'Dashboard';
  });
  const [memberFilter, setMemberFilter] = useState('ALL');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalInitialData, setAddModalInitialData] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [renewingMember, setRenewingMember] = useState(null);

  const triggerRefresh = () => {
    setDataVersion((v) => v + 1);
  };

  const handleNavigateTo = (tab, filter = 'ALL') => {
    setActiveTab(tab);
    if (filter) setMemberFilter(filter);
  };

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      triggerRefresh();
    });
    return unsubscribe;
  }, []);

  const pendingPaymentsCount = GymStore.getPendingPayments().length;

  const handleLogout = () => {
    setLoggingOut(true);
    AuthService.logout();
    navigate('public', true);
  };

  const handleConvertToMember = (enquiry) => {
    setAddModalInitialData(enquiry);
    setShowAddModal(true);
  };

  return (
    <div className="admin-app-layout" style={{ minHeight: '100dvh', backgroundColor: 'var(--bg-canvas, #040711)', position: 'relative' }}>
      {/* Admin Mobile Top Bar (56px Fixed Header as in screenshot) */}
      <header
        className="admin-top-header"
        style={{
          height: '56px',
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          gap: '12px',
          backgroundColor: 'rgba(7, 9, 14, 0.95)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(59, 130, 246, 0.12)',
          position: 'sticky',
          top: 0,
          zIndex: 60,
        }}
      >
        {/* Hamburger — TOP LEFT, mobile only */}
        <button
          type="button"
          className="admin-hamburger-btn"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open Navigation Menu"
          style={{
            height: '36px',
            width: '36px',
            borderRadius: '8px',
            backgroundColor: 'rgba(30, 41, 59, 0.8)',
            border: '1px solid rgba(51, 65, 85, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#CBD5E1',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <Menu size={18} />
        </button>

        {/* Dumbbell Icon in Blue Square */}
        <div
          style={{
            height: '36px',
            width: '36px',
            borderRadius: '8px',
            backgroundColor: 'rgba(59, 130, 246, 0.15)',
            border: '1px solid rgba(59, 130, 246, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#3B82F6',
            fontWeight: 900,
            flexShrink: 0,
            boxShadow: '0 0 15px rgba(59, 130, 246, 0.25)',
          }}
        >
          <Dumbbell size={18} />
        </div>

        {/* Brand & Owner Tag */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '15px', fontWeight: 900, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '-0.01em' }}>
              FIT <span style={{ color: '#3B82F6' }}>PLUS</span>
            </span>
          </div>
          <p style={{ fontSize: '10px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase', margin: 0, letterSpacing: '0.05em' }}>
            Owner Console
          </p>
        </div>

        {/* Header Action Button: Add Member */}
        <button
          type="button"
          onClick={() => {
            setAddModalInitialData(null);
            setShowAddModal(true);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '6px 12px',
            borderRadius: '8px',
            backgroundColor: 'var(--blue, #3B82F6)',
            color: '#ffffff',
            border: 'none',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 0 12px rgba(59, 130, 246, 0.35)',
            flexShrink: 0,
          }}
        >
          <Plus size={14} strokeWidth={3} />
          <span>Add Member</span>
        </button>
      </header>

      {/* Left-side Drawer with Backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(4, 7, 17, 0.85)',
            zIndex: 300,
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
          }}
        />
      )}

      <aside
        className={`admin-desktop-sidebar ${mobileNavOpen ? 'mobile-drawer-open' : ''}`}
      >
        {/* Drawer Header */}
        <div style={{ padding: '20px 16px 14px', borderBottom: '1px solid rgba(59, 130, 246, 0.15)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: '22px', fontWeight: 900, color: '#ffffff' }}>
                FIT <span style={{ color: '#3B82F6' }}>PLUS</span>
              </div>
              <div style={{ fontSize: '11px', color: '#8CA0BA', letterSpacing: '1px' }}>
                OWNER CONSOLE
              </div>
            </div>
            <button
              className="show-on-mobile"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              style={{ background: 'none', border: 'none', color: '#8CA0BA', cursor: 'pointer', padding: 4 }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Quick Add Member button in Sidebar for Desktop and Mobile Drawer */}
          <button
            type="button"
            data-testid="sidebar-add-member-btn"
            onClick={() => {
              setAddModalInitialData(null);
              setShowAddModal(true);
              setMobileNavOpen(false);
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '10px',
              backgroundColor: 'var(--blue, #3B82F6)',
              color: '#ffffff',
              border: 'none',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 0 16px rgba(59, 130, 246, 0.35)',
            }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Add Member</span>
          </button>
        </div>

        {/* Drawer Navigation List */}
        <nav style={{ flex: 1, padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                data-tab-id={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'Members') setMemberFilter('ALL');
                  setMobileNavOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: isActive ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                  color: isActive ? '#3B82F6' : '#E2E8F0',
                  fontSize: '14px',
                  fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={18} color={isActive ? '#3B82F6' : '#8CA0BA'} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.hasBadge && pendingPaymentsCount > 0 && (
                  <span
                    style={{
                      background: '#F59E0B',
                      color: '#000',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: '999px',
                    }}
                  >
                    {pendingPaymentsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Drawer Footer / Sign Out */}
        <div style={{ padding: '16px', borderTop: '1px solid rgba(59, 130, 246, 0.12)' }}>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#EF4444',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
            <span>{loggingOut ? 'Signing Out...' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Dynamic View Content */}
      <main className="admin-main-viewport">
        {activeTab === 'Dashboard' && (
          <AdminDashboard
            key={dataVersion}
            onNavigateTo={handleNavigateTo}
            onSelectMember={setSelectedMember}
            onRenewMember={setRenewingMember}
          />
        )}
        {activeTab === 'Members' && (
          <AdminMembers
            key={dataVersion}
            initialFilter={memberFilter}
            onSelectMember={setSelectedMember}
            onRenewMember={setRenewingMember}
          />
        )}
        {activeTab === 'Memberships' && (
          <AdminMemberships key={dataVersion} onSelectMember={setSelectedMember} />
        )}
        {activeTab === 'Pending Payments' && (
          <AdminPendingPayments key={dataVersion} onSelectMember={setSelectedMember} />
        )}
        {activeTab === 'Renewals' && (
          <AdminRenewals key={dataVersion} onRenewMember={setRenewingMember} />
        )}
        {activeTab === 'Invoices' && <AdminInvoices key={dataVersion} />}
        {activeTab === 'Attendance' && <AdminAttendance key={dataVersion} />}
        {activeTab === 'Enquiries' && (
          <AdminEnquiries onConvertToMember={handleConvertToMember} />
        )}
        {activeTab === 'Plans' && <AdminPlans />}
        {activeTab === 'Homepage CMS' && <AdminHomepageContent />}
        {activeTab === 'Settings' && <AdminSettings />}
      </main>

      {/* Admin Mobile Bottom Navigation (Strict 3-Tab Console Bar from screenshot) */}
      <nav
        className="admin-mobile-bottom-nav"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          backgroundColor: 'rgba(9, 13, 22, 0.96)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderTop: '1px solid rgba(30, 41, 59, 0.9)',
          padding: '8px 24px 20px',
        }}
      >
        <div style={{ maxWidth: '448px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', textAlign: 'center', alignItems: 'center' }}>
          {/* Tab 1: Dashboard */}
          <button
            type="button"
            onClick={() => setActiveTab('Dashboard')}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              color: activeTab === 'Dashboard' ? '#3B82F6' : '#64748B',
            }}
          >
            <div style={{ position: 'relative' }}>
              <LayoutDashboard size={22} strokeWidth={activeTab === 'Dashboard' ? 2.4 : 1.8} />
              {activeTab === 'Dashboard' && (
                <span style={{ position: 'absolute', bottom: '-4px', left: '50%', transform: 'translateX(-50%)', width: '5px', height: '5px', backgroundColor: '#3B82F6', borderRadius: '50%', boxShadow: '0 0 6px #3B82F6' }} />
              )}
            </div>
            <span style={{ fontSize: '11px', fontWeight: activeTab === 'Dashboard' ? 700 : 500 }}>Dashboard</span>
          </button>

          {/* Tab 2: Plans CMS */}
          <button
            type="button"
            onClick={() => setActiveTab('Plans')}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              color: activeTab === 'Plans' ? '#3B82F6' : '#64748B',
            }}
          >
            <div style={{ position: 'relative' }}>
              <ClipboardList size={22} strokeWidth={activeTab === 'Plans' ? 2.4 : 1.8} />
              {activeTab === 'Plans' && (
                <span style={{ position: 'absolute', bottom: '-4px', left: '50%', transform: 'translateX(-50%)', width: '5px', height: '5px', backgroundColor: '#3B82F6', borderRadius: '50%', boxShadow: '0 0 6px #3B82F6' }} />
              )}
            </div>
            <span style={{ fontSize: '11px', fontWeight: activeTab === 'Plans' ? 700 : 500 }}>Plans CMS</span>
          </button>

          {/* Tab 3: Members */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('Members');
              setMemberFilter('ALL');
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              color: activeTab === 'Members' ? '#3B82F6' : '#64748B',
            }}
          >
            <div style={{ position: 'relative' }}>
              <Users size={22} strokeWidth={activeTab === 'Members' ? 2.4 : 1.8} />
              {activeTab === 'Members' && (
                <span style={{ position: 'absolute', bottom: '-4px', left: '50%', transform: 'translateX(-50%)', width: '5px', height: '5px', backgroundColor: '#3B82F6', borderRadius: '50%', boxShadow: '0 0 6px #3B82F6' }} />
              )}
            </div>
            <span style={{ fontSize: '11px', fontWeight: activeTab === 'Members' ? 700 : 500 }}>Members</span>
          </button>
        </div>

        {/* iOS Home Indicator Bar */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
          <div style={{ width: '128px', height: '4px', backgroundColor: 'rgba(100, 116, 139, 0.4)', borderRadius: '999px' }} />
        </div>
      </nav>

      {/* Add New Member Modal */}
      {showAddModal && (
        <AddMemberModal
          initialData={addModalInitialData}
          onSuccess={(created) => {
            triggerRefresh();
            if (created && (created.member || created.profile)) {
              setShowAddModal(false);
              setAddModalInitialData(null);
              setSelectedMember(created.member || created.profile);
            }
          }}
          onSelectMember={(m) => {
            triggerRefresh();
            setShowAddModal(false);
            setAddModalInitialData(null);
            setSelectedMember(m);
          }}
          onClose={() => {
            triggerRefresh();
            setShowAddModal(false);
            setAddModalInitialData(null);
          }}
        />
      )}

      {/* Member Detail Dossier Modal */}
      {selectedMember && (
        <MemberDetailModal
          member={selectedMember}
          onRenewClick={setRenewingMember}
          onClose={() => {
            setSelectedMember(null);
            triggerRefresh();
          }}
        />
      )}

      {/* Renew Modal */}
      {renewingMember && (
        <RenewModal
          member={renewingMember}
          onSuccess={() => {
            triggerRefresh();
            setRenewingMember(null);
          }}
          onSelectMember={(m) => {
            triggerRefresh();
            setRenewingMember(null);
            setSelectedMember(m);
          }}
          onClose={() => setRenewingMember(null)}
        />
      )}
    </div>
  );
}
