import React, { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, AnimatePresence } from 'framer-motion';
import './style.css';

// Libs
import { AuthService } from './lib/auth.js';
import { GymStore } from './lib/storage.js';
import { GYM_NAME, GYM_NAME_FULL, SPLASH_SESSION_KEY, INTRO_SESSION_KEY } from './config/gym.config.js';

// Common Components
import Intro from './components/common/Intro.jsx';
import Navbar from './components/common/Navbar.jsx';
import FloatingContact from './components/common/FloatingContact.jsx';
import BottomTabBar from './components/common/BottomTabBar.jsx';

// Public Components
import Hero from './components/public/Hero.jsx';
import About from './components/public/About.jsx';
import Facilities from './components/public/Facilities.jsx';
import Pricing from './components/public/Pricing.jsx';
import OperatingHours from './components/public/OperatingHours.jsx';
import Gallery from './components/public/Gallery.jsx';
import Contact from './components/public/Contact.jsx';
import InlinePlans from './components/public/InlinePlans.jsx';
import Footer from './components/public/Footer.jsx';
import PublicInvoicePage from './components/public/PublicInvoicePage.jsx';
import CustomSection from './components/public/CustomSection.jsx';
import PublicSplashModal from './components/modals/PublicSplashModal.jsx';

// Auth Components
import MemberLogin from './components/auth/MemberLogin.jsx';
import AdminLogin from './components/auth/AdminLogin.jsx';

// Member Portal
import MemberDashboard from './components/member/MemberDashboard.jsx';

// Admin Panel
import AdminLayout from './components/admin/AdminLayout.jsx';

function determineInitialView() {
  const path = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();

  if (path.includes('invoice') || (search.includes('id=') && !path.includes('admin') && !search.includes('admin'))) {
    return 'invoice';
  }
  if (path.includes('admin') || search.includes('view=admin')) {
    return 'admin';
  }
  if (path.includes('dashboard') || search.includes('view=dashboard') || search.includes('view=member-dashboard')) {
    return 'dashboard';
  }
  if (path.includes('login') || search.includes('view=login')) {
    const memSession = AuthService.getMemberSession();
    if (memSession) return 'dashboard';
    const admSession = AuthService.getAdminSession();
    if (admSession) return 'admin';
    return 'login';
  }
  return 'public';
}

function App() {
  const [session, setSession] = useState(() => AuthService.getSession());
  const [currentView, setCurrentView] = useState(determineInitialView);
  const [customSections, setCustomSections] = useState(() => GymStore.getHomepageSections());
  const [publicSplash, setPublicSplash] = useState(() => GymStore.getSettings().homepage_splash);
  const [showPlans, setShowPlans] = useState(false);
  const [showPlansModal, setShowPlansModal] = useState(false);

  const handleOpenPlans = () => {
    setShowPlans(true);
    setTimeout(() => {
      const el = document.getElementById('memberships');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };
  const [showSplash, setShowSplash] = useState(true);

  // Re-trigger splash when navigating back to public homepage
  useEffect(() => {
    if (currentView === 'public') {
      setShowSplash(true);
    }
  }, [currentView]);

  const [showIntro, setShowIntro] = useState(() => {
    try {
      const seen = sessionStorage.getItem(INTRO_SESSION_KEY);
      const path = window.location.pathname.toLowerCase();
      const search = window.location.search.toLowerCase();
      const isHome = (path === '/' || path === '') && !search.includes('admin') && !search.includes('dashboard') && !search.includes('login') && !search.includes('invoice');
      return isHome && !seen;
    } catch {
      return false;
    }
  });

  // Subscribe reactively to AuthService changes across the app & initialize backend store
  useEffect(() => {
    GymStore.init();
    const unsubscribeAuth = AuthService.subscribe((newSession) => {
      setSession(newSession);
      const memSession = AuthService.getMemberSession();
      if (memSession?.userId) {
        GymStore.fetchMemberData(memSession.userId);
      }
    });

    const unsubscribeStore = GymStore.subscribe(() => {
      setCustomSections(GymStore.getHomepageSections());
      const currentSettings = GymStore.getSettings();
      setPublicSplash(currentSettings.homepage_splash);
      if (currentSettings.homepage_splash?.active || currentSettings.homepage_splash?.enabled) {
        setShowSplash(true);
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeStore();
    };
  }, []);

  const navigate = useCallback((view, replace = false) => {
    let targetView = view;
    const memSession = AuthService.getMemberSession();
    const admSession = AuthService.getAdminSession();

    // Route guard: Prevent authenticated users from visiting login
    if (targetView === 'login') {
      if (memSession) {
        targetView = 'dashboard';
      } else if (admSession) {
        targetView = 'admin';
      }
    }

    // Route guard: Prevent unauthenticated users from seeing dashboard directly
    if (targetView === 'dashboard') {
      if (!memSession) {
        targetView = admSession ? 'admin' : 'login';
      }
    }

    setCurrentView(targetView);
    const targetUrl = targetView === 'public' ? '/' : `/${targetView}`;
    if (replace) {
      window.history.replaceState({ view: targetView }, '', targetUrl);
    } else {
      window.history.pushState({ view: targetView }, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = (e) => {
      let targetView = e.state && e.state.view ? e.state.view : determineInitialView();
      const memSession = AuthService.getMemberSession();
      const admSession = AuthService.getAdminSession();

      // Route guard on browser back/forward buttons
      if (targetView === 'login') {
        if (memSession) {
          targetView = 'dashboard';
          window.history.replaceState({ view: targetView }, '', '/dashboard');
        } else if (admSession) {
          targetView = 'admin';
          window.history.replaceState({ view: targetView }, '', '/admin');
        }
      }

      if (targetView === 'dashboard' && !memSession) {
        targetView = admSession ? 'admin' : 'login';
        window.history.replaceState({ view: targetView }, '', `/${targetView}`);
      }

      setCurrentView(targetView);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleIntroComplete = () => {
    sessionStorage.setItem(INTRO_SESSION_KEY, 'true');
    setShowIntro(false);
  };

  // 1. Intro Animation Check
  if (showIntro) {
    return <Intro onComplete={handleIntroComplete} />;
  }

  // 2. Standalone Web-Accessible Invoice Page
  if (currentView === 'invoice') {
    return <PublicInvoicePage navigate={navigate} />;
  }

  // 3. Admin Route Protection (Strict session isolation)
  if (currentView === 'admin') {
    const adminSession = AuthService.getAdminSession();
    if (adminSession) {
      return <AdminLayout navigate={navigate} />;
    }
    return (
      <AdminLogin
        onLoginSuccess={(newSession) => {
          setSession(newSession);
          navigate('admin', true);
        }}
        navigate={navigate}
      />
    );
  }

  // 4. Member Login Route Protection: zero flash of login page for authenticated members
  if (currentView === 'login') {
    const memberSession = AuthService.getMemberSession();
    if (memberSession) {
      setTimeout(() => navigate('dashboard', true), 0);
      return (
        <div className="auth-checking-screen">
          <div className="loading-spinner" />
          <p>Checking member session...</p>
        </div>
      );
    }
    return (
      <MemberLogin
        onLoginSuccess={(newSession) => {
          setSession(newSession);
          navigate('dashboard', true);
        }}
        navigate={navigate}
      />
    );
  }

  // 5. Member Dashboard Route Protection (Strict session isolation)
  if (currentView === 'dashboard') {
    const memberSession = AuthService.getMemberSession();
    if (memberSession) {
      return <MemberDashboard navigate={navigate} />;
    }
    return (
      <MemberLogin
        onLoginSuccess={(newSession) => {
          setSession(newSession);
          navigate('dashboard', true);
        }}
        navigate={navigate}
      />
    );
  }

  // Custom section position renderer
  const renderSectionsAt = (slot) => {
    return (customSections || [])
      .filter((s) => {
        if (slot === 6) return (Number(s.display_order) || 2) >= 6;
        return (Number(s.display_order) || 2) === slot;
      })
      .map((sec) => <CustomSection key={sec.id} section={sec} />);
  };

  // 6. Default: Public Website Experience (Flow strictly aligned with Screenshot 1)
  return (
    <div className="public-app-shell">
      <Navbar
        navigate={navigate}
        currentView={currentView}
        onOpenPlans={handleOpenPlans}
      />
      <main>
        <Hero navigate={navigate} onOpenPlans={handleOpenPlans} />
        {renderSectionsAt(1)}
        {renderSectionsAt(2)}
        {renderSectionsAt(3)}
        <Gallery />
        {renderSectionsAt(4)}
        <About />
        {renderSectionsAt(5)}
        <Facilities />
        <AnimatePresence>
          {showPlans && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            >
              <InlinePlans onOpenPlans={handleOpenPlans} />
            </motion.div>
          )}
        </AnimatePresence>
        {renderSectionsAt(6)}
        <Contact />
      </main>
      <Footer navigate={navigate} />
      <FloatingContact />
      <BottomTabBar
        activeTab="home"
        onTabChange={(tabId) => {
          if (tabId === 'home') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else if (tabId === 'plans') {
            handleOpenPlans();
          } else if (tabId === 'profile') {
            const activeSession = AuthService.getSession();
            if (activeSession) {
              navigate(activeSession.role === 'admin' ? 'admin' : 'dashboard');
            } else {
              navigate('login');
            }
          }
        }}
      />

      <Pricing isOpen={showPlansModal} onClose={() => setShowPlansModal(false)} />

      {/* Public Homepage Promotional Splash Modal */}
      {showSplash && currentView === 'public' && Boolean(publicSplash?.active ?? publicSplash?.enabled) && (
        <PublicSplashModal
          splash={publicSplash}
          onClose={() => setShowSplash(false)}
        />
      )}
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error(`${GYM_NAME} Uncaught Component Error:`, error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          backgroundColor: '#040711',
          color: '#F0F6FC',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textAlign: 'center'
        }}>
          <div style={{
            maxWidth: '500px',
            backgroundColor: '#0E1424',
            border: '1px solid rgba(59, 130, 246, 0.12)',
            borderRadius: '16px',
            padding: '2.5rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.8)'
          }}>
            <div style={{ color: '#3B82F6', fontWeight: 800, fontSize: '0.85rem', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              {GYM_NAME_FULL.toUpperCase()}
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: '0 0 1rem', color: '#ffffff' }}>
              Something went wrong
            </h1>
            <p style={{ color: '#8CA0BA', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
              An unexpected error occurred in this view. Your data and memberships are completely safe.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.href = '/';
                }}
                style={{
                  backgroundColor: '#3B82F6',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.75rem 1.5rem',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer'
                }}
              >
                Return to Home
              </button>
              <button
                onClick={() => window.location.reload()}
                style={{
                  backgroundColor: 'transparent',
                  color: '#F0F6FC',
                  border: '1px solid rgba(59, 130, 246, 0.25)',
                  borderRadius: '8px',
                  padding: '0.75rem 1.5rem',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: 'pointer'
                }}
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
