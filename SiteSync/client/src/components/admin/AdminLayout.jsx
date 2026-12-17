import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ExternalLink,
  FileText,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  SearchCheck,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { formatRelativeTime } from '../../utils/formatters';
import { validatePassword, validateText } from '../../utils/validation';
import Modal from '../common/Modal';
import PasswordInput from '../common/PasswordInput';
import ThemeToggle from '../common/ThemeToggle';

const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  EDITOR: 'Editor',
};

const NAV_ITEMS = [
  { section: 'Overview', items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    section: 'Content',
    items: [
      { to: '/admin/pages', label: 'Pages', icon: FileText },
      { to: '/admin/posts', label: 'Blog Posts', icon: Newspaper },
      { to: '/admin/categories', label: 'Categories & Tags', icon: FolderTree },
      { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
    ],
  },
  {
    section: 'Site & Growth',
    items: [
      { to: '/admin/navigation', label: 'Navigation Menus', icon: Menu, roles: ['SUPER_ADMIN', 'ADMIN'] },
      { to: '/admin/seo', label: 'SEO Management', icon: SearchCheck },
      { to: '/admin/settings', label: 'Site Settings', icon: Settings, roles: ['SUPER_ADMIN', 'ADMIN'] },
    ],
  },
  {
    section: 'Administration',
    items: [
      { to: '/admin/users', label: 'Admin Management', icon: Shield, roles: ['SUPER_ADMIN'] },
    ],
  },
];

const ROUTE_TITLES = {
  '/admin': 'Dashboard',
  '/admin/dashboard': 'Dashboard',
  '/admin/pages': 'Pages',
  '/admin/posts': 'Blog Posts',
  '/admin/categories': 'Categories & Tags',
  '/admin/media': 'Media Library',
  '/admin/navigation': 'Navigation Menus',
  '/admin/seo': 'SEO Management',
  '/admin/settings': 'Site Settings',
  '/admin/users': 'Admin Management',
};

export default function AdminLayout() {
  const { user, logout, updateProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    currentPassword: '',
    newPassword: '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/notifications?limit=10')
      .then((items) => {
        if (active) setNotifications(items);
      })
      .catch(() => {
        // Ignore silent polling errors
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.includes('/pages/') ? 'Page Editor' : null) ||
    (location.pathname.includes('/posts/') ? 'Post Editor' : null) ||
    'Admin Panel';

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/admin/notifications/read-all', {});
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out.');
    navigate('/admin/login');
  };

  const openProfileModal = () => {
    setProfileForm({
      name: user?.name || '',
      currentPassword: '',
      newPassword: '',
    });
    setProfileErrors({});
    setProfileOpen(false);
    setProfileModalOpen(true);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const errors = {};
    const nameErr = validateText(profileForm.name, {
      label: 'Display Name',
      required: true,
      min: 2,
      max: 100,
    });
    if (nameErr) errors.name = nameErr;

    if (profileForm.newPassword) {
      if (!profileForm.currentPassword) {
        errors.currentPassword = 'Current password is required to set a new password.';
      }
      const newPassErr = validatePassword(profileForm.newPassword, {
        required: true,
        min: 8,
        max: 128,
        label: 'New password',
      });
      if (newPassErr) errors.newPassword = newPassErr;
    }

    setProfileErrors(errors);
    if (Object.keys(errors).length > 0 || savingProfile) return;

    setSavingProfile(true);
    try {
      const payload = { name: profileForm.name.trim() };
      if (profileForm.newPassword) {
        payload.currentPassword = profileForm.currentPassword;
        payload.newPassword = profileForm.newPassword;
      }
      await updateProfile(payload);
      toast.success('Profile updated.');
      setProfileModalOpen(false);
    } catch (err) {
      setProfileErrors({ form: err.message });
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const initials = (user?.name || 'A')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="admin-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <div className="brand-mark">
            <div className="brand-icon">S</div>
            <div>
              <div className="brand-title">SiteSync</div>
              <div className="brand-tagline">Update Once. Live Everywhere.</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-menu-btn"
            style={{ color: 'var(--sidebar-text)' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin Navigation">
          {NAV_ITEMS.map((group) => {
            const visibleItems = group.items.filter(
              (item) => !item.roles || item.roles.includes(user?.role)
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.section}>
                <div className="admin-nav-section">{group.section}</div>
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <a href="/" target="_blank" rel="noopener noreferrer" className="admin-nav-link">
            <Globe size={18} />
            <span>View Public Website</span>
            <ExternalLink size={14} style={{ marginLeft: 'auto', opacity: 0.7 }} />
          </a>
          <button
            type="button"
            className="admin-nav-link"
            style={{ background: 'none', border: 'none', width: '100%', cursor: 'pointer', textAlign: 'left' }}
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="admin-topbar-title">{currentTitle}</h1>
          </div>

          <div className="admin-topbar-actions">
            <ThemeToggle />
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
              title="Open Public Website"
              aria-label="Open Public Website"
            >
              <ExternalLink size={14} />
              <span className="topbar-live-label">Live Site</span>
            </a>

            <div className="popover-anchor">
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-dot">{unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="dropdown-menu">
                  <div className="dropdown-header">
                    <span>Activity Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={handleMarkAllRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="dropdown-list">
                    {notifications.length === 0 ? (
                      <div className="dropdown-item" style={{ color: 'var(--text-muted)' }}>
                        No recent notifications.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`dropdown-item ${!n.isRead ? 'unread' : ''}`}>
                          <span style={{ fontWeight: 500 }}>{n.description}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {n.entityType} • {formatRelativeTime(n.createdAt)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="popover-anchor">
              <button
                type="button"
                className="profile-pill"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
              >
                <div className="profile-avatar">{initials}</div>
                <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                  {user?.name || 'Admin'}
                </span>
              </button>

              {profileOpen && (
                <div className="dropdown-menu" style={{ width: 230 }}>
                  <div className="dropdown-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                    <span>{user?.name}</span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 400, color: 'var(--text-muted)' }}>
                      {user?.email}
                    </span>
                    <span className="badge badge-info" style={{ marginTop: 2 }}>
                      {ROLE_LABELS[user?.role] || user?.role}
                    </span>
                  </div>
                  <div style={{ padding: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ justifyContent: 'flex-start' }}
                      onClick={openProfileModal}
                    >
                      <User size={15} />
                      <span>Profile & Password</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ justifyContent: 'flex-start', color: 'var(--danger)' }}
                      onClick={handleLogout}
                    >
                      <LogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>

      <Modal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Admin Profile"
        size="sm"
      >
        <form onSubmit={handleProfileSave} className="form-grid" noValidate>
          {profileErrors.form && (
            <div className="alert alert-error" role="alert">
              <span>{profileErrors.form}</span>
            </div>
          )}
          <div className="form-group">
            <label className="form-label" htmlFor="profile-email">
              Email
            </label>
            <input id="profile-email" className="form-control" value={user?.email || ''} disabled />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="profile-name">
              Display Name *
            </label>
            <input
              id="profile-name"
              className={`form-control ${profileErrors.name ? 'is-invalid' : ''}`}
              value={profileForm.name}
              maxLength={100}
              onChange={(e) => {
                setProfileForm((p) => ({ ...p, name: e.target.value }));
                if (profileErrors.name) setProfileErrors((er) => ({ ...er, name: '' }));
              }}
              aria-invalid={profileErrors.name ? 'true' : undefined}
              required
            />
            {profileErrors.name && (
              <span className="form-error" role="alert">
                {profileErrors.name}
              </span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="profile-current-password">
              Current Password (only if changing password)
            </label>
            <PasswordInput
              id="profile-current-password"
              value={profileForm.currentPassword}
              onChange={(e) => {
                setProfileForm((p) => ({ ...p, currentPassword: e.target.value }));
                if (profileErrors.currentPassword) {
                  setProfileErrors((er) => ({ ...er, currentPassword: '' }));
                }
              }}
              autoComplete="current-password"
              hasError={Boolean(profileErrors.currentPassword)}
            />
            {profileErrors.currentPassword && (
              <span className="form-error" role="alert">
                {profileErrors.currentPassword}
              </span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="profile-new-password">
              New Password
            </label>
            <PasswordInput
              id="profile-new-password"
              placeholder="Minimum 8 characters"
              value={profileForm.newPassword}
              onChange={(e) => {
                setProfileForm((p) => ({ ...p, newPassword: e.target.value }));
                if (profileErrors.newPassword) {
                  setProfileErrors((er) => ({ ...er, newPassword: '' }));
                }
              }}
              autoComplete="new-password"
              hasError={Boolean(profileErrors.newPassword)}
            />
            {profileErrors.newPassword && (
              <span className="form-error" role="alert">
                {profileErrors.newPassword}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setProfileModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
