import { Link, Outlet, useLocation } from 'react-router-dom';
import { Bell, LayoutDashboard, LogOut, Menu, Users, Receipt, Wrench, Building2, CreditCard, Megaphone } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const roleNav = {
  admin: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/societies', label: 'Societies', icon: Building2 },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  manager: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/manager/wings', label: 'Manage Wings', icon: Building2 },
    { to: '/manager/requests', label: 'Join Requests', icon: Users },
    { to: '/manager/members', label: 'Members', icon: Users },
    { to: '/manager/bills', label: 'Bills', icon: CreditCard },
    { to: '/manager/payments', label: 'Payments', icon: Receipt },
    { to: '/manager/password', label: 'Reset Password', icon: Wrench },
    { to: '/manager/notices', label: 'Notices', icon: Megaphone },
    { to: '/manager/complaints', label: 'Complaints', icon: Wrench },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  user: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/user/maintenance', label: 'Maintenance', icon: CreditCard },
    { to: '/user/payments', label: 'Payment Requests', icon: Receipt },
    { to: '/user/notices', label: 'Notices', icon: Megaphone },
    { to: '/user/receipts', label: 'Receipts', icon: Receipt },
    { to: '/user/complaints', label: 'Complaints', icon: Wrench },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
};

export default function AppLayout() {
  const { user, logout, activeSocietyId, switchActiveSociety, userProfiles } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = useMemo(() => roleNav[user?.role] || [], [user?.role]);
  const activeItem = useMemo(
    () => navItems.find((item) => item.to === location.pathname),
    [navItems, location.pathname]
  );
  const pageTitle = activeItem?.label || 'Dashboard';
  const initials = useMemo(() => {
    const name = String(user?.fullName || user?.email || 'SM').trim();
    if (!name) return 'SM';
    const parts = name.split(' ').filter(Boolean);
    return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'SM';
  }, [user?.fullName, user?.email]);

  return (
    <div className="app-shell">
      {mobileOpen ? <button className="nav-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} /> : null}

      <aside className={`nav-rail ${mobileOpen ? 'open' : ''}`}>
        <div className="nav-brand">
          <span className="nav-mark">SM</span>
          <div>
            <p className="nav-title">SocietyMS</p>
            <p className="nav-subtitle">Operations Suite</p>
          </div>
        </div>

        <div className="nav-user">
          <div className="nav-user-avatar">{initials}</div>
          <div>
            <p className="nav-user-name">{user?.fullName || 'Member'}</p>
            <p className="nav-user-role">{user?.role}</p>
          </div>
        </div>

        <nav className="nav-links">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`nav-link ${active ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="nav-footer">
          <button className="btn ghost nav-logout" onClick={logout}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      <section className="app-main">
        <header className="app-topbar">
          <div className="topbar-left">
            <button className="btn icon-btn nav-toggle" onClick={() => setMobileOpen((prev) => !prev)}>
              <Menu size={20} />
            </button>
            <div>
              <p className="topbar-kicker">SocietyMS Console</p>
              <h1>{pageTitle}</h1>
            </div>
          </div>
          <div className="topbar-actions">
            {user?.role === 'user' && userProfiles.length > 1 ? (
              <select
                value={activeSocietyId}
                onChange={(event) => switchActiveSociety(event.target.value)}
              >
                {userProfiles.map((profile) => (
                  <option key={profile.societyId} value={profile.societyId}>
                    {profile.societyName} ({profile.societyCode})
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </header>
        <main className="page-content">
          <div className="content-frame">
            <Outlet />
          </div>
        </main>
      </section>
    </div>
  );
}
