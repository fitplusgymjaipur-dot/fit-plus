import React, { useState } from 'react';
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
  AlertCircle
} from 'lucide-react';
import { AuthService } from '../../lib/auth.js';
import { GymStore } from '../../lib/storage.js';
import AdminDashboard from './AdminDashboard.jsx';
import AdminMembers from './AdminMembers.jsx';
import AdminMemberships from './AdminMemberships.jsx';
import AdminPendingPayments from './AdminPendingPayments.jsx';
import AdminRenewals from './AdminRenewals.jsx';
import AdminInvoices from './AdminInvoices.jsx';
import AdminAttendance from './AdminAttendance.jsx';
import AdminEnquiries from './AdminEnquiries.jsx';
import AdminPlans from './AdminPlans.jsx';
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
  { id: 'Settings', label: 'Settings', icon: Settings }
];

export default function AdminLayout({ navigate }) {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalInitialData, setAddModalInitialData] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [renewingMember, setRenewingMember] = useState(null);

  const pendingPaymentsCount = GymStore.getPendingPayments().length;

  const handleLogout = () => {
    AuthService.logout();
    navigate('public');
  };

  const handleConvertToMember = (enquiry) => {
    setAddModalInitialData(enquiry);
    setShowAddModal(true);
  };

  return (
    <div className="admin-app-layout">
      {/* Admin Sidebar */}
      <aside className={`admin-sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand" onClick={() => navigate('public')}>
          <Dumbbell className="text-green" size={24} />
          <span>FIT <em className="text-green">PLUS</em></span>
        </div>

        <div className="sidebar-badge">OWNER CONSOLE</div>

        <nav className="sidebar-nav-menu">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`sidebar-nav-item ${isActive ? 'nav-item-active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
              >
                <Icon size={18} />
                <span className="flex-1 text-left">{item.label}</span>
                {item.hasBadge && pendingPaymentsCount > 0 && (
                  <span className={`sidebar-count-badge ${isActive ? 'count-badge-inverted' : ''}`}>
                    {pendingPaymentsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-logout-btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-body-area">
        {/* Top Header Bar */}
        <header className="admin-top-bar">
          <div className="flex items-center gap-3">
            <button
              className="admin-mobile-toggle"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
            >
              {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <div className="admin-current-title">{activeTab}</div>
          </div>

          <div className="admin-top-actions">
            <button
              className="btn-primary"
              onClick={() => {
                setAddModalInitialData(null);
                setShowAddModal(true);
              }}
            >
              <Plus size={16} /> Add New Member
            </button>
          </div>
        </header>

        {/* Dynamic Tab Page */}
        <main className="admin-view-content">
          {activeTab === 'Dashboard' && (
            <AdminDashboard
              onNavigateTo={setActiveTab}
              onSelectMember={setSelectedMember}
              onRenewMember={setRenewingMember}
            />
          )}
          {activeTab === 'Members' && (
            <AdminMembers
              onSelectMember={setSelectedMember}
              onRenewMember={setRenewingMember}
            />
          )}
          {activeTab === 'Memberships' && <AdminMemberships />}
          {activeTab === 'Pending Payments' && (
            <AdminPendingPayments onSelectMember={setSelectedMember} />
          )}
          {activeTab === 'Renewals' && (
            <AdminRenewals onRenewMember={setRenewingMember} />
          )}
          {activeTab === 'Invoices' && <AdminInvoices />}
          {activeTab === 'Attendance' && <AdminAttendance />}
          {activeTab === 'Enquiries' && (
            <AdminEnquiries onConvertToMember={handleConvertToMember} />
          )}
          {activeTab === 'Plans' && <AdminPlans />}
          {activeTab === 'Settings' && <AdminSettings />}
        </main>
      </div>

      {/* Add New Member Modal */}
      {showAddModal && (
        <AddMemberModal
          initialData={addModalInitialData}
          onSuccess={() => {
            // Handled
          }}
          onClose={() => {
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
          onClose={() => setSelectedMember(null)}
        />
      )}

      {/* Renew Modal */}
      {renewingMember && (
        <RenewModal
          member={renewingMember}
          onSuccess={() => {
            // Handled
          }}
          onClose={() => setRenewingMember(null)}
        />
      )}
    </div>
  );
}
