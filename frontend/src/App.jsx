import React, { useEffect, useState } from 'react';
import {
  Routes,
  Route,
  Navigate,
  NavLink,
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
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
  { path: '/dashboard', label: 'Dashboard', Icon: Icons.Dashboard },
  { path: '/members', label: 'Members', Icon: Icons.Members },
  { path: '/attendance', label: 'Attendance', Icon: Icons.Attendance },
  { path: '/plans', label: 'Plans', Icon: Icons.Plans },
  { path: '/payments', label: 'Payments', Icon: Icons.Payments },
];

const NAV_MGMT = [
  { path: '/trainers', label: 'Trainers', Icon: Icons.Trainers },
  { path: '/classes', label: 'Classes', Icon: Icons.Classes },
  { path: '/reports', label: 'Reports', Icon: Icons.Reports },
  { path: '/settings', label: 'Settings', Icon: Icons.Settings },
];

const ROUTE_LABELS = {
  dashboard: 'Dashboard',
  members: 'Members',
  attendance: 'Attendance',
  plans: 'Plans',
  payments: 'Payments',
  trainers: 'Trainers',
  classes: 'Classes',
  reports: 'Reports',
  settings: 'Settings',
};

function ProtectedRoute({ user, children }) {
  const location = useLocation();
  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }
  return children;
}

function AppLayout({ user, gym, onLogout }) {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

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

  const segments = location.pathname.split('/').filter(Boolean);
  const sectionKey = segments[0] || 'dashboard';
  const currentLabel = ROUTE_LABELS[sectionKey] || sectionKey.charAt(0).toUpperCase() + sectionKey.slice(1);
  const isMemberDetail = sectionKey === 'members' && segments.length > 1;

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
            <Link to="/dashboard" className="brand-link">
              <div className="brand-glyph">G</div>
              <span>GymFlow</span>
            </Link>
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
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <item.Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            ))}

            <div className="nav-section-label" style={{ marginTop: 10 }}>Management</div>
            {NAV_MGMT.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <item.Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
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
              <button className="btn-logout" onClick={onLogout} title="Sign out of GymFlow">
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
                <span className="current">
                  {isMemberDetail ? 'Member Profile' : currentLabel}
                </span>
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
            <Outlet />
          </main>
        </div>
      </div>

      <CommandPalette isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
    </>
  );
}

function GymFlowRoutes() {
  const [user, setUser] = useState(null);
  const [gym, setGym] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  useEffect(() => {
    const token = Api.getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    Api.get('/auth/me')
      .then((res) => {
        if (res.success) {
          setUser(res.user);
          setGym(res.gym);
        }
      })
      .catch(() => {
        Api.setToken(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setGym(null);
      navigate('/auth', { replace: true });
    };
    window.addEventListener('gymflow:unauthorized', onUnauthorized);
    return () => window.removeEventListener('gymflow:unauthorized', onUnauthorized);
  }, [navigate]);

  const handleLogout = () => {
    Api.setToken(null);
    setUser(null);
    setGym(null);
    toast.info('Signed out successfully.');
    navigate('/auth', { replace: true });
  };

  if (checkingAuth) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg)',
          color: 'var(--text-muted)',
        }}
      >
        Loading GymFlow...
      </div>
    );
  }

  const redirectAfterLogin = () => {
    const from = location.state?.from;
    const target = from?.pathname && from.pathname !== '/auth'
      ? `${from.pathname}${from.search || ''}`
      : '/dashboard';
    navigate(target, { replace: true });
  };

  return (
    <Routes>
      <Route
        path="/auth"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <AuthView
              onLoginSuccess={(u, g) => {
                setUser(u);
                setGym(g);
                redirectAfterLogin();
              }}
            />
          )
        }
      />
      <Route path="/login" element={<Navigate to="/auth" replace />} />

      <Route
        element={
          <ProtectedRoute user={user}>
            <AppLayout user={user} gym={gym} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardView />} />
        <Route path="/members" element={<MembersView />} />
        <Route path="/members/:memberId" element={<MemberProfileView />} />
        <Route path="/attendance" element={<AttendanceView />} />
        <Route path="/plans" element={<PlansView />} />
        <Route path="/payments" element={<PaymentsView />} />
        <Route path="/trainers" element={<TrainersView />} />
        <Route path="/classes" element={<ClassesView />} />
        <Route path="/reports" element={<ReportsView />} />
        <Route path="/settings" element={<SettingsView />} />
      </Route>

      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/auth'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <GymFlowRoutes />
      </ToastProvider>
    </ThemeProvider>
  );
}
