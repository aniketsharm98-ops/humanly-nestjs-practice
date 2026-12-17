import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmail, validatePassword } from '../../utils/validation';
import PasswordInput from '../../components/common/PasswordInput';
import ThemeToggle from '../../components/common/ThemeToggle';

export default function AdminLoginPage() {
  const { user, loading, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const validate = () => {
    const errors = {};
    const emailErr = validateEmail(email, { required: true });
    if (emailErr) errors.email = emailErr;
    const passwordErr = validatePassword(password, { required: true, min: 1, max: 128 });
    if (passwordErr) errors.password = passwordErr;
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate() || submitting) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success('Welcome back to SiteSync Admin.');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 22,
          }}
        >
          <div className="brand-mark">
            <div className="brand-icon">S</div>
            <div>
              <div className="brand-title" style={{ color: 'var(--text-primary)' }}>
                SiteSync Admin
              </div>
              <div className="brand-tagline">Update Once. Live Everywhere.</div>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>Sign in to your workspace</h2>
        <p style={{ margin: '0 0 22px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Authenticate to manage pages, blog posts, media, navigation, and site settings.
        </p>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-email">
              Email Address *
            </label>
            <input
              id="admin-email"
              type="email"
              className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
              placeholder="admin@sitesync.dev"
              value={email}
              maxLength={254}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
              }}
              autoComplete="email"
              aria-invalid={fieldErrors.email ? 'true' : undefined}
              aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
              required
            />
            {fieldErrors.email && (
              <span id="admin-email-error" className="form-error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password">
              Password *
            </label>
            <PasswordInput
              id="admin-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              hasError={Boolean(fieldErrors.password)}
              describedBy={fieldErrors.password ? 'admin-password-error' : undefined}
            />
            {fieldErrors.password && (
              <span id="admin-password-error" className="form-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            <Lock size={16} />
            <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.88rem',
              color: 'var(--brand-indigo)',
              fontWeight: 600,
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Public Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
