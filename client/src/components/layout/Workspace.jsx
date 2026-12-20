import { useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  ChartNoAxesCombined,
  CreditCard,
  FileUp,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { Overview } from '../../pages/Overview';
import { Expenses } from '../../pages/Expenses';
import { Budgets } from '../../pages/Budgets';
import { Insights } from '../../pages/Insights';
import { Imports } from '../../pages/Imports';
import { SettingsPage } from '../../pages/Settings';

const nav = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/expenses', label: 'Expenses', icon: CreditCard },
  { to: '/budgets', label: 'Budgets', icon: Wallet },
  { to: '/insights', label: 'Cost insights', icon: ChartNoAxesCombined },
  { to: '/imports', label: 'CSV import', icon: FileUp },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Workspace({ user, onUser }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const title = nav.find((item) => item.to === location.pathname)?.label || 'Overview';
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    onUser(null);
    navigate('/');
  };
  return (
    <div className="shell">
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="brand">
          <span className="brand-icon">
            <img src="/favicon.svg" alt="" />
          </span>
          <span>cloudcost</span>
          <button
            className="icon-button mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-chip">
            <span className="plan-dot" />
            <span>Personal workspace</span>
          </div>
          <button className="profile-row" onClick={logout} title="Sign out">
            <span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span>
            <span className="profile-text">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <div className="main-area">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={19} />
          </button>
          <div className="breadcrumb">
            CloudCost <span>/</span> <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <span className="saved-status">
              <i /> Saved billing records
            </span>
            <span className="top-avatar" aria-hidden="true">
              {user.name?.slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>
        <main className="content">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/expenses" element={<Expenses user={user} />} />
            <Route path="/budgets" element={<Budgets user={user} />} />
            <Route path="/insights" element={<Insights user={user} />} />
            <Route path="/imports" element={<Imports />} />
            <Route path="/settings" element={<SettingsPage user={user} onUser={onUser} />} />
            <Route path="*" element={<Overview />} />
          </Routes>
          <footer>
            CloudCost · Manual and imported billing records · No live cloud provider connection
          </footer>
        </main>
      </div>
    </div>
  );
}
