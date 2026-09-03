import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

// Libs
import { AuthService } from './lib/auth.js';

// Common Components
import Intro from './components/common/Intro.jsx';
import Navbar from './components/common/Navbar.jsx';
import FloatingContact from './components/common/FloatingContact.jsx';

// Public Components
import Hero from './components/public/Hero.jsx';
import About from './components/public/About.jsx';
import Facilities from './components/public/Facilities.jsx';
import Pricing from './components/public/Pricing.jsx';
import Gallery from './components/public/Gallery.jsx';
import Contact from './components/public/Contact.jsx';
import Footer from './components/public/Footer.jsx';
import PublicInvoicePage from './components/public/PublicInvoicePage.jsx';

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
    // If user is already authenticated, redirect immediately away from login
    const session = AuthService.getSession();
    if (session) {
      return session.role === 'admin' ? 'admin' : 'dashboard';
    }
    return 'login';
  }
  return 'public';
}

function App() {
  const [currentView, setCurrentView] = useState(determineInitialView);
  const [showIntro, setShowIntro] = useState(() => {
    const seen = sessionStorage.getItem('fitplus_intro_shown');
    const path = window.location.pathname.toLowerCase();
    const isHome = path === '/' || path === '';
    return isHome && !seen;
  });

  const navigate = (view, replace = false) => {
    let targetView = view;

    // Route guard: Prevent authenticated users from visiting login
    if (targetView === 'login') {
      const session = AuthService.getSession();
      if (session) {
        targetView = session.role === 'admin' ? 'admin' : 'dashboard';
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
  };

  useEffect(() => {
    const handlePopState = (e) => {
      let targetView = e.state && e.state.view ? e.state.view : determineInitialView();

      // Route guard on browser back/forward buttons: protect login
      if (targetView === 'login') {
        const session = AuthService.getSession();
        if (session) {
          targetView = session.role === 'admin' ? 'admin' : 'dashboard';
          window.history.replaceState({ view: targetView }, '', `/${targetView}`);
        }
      }
      setCurrentView(targetView);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleIntroComplete = () => {
    sessionStorage.setItem('fitplus_intro_shown', 'true');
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
    const session = AuthService.getSession();
    if (session && session.role === 'admin') {
      return <AdminLayout navigate={navigate} />;
    }
    return (
      <AdminLogin
        onLoginSuccess={() => navigate('admin', true)}
        navigate={navigate}
      />
    );
  }

  // 4. Member Login Route Protection: redirect away if already authenticated
  if (currentView === 'login') {
    const session = AuthService.getSession();
    if (session) {
      if (session.role === 'admin') {
        return <AdminLayout navigate={navigate} />;
      }
      return <MemberDashboard navigate={navigate} />;
    }
    return <MemberLogin navigate={navigate} />;
  }

  // 5. Member Dashboard Route Protection
  if (currentView === 'dashboard') {
    const session = AuthService.getSession();
    if (session && session.role === 'member') {
      return <MemberDashboard navigate={navigate} />;
    }
    if (session && session.role === 'admin') {
      return <AdminLayout navigate={navigate} />;
    }
    return <MemberLogin navigate={navigate} />;
  }

  // 6. Default: Public Website Experience
  return (
    <div className="public-app-shell">
      <Navbar navigate={navigate} currentView={currentView} />
      <main>
        <Hero navigate={navigate} />
        <About />
        <Facilities />
        <Pricing />
        <Gallery />
        <Contact />
      </main>
      <Footer navigate={navigate} />
      <FloatingContact />
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
