import React, { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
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

  if (path.includes('invoice') || (search.includes('id=') && !path.includes('admin'))) {
    return 'invoice';
  }
  if (path.includes('admin')) {
    return 'admin';
  }
  if (path.includes('dashboard')) {
    return 'dashboard';
  }
  if (path.includes('login')) {
    const session = AuthService.getSession();
    if (session) {
      return session.role === 'admin' ? 'admin' : 'dashboard';
    }
    return 'login';
  }
  return 'public';
}

function App() {
  const [session, setSession] = useState(() => AuthService.getSession());
  const [currentView, setCurrentView] = useState(determineInitialView);
  const [customSections, setCustomSections] = useState(() => GymStore.getHomepageSections());
  const [publicSplash, setPublicSplash] = useState(() => GymStore.getSettings().homepage_splash);
  const [showPlansModal, setShowPlansModal] = useState(false);
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return !sessionStorage.getItem(SPLASH_SESSION_KEY);
    } catch {
      return false;
    }
  });

  const [showIntro, setShowIntro] = useState(() => {
    try {
      const seen = sessionStorage.getItem(INTRO_SESSION_KEY);
      const path = window.location.pathname.toLowerCase();
      const isHome = path === '/' || path === '';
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
      if (newSession?.userId && newSession.role === 'member') {
        GymStore.fetchMemberData(newSession.userId);
      }
    });

    const unsubscribeStore = GymStore.subscribe(() => {
      setCustomSections(GymStore.getHomepageSections());
      setPublicSplash(GymStore.getSettings().homepage_splash);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeStore();
    };
  }, []);

  const navigate = useCallback((view, replace = false) => {
    let targetView = view;
    const activeSession = AuthService.getSession();

    // Route guard: Prevent authenticated users from visiting login
    if (targetView === 'login' && activeSession) {
      targetView = activeSession.role === 'admin' ? 'admin' : 'dashboard';
    }

    // Route guard: Prevent unauthenticated users from seeing dashboard directly
    if (targetView === 'dashboard' && (!activeSession || activeSession.role !== 'member')) {
      if (activeSession && activeSession.role === 'admin') {
        targetView = 'admin';
      } else {
        targetView = 'login';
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
      const activeSession = AuthService.getSession();

      // Route guard on browser back/forward buttons
      if (targetView === 'login' && activeSession) {
        targetView = activeSession.role === 'admin' ? 'admin' : 'dashboard';
        window.history.replaceState({ view: targetView }, '', `/${targetView}`);
      }

      if (targetView === 'dashboard' && (!activeSession || activeSession.role !== 'member')) {
        targetView = activeSession && activeSession.role === 'admin' ? 'admin' : 'login';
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

  // 3. Admin Route Protection
  if (currentView === 'admin') {
    if (session && session.role === 'admin') {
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

  // 4. Member Login Route Protection: zero flash of login page for authenticated users
  if (currentView === 'login') {
    if (session) {
      // Prevent flash of login screen: immediate redirect
      const target = session.role === 'admin' ? 'admin' : 'dashboard';
      setTimeout(() => navigate(target, true), 0);
      return (
        <div className="auth-checking-screen">
          <div className="loading-spinner" />
          <p>Checking session...</p>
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

  // 5. Member Dashboard Route Protection
  if (currentView === 'dashboard') {
    if (session && session.role === 'member') {
      return <MemberDashboard navigate={navigate} />;
    }
    if (session && session.role === 'admin') {
      return <AdminLayout navigate={navigate} />;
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

  // 6. Default: Public Website Experience
  return (
    <div className="public-app-shell">
      <Navbar navigate={navigate} currentView={currentView} />
      <main>
        <Hero navigate={navigate} onOpenPlans={() => setShowPlansModal(true)} />
        {renderSectionsAt(1)}
        <About />
        {renderSectionsAt(2)}
        <Facilities />
        {renderSectionsAt(3)}
        {renderSectionsAt(4)}
        <OperatingHours />
        <Gallery />
        {renderSectionsAt(5)}
        <Contact />
        {renderSectionsAt(6)}
      </main>
      <Footer navigate={navigate} />
      <FloatingContact />
      <BottomTabBar
        activeTab="home"
        onTabChange={(tabId) => {
          if (tabId === 'home') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else if (tabId === 'plans') {
            setShowPlansModal(true);
          } else if (tabId === 'checkin') {
            const activeSession = AuthService.getSession();
            if (activeSession && activeSession.role === 'member') {
              navigate('dashboard');
            } else {
              navigate('login');
            }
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
      {showSplash && publicSplash?.active && (
        <PublicSplashModal
          splash={publicSplash}
          onClose={() => {
            try {
              sessionStorage.setItem(SPLASH_SESSION_KEY, 'true');
            } catch {}
            setShowSplash(false);
          }}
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
          backgroundColor: '#050706',
          color: '#f6fbf4',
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
            backgroundColor: '#0c130e',
            border: '1px solid #1a2a1c',
            borderRadius: '16px',
            padding: '2.5rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.8)'
          }}>
            <div style={{ color: '#3B7BFF', fontWeight: 800, fontSize: '0.85rem', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              {GYM_NAME_FULL.toUpperCase()}
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: '0 0 1rem', color: '#ffffff' }}>
              Something went wrong
            </h1>
            <p style={{ color: '#8b9f8d', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
              An unexpected error occurred in this view. Your data and memberships are completely safe.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.href = '/';
                }}
                style={{
                  backgroundColor: '#3B7BFF',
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
                  color: '#f6fbf4',
                  border: '1px solid #273b2b',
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
