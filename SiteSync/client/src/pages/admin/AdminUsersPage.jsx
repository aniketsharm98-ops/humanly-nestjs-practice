import { useEffect, useState } from 'react';
import {
  Edit3,
  KeyRound,
  Search,
  Shield,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRelativeTime } from '../../utils/formatters';
import { validateEmail, validatePassword, validateText } from '../../utils/validation';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PasswordInput from '../../components/common/PasswordInput';

const ROLE_META = {
  SUPER_ADMIN: { label: 'Super Admin', className: 'badge-info' },
  ADMIN: { label: 'Admin', className: 'badge-published' },
  EDITOR: { label: 'Editor', className: 'badge-neutral' },
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    superAdmins: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Create / Edit Modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'ADMIN',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetting, setResetting] = useState(false);

  // Deactivate / Reactivate Confirm
  const [statusTarget, setStatusTarget] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);
      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await api.get(`/admin/users${query}`);
      setUsers(data.users || []);
      setSummary(data.summary || { total: 0, active: 0, inactive: 0, superAdmins: 0 });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadUsers, 180);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', password: '', role: 'ADMIN', isActive: true });
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (target) => {
    setEditingUser(target);
    setForm({
      name: target.name || '',
      email: target.email || '',
      password: '',
      role: target.role || 'ADMIN',
      isActive: Boolean(target.isActive),
    });
    setFormErrors({});
    setFormModalOpen(true);
  };

  const validateAccountForm = () => {
    const errors = {};
    const nameErr = validateText(form.name, { label: 'Name', required: true, min: 2, max: 100 });
    if (nameErr) errors.name = nameErr;

    const emailErr = validateEmail(form.email, { required: true });
    if (emailErr) errors.email = emailErr;

    if (!editingUser) {
      const passErr = validatePassword(form.password, {
        required: true,
        min: 8,
        max: 128,
        label: 'Password',
      });
      if (passErr) errors.password = passErr;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!validateAccountForm() || saving) return;

    setSaving(true);
    try {
      if (editingUser) {
        await api.put(`/admin/users/${editingUser.id}`, {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          isActive: form.isActive,
        });
        toast.success(`Updated account for ${form.email.trim()}.`);
      } else {
        await api.post('/admin/users', {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          isActive: form.isActive,
        });
        toast.success(`Created ${ROLE_META[form.role]?.label || form.role} account.`);
      }
      setFormModalOpen(false);
      loadUsers();
    } catch (err) {
      setFormErrors({ form: err.message });
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || resetting) return;
    const passErr = validatePassword(newPassword, {
      required: true,
      min: 8,
      max: 128,
      label: 'New password',
    });
    if (passErr) {
      setResetError(passErr);
      return;
    }
    setResetting(true);
    try {
      await api.post(`/admin/users/${resetTarget.id}/reset-password`, { newPassword });
      toast.success(`Password reset for ${resetTarget.email}.`);
      setResetTarget(null);
      setNewPassword('');
      loadUsers();
    } catch (err) {
      setResetError(err.message);
      toast.error(err.message);
    } finally {
      setResetting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget || togglingStatus) return;
    setTogglingStatus(true);
    try {
      const nextActive = !statusTarget.isActive;
      await api.patch(`/admin/users/${statusTarget.id}/status`, { isActive: nextActive });
      toast.success(
        nextActive
          ? `Reactivated ${statusTarget.email}.`
          : `Deactivated ${statusTarget.email}.`
      );
      setStatusTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTogglingStatus(false);
    }
  };

  return (
    <>
      <div className="page-header-row">
        <div>
          <h2>Admin Management</h2>
          <p className="page-header-sub">
            Create and govern Super Admin, Admin, and Editor accounts with role-based permissions.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <UserPlus size={16} />
          <span>Add Admin User</span>
        </button>
      </div>

      <section className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Accounts</div>
            <div className="stat-value">{summary.total}</div>
            <div className="stat-meta">Registered team members</div>
          </div>
          <div className="stat-icon">
            <Users size={22} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Active Accounts</div>
            <div className="stat-value">{summary.active}</div>
            <div className="stat-meta">{summary.inactive} deactivated</div>
          </div>
          <div
            className="stat-icon"
            style={{ background: 'var(--success-bg)', color: 'var(--success)' }}
          >
            <UserCheck size={22} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Super Admins</div>
            <div className="stat-value">{summary.superAdmins}</div>
            <div className="stat-meta">Full system authority</div>
          </div>
          <div className="stat-icon">
            <ShieldCheck size={22} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Admins & Editors</div>
            <div className="stat-value">{(summary.admins || 0) + (summary.editors || 0)}</div>
            <div className="stat-meta">
              {summary.admins || 0} Admins • {summary.editors || 0} Editors
            </div>
          </div>
          <div className="stat-icon">
            <Shield size={22} />
          </div>
        </div>
      </section>

      <div className="card">
        <div className="card-header">
          <div className="toolbar-row" style={{ width: '100%' }}>
            <div className="toolbar-filters">
              <div className="search-input-wrap">
                <Search size={16} />
                <input
                  aria-label="Search admin users"
                  className="form-control"
                  placeholder="Search by name or email..."
                  maxLength={120}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter by role"
                className="form-control filter-select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="ADMIN">Admin</option>
                <option value="EDITOR">Editor</option>
              </select>
              <select
                aria-label="Filter by status"
                className="form-control filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {users.length} {users.length === 1 ? 'account' : 'accounts'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Loading admin accounts...</span>
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No admin accounts found"
            description="Try adjusting your search or role filters, or create a new admin user."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                Add Admin User
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Created</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const roleMeta = ROLE_META[item.role] || {
                    label: item.role,
                    className: 'badge-neutral',
                  };
                  const isSelf = item.id === currentUser?.id;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {item.name}{' '}
                          {isSelf && (
                            <span className="badge badge-info" style={{ marginLeft: 4 }}>
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{item.email}</td>
                      <td>
                        <span className={`badge ${roleMeta.className}`}>{roleMeta.label}</span>
                      </td>
                      <td>
                        <span
                          className={`badge ${item.isActive ? 'badge-published' : 'badge-draft'}`}
                          style={
                            !item.isActive
                              ? {
                                  background: 'var(--danger-bg)',
                                  color: 'var(--danger)',
                                  borderColor: 'var(--danger-border)',
                                }
                              : undefined
                          }
                        >
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        {item.lastLoginAt ? formatRelativeTime(item.lastLoginAt) : 'Never'}
                      </td>
                      <td>{formatDate(item.createdAt)}</td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(item)}
                            title="Edit Account"
                          >
                            <Edit3 size={14} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setResetTarget(item);
                              setNewPassword('');
                              setResetError('');
                            }}
                            title="Reset Password"
                          >
                            <KeyRound size={14} />
                            <span>Reset Password</span>
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              item.isActive ? 'btn-danger-outline' : 'btn-success-outline'
                            }`}
                            disabled={isSelf && item.isActive}
                            title={
                              isSelf && item.isActive
                                ? 'Cannot deactivate your own active account'
                                : item.isActive
                                  ? 'Deactivate Account'
                                  : 'Reactivate Account'
                            }
                            onClick={() => setStatusTarget(item)}
                          >
                            {item.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                            <span>{item.isActive ? 'Deactivate' : 'Reactivate'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Admin Account Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingUser ? `Edit Account — ${editingUser.email}` : 'Create Admin Account'}
        size="sm"
      >
        <form onSubmit={handleSaveAccount} className="form-grid" noValidate>
          {formErrors.form && (
            <div className="alert alert-error" role="alert">
              <span>{formErrors.form}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="adm-name">
              Full Name *
            </label>
            <input
              id="adm-name"
              className={`form-control ${formErrors.name ? 'is-invalid' : ''}`}
              placeholder="e.g., Jane Doe"
              maxLength={100}
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                if (formErrors.name) setFormErrors((er) => ({ ...er, name: '' }));
              }}
              required
            />
            {formErrors.name && (
              <span className="form-error" role="alert">
                {formErrors.name}
              </span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="adm-email">
              Email Address *
            </label>
            <input
              id="adm-email"
              type="email"
              className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
              placeholder="editor@sitesync.dev"
              maxLength={254}
              value={form.email}
              onChange={(e) => {
                setForm((p) => ({ ...p, email: e.target.value }));
                if (formErrors.email) setFormErrors((er) => ({ ...er, email: '' }));
              }}
              required
            />
            {formErrors.email && (
              <span className="form-error" role="alert">
                {formErrors.email}
              </span>
            )}
          </div>

          {!editingUser && (
            <div className="form-group">
              <label className="form-label" htmlFor="adm-password">
                Password *
              </label>
              <PasswordInput
                id="adm-password"
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) => {
                  setForm((p) => ({ ...p, password: e.target.value }));
                  if (formErrors.password) setFormErrors((er) => ({ ...er, password: '' }));
                }}
                autoComplete="new-password"
                required
                hasError={Boolean(formErrors.password)}
              />
              {formErrors.password && (
                <span className="form-error" role="alert">
                  {formErrors.password}
                </span>
              )}
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="adm-role">
              Role *
            </label>
            <select
              id="adm-role"
              className="form-control"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
            >
              <option value="SUPER_ADMIN">Super Admin (Full access + Admin Management)</option>
              <option value="ADMIN">Admin (CMS, Navigation & Site Settings)</option>
              <option value="EDITOR">Editor (Pages, Posts, Categories & Media)</option>
            </select>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.isActive}
              disabled={editingUser?.id === currentUser?.id && form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
            />
            <span>Account Active</span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFormModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Secure Password Reset Modal */}
      <Modal
        isOpen={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password — ${resetTarget?.email || ''}`}
        size="sm"
      >
        <form onSubmit={handleResetPassword} className="form-grid" noValidate>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Enter a new password for <strong>{resetTarget?.name}</strong>. It will be hashed with
            bcrypt before saving to PostgreSQL.
          </p>
          <div className="form-group">
            <label className="form-label" htmlFor="adm-reset-password">
              New Password *
            </label>
            <PasswordInput
              id="adm-reset-password"
              placeholder="Minimum 8 characters"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (resetError) setResetError('');
              }}
              autoComplete="new-password"
              required
              hasError={Boolean(resetError)}
            />
            {resetError && (
              <span className="form-error" role="alert">
                {resetError}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setResetTarget(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={resetting}>
              {resetting ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Deactivate / Reactivate Confirm */}
      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        loading={togglingStatus}
        title={statusTarget?.isActive ? 'Deactivate Account' : 'Reactivate Account'}
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Reactivate'}
        message={
          statusTarget?.isActive
            ? `Deactivate "${statusTarget?.email}"? They will immediately lose access to the Admin Panel.`
            : `Reactivate "${statusTarget?.email}" so they can sign in again?`
        }
      />
    </>
  );
}
