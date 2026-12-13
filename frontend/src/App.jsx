import React, { useEffect, useState, useCallback } from 'react';
import { Api } from './api';
import { Icons } from './components/Icons';
import { ToastProvider, useToast } from './components/Toast';
import { CommandPalette } from './components/CommandPalette';
import { ThemeProvider } from './context/ThemeContext';
import { ThemeToggle } from './components/ThemeToggle';

import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { MembersView } from './views/MembersView';
import { MemberProfileView } from './views/MemberProfileView';
import { AttendanceView } from './views/AttendanceView';
import { PlansView } from './views/PlansView';
import { PaymentsView } from './views/PaymentsView';
import { TrainersView } from './views/TrainersView';
import { ClassesView } from './views/ClassesView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';

const NAV_CORE = [
  { route: 'dashboard', label: 'Dashboard', Icon: Icons.Dashboard },
  { route: 'members', label: 'Members', Icon: Icons.Members },
  { route: 'attendance', label: 'Attendance', Icon: Icons.Attendance },
  { route: 'plans', label: 'Plans', Icon: Icons.Plans },
  { route: 'payments', label: 'Payments', Icon: Icons.Payments },
];

const NAV_MGMT = [
  { route: 'trainers', label: 'Trainers', Icon: Icons.Trainers },
  { route: 'classes', label: 'Classes', Icon: Icons.Classes },
  { route: 'reports', label: 'Reports', Icon: Icons.Reports },
  { route: 'settings', label: 'Settings', Icon: Icons.Settings },
];

function parseHash() {
  const raw = window.location.hash || '#/dashboard';
  const [pathPart, queryPart] = raw.replace('#/', '').split('?');
  const parts = pathPart.split('/');
  const params = new URLSearchParams(queryPart || '');
  return {
    route: parts[0] || 'dashboard',
    param: parts[1] || null,
    openNew: params.get('new') === '1',
  };
}

function GymFlowShell() {
  const [user, setUser] = useState(null);
  const [gym, setGym] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [routeState, setRouteState] = useState(parseHash);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  );

  const toast = useToast();

  const navigate = useCallback((hash) => {
    window.location.hash = hash;
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRouteState(parseHash());
      setSidebarOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const token = Api.getToken();
    if (!token) {
      setCheckingAuth(false);
      window.location.hash = '#/auth';
      return;
    }

    Api.get('/auth/me')
      .then((res) => {
        if (res.success) {
          setUser(res.user);
          setGym(res.gym);
          if (!window.location.hash || window.location.hash === '#/' || window.location.hash === '#/auth') {
            window.location.hash = '#/dashboard';
          }
        }
      })
      .catch(() => {
        Api.setToken(null);
        window.location.hash = '#/auth';
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    const interval = setInterval(() => {
      setClock(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    Api.setToken(null);
    setUser(null);
    setGym(null);
    toast.info('Signed out successfully.');
    navigate('#/auth');
  };

  if (checkingAuth) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--text-muted)' }}>
        Loading GymFlow...
      </div>
    );
  }

  const { route, param, openNew } = routeState;

  if (!user || route === 'auth') {
    return (
      <AuthView
        onLoginSuccess={(u, g) => {
          setUser(u);
          setGym(g);
          navigate('#/dashboard');
        }}
      />
    );
  }

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardView navigate={navigate} />;
      case 'members':
        return param ? (
          <MemberProfileView memberId={param} navigate={navigate} />
        ) : (
          <MembersView navigate={navigate} openNewOnMount={openNew} />
        );
      case 'attendance':
        return <AttendanceView />;
      case 'plans':
        return <PlansView openNewOnMount={openNew} />;
      case 'payments':
        return <PaymentsView openNewOnMount={openNew} />;
      case 'trainers':
        return <TrainersView />;
      case 'classes':
        return <ClassesView />;
      case 'reports':
        return <ReportsView navigate={navigate} />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView navigate={navigate} />;
    }
  };

  return (
    <>
      <div className="app-shell">
        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Primary navigation">
          <div className="sidebar-header">
            <a href="#/dashboard" className="brand-link">
              <div className="brand-glyph">G</div>
              <span>GymFlow</span>
            </a>
            <div className="sidebar-header-right">
              <span className="brand-badge">SaaS</span>
              <button
                type="button"
                className="sidebar-close-btn"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation menu"
              >
                <Icons.X size={16} />
              </button>
            </div>
          </div>

          <nav className="sidebar-nav">
            <div className="nav-section-label">Core Operations</div>
            {NAV_CORE.map((item) => (
              <a
                key={item.route}
                href={`#/${item.route}`}
                className={`nav-item ${route === item.route ? 'active' : ''}`}
              >
                <item.Icon size={16} />
                <span>{item.label}</span>
              </a>
            ))}

            <div className="nav-section-label" style={{ marginTop: 10 }}>Management</div>
            {NAV_MGMT.map((item) => (
              <a
                key={item.route}
                href={`#/${item.route}`}
                className={`nav-item ${route === item.route ? 'active' : ''}`}
              >
                <item.Icon size={16} />
                <span>{item.label}</span>
              </a>
            ))}
          </nav>

          <div className="sidebar-footer">
            <div className="gym-info-badge">
              <span className="gym-name">{gym?.name || 'Iron House Fitness'}</span>
              <span className="pulse-dot" title="Tenant Active" />
            </div>

            <div className="user-row">
              <div className="user-avatar">{user.name.charAt(0)}</div>
              <div className="user-details">
                <div className="user-name">{user.name}</div>
                <div className="user-role">{user.role}</div>
              </div>
              <button className="btn-logout" onClick={handleLogout} title="Sign out of GymFlow">
                <Icons.Logout size={16} />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Wrapper */}
        <div className="main-wrapper">
          <header className="topbar">
            <div className="topbar-left">
              <button
                type="button"
                className="mobile-menu-btn"
                onClick={() => setSidebarOpen((o) => !o)}
                aria-label="Open navigation menu"
                aria-expanded={sidebarOpen}
              >
                <Icons.Menu size={18} />
              </button>
              <div className="breadcrumb-nav">
                <span>GymFlow</span>
                <span className="separator">/</span>
                <span className="current">{route.charAt(0).toUpperCase() + route.slice(1)}</span>
              </div>
            </div>

            <div className="topbar-right">
              <button
                type="button"
                className="global-search-trigger"
                onClick={() => setCmdOpen(true)}
                aria-label="Open quick search"
              >
                <Icons.Search size={14} />
                <span>Quick search...</span>
                <span className="kbd-shortcut">Ctrl K</span>
              </button>

              <ThemeToggle />

              <div className="live-presence-indicator" title="Live status">
                <span className="pulse-dot" />
                <span>{clock}</span>
              </div>
            </div>
          </header>

          <main className="content-viewport" onClick={() => sidebarOpen && setSidebarOpen(false)}>
            {renderPage()}
          </main>
        </div>
      </div>

      <CommandPalette isOpen={cmdOpen} onClose={() => setCmdOpen(false)} navigate={navigate} />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <GymFlowShell />
      </ToastProvider>
    </ThemeProvider>
  );
}
