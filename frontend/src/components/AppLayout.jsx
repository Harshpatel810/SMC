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

  return (
    <div className="app-shell">
      {mobileOpen ? <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} /> : null}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">SocietyMS</div>
        <p className="small-text">{user?.fullName}</p>
        <span className="role-pill">{user?.role}</span>
        <nav>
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
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <button className="btn ghost logout" onClick={logout}>
          <LogOut size={16} />
          Logout
        </button>
      </aside>

      <section className="main-column">
        <header className="topbar">
          <button className="btn icon-btn" onClick={() => setMobileOpen((prev) => !prev)}>
            <Menu size={20} />
          </button>
          <div>
            <h1>Society Management System</h1>
            <p className="topbar-subtitle">Smart daily operations for your community</p>
          </div>
          {user?.role === 'user' && userProfiles.length > 1 ? (
            <select
              value={activeSocietyId}
              onChange={(event) => switchActiveSociety(event.target.value)}
              style={{ marginLeft: 'auto', maxWidth: 260 }}
            >
              {userProfiles.map((profile) => (
                <option key={profile.societyId} value={profile.societyId}>
                  {profile.societyName} ({profile.societyCode})
                </option>
              ))}
            </select>
          ) : null}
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
