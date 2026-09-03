import React, { useState } from 'react';
import { Dumbbell, Menu, X, ArrowRight, UserCheck, LayoutDashboard, LogOut } from 'lucide-react';
import { AuthService } from '../../lib/auth';

export default function Navbar({ navigate, currentView }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const session = AuthService.getSession();

  const handleNavClick = (sectionId) => {
    setMobileOpen(false);
    if (currentView !== 'public') {
      navigate('public');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate('public');
  };

  return (
    <nav className="navbar-container">
      <div className="navbar-inner">
        {/* Brand Logo */}
        <div className="brand" onClick={() => navigate('public')}>
          <Dumbbell className="brand-icon" />
          <span>FIT <em className="brand-accent">PLUS</em></span>
        </div>

        {/* Desktop Navigation Links */}
        <div className="navbar-links">
          <button className="nav-link" onClick={() => handleNavClick('home')}>Home</button>
          <button className="nav-link" onClick={() => handleNavClick('about')}>About</button>
          <button className="nav-link" onClick={() => handleNavClick('memberships')}>Memberships</button>
          <button className="nav-link" onClick={() => handleNavClick('facilities')}>Facilities</button>
          <button className="nav-link" onClick={() => handleNavClick('gallery')}>Gallery</button>
          <button className="nav-link" onClick={() => handleNavClick('contact')}>Contact</button>
        </div>

        {/* Right Action: Strictly LOGIN (NO SIGN UP) or Active Session Controls */}
        <div className="navbar-actions">
          {session && session.role === 'member' ? (
            <div className="nav-user-cluster">
              <span className="nav-user-name">
                <UserCheck size={14} className="text-green" /> {session.fullName || session.username}
              </span>
              <button className="btn-primary-sm" onClick={() => navigate('dashboard')}>
                <LayoutDashboard size={14} /> My Dashboard
              </button>
              <button className="btn-ghost-icon" title="Logout" onClick={handleLogout}>
                <LogOut size={16} />
              </button>
            </div>
          ) : session && session.role === 'admin' ? (
            <div className="nav-user-cluster">
              <span className="nav-user-name text-green">Owner Admin</span>
              <button className="btn-primary-sm" onClick={() => navigate('admin')}>
                <LayoutDashboard size={14} /> Owner Console
              </button>
              <button className="btn-ghost-icon" title="Logout" onClick={handleLogout}>
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button className="btn-login" onClick={() => navigate('login')}>
              Login <ArrowRight size={15} />
            </button>
          )}

          {/* Mobile Menu Button */}
          <button className="mobile-menu-btn" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="mobile-drawer">
          <button className="mobile-drawer-link" onClick={() => handleNavClick('home')}>Home</button>
          <button className="mobile-drawer-link" onClick={() => handleNavClick('about')}>About</button>
          <button className="mobile-drawer-link" onClick={() => handleNavClick('memberships')}>Memberships</button>
          <button className="mobile-drawer-link" onClick={() => handleNavClick('facilities')}>Facilities</button>
          <button className="mobile-drawer-link" onClick={() => handleNavClick('gallery')}>Gallery</button>
          <button className="mobile-drawer-link" onClick={() => handleNavClick('contact')}>Contact</button>
          
          <div className="mobile-drawer-footer">
            {session && session.role === 'member' ? (
              <>
                <button className="btn-primary w-full" onClick={() => { setMobileOpen(false); navigate('dashboard'); }}>
                  <LayoutDashboard size={16} /> Open Dashboard
                </button>
                <button className="btn-ghost w-full mt-2" onClick={handleLogout}>
                  <LogOut size={16} /> Logout
                </button>
              </>
            ) : session && session.role === 'admin' ? (
              <>
                <button className="btn-primary w-full" onClick={() => { setMobileOpen(false); navigate('admin'); }}>
                  <LayoutDashboard size={16} /> Owner Console
                </button>
                <button className="btn-ghost w-full mt-2" onClick={handleLogout}>
                  <LogOut size={16} /> Logout
                </button>
              </>
            ) : (
              <button className="btn-primary w-full" onClick={() => { setMobileOpen(false); navigate('login'); }}>
                Member Login <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
