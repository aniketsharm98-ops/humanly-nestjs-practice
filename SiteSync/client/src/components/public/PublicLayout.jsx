import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Mail, MapPin, Menu, Phone, ShieldAlert, X } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { applyDocumentSeo } from '../../utils/seo';
import ThemeToggle from '../common/ThemeToggle';

export default function PublicLayout() {
  const [bootstrap, setBootstrap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const loadBootstrap = () => {
    setLoading(true);
    setError('');
    api
      .get('/public/bootstrap', { auth: false })
      .then((data) => setBootstrap(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    api
      .get('/public/bootstrap', { auth: false })
      .then((data) => {
        if (active) {
          setBootstrap(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!bootstrap?.settings) return;
    const { settings } = bootstrap;
    applyDocumentSeo({
      title: settings.defaultSeoTitle || `${settings.siteName} — ${settings.tagline}`,
      description: settings.defaultMetaDescription || settings.siteDescription,
      noIndex: !settings.robotsIndex,
    });
  }, [bootstrap]);

  if (loading && !bootstrap) {
    return (
      <div className="public-shell">
        <div className="loading-state" style={{ minHeight: '70vh' }}>
          <div className="spinner" />
          <span>Loading website...</span>
        </div>
      </div>
    );
  }

  if (error && !bootstrap) {
    return (
      <div className="public-shell" style={{ padding: 40, alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: 480, width: '100%' }}>
          <div className="card-body" style={{ textAlign: 'center', display: 'grid', gap: 12 }}>
            <h2 style={{ margin: 0 }}>Unable to connect to SiteSync API</h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>{error}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary" onClick={loadBootstrap}>
                Retry Connection
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { settings, headerMenu, footerMenu } = bootstrap;
  const headerLinks = headerMenu?.items || [];
  const footerLinks = footerMenu?.items || [];

  const renderMenuLink = (item) => {
    const isExternal = /^https?:\/\//i.test(item.url);
    if (isExternal || item.target === '_blank') {
      return (
        <a
          key={item.id}
          href={item.url}
          target={item.target || '_self'}
          rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
          className="public-nav-link"
        >
          {item.label}
        </a>
      );
    }
    return (
      <NavLink
        key={item.id}
        to={item.url}
        end={item.url === '/'}
        className={({ isActive }) => `public-nav-link ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {item.label}
      </NavLink>
    );
  };

  if (settings.maintenanceMode) {
    return (
      <div className="public-shell" style={{ justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <div className="card" style={{ maxWidth: 520, width: '100%' }}>
          <div className="card-body" style={{ textAlign: 'center', display: 'grid', gap: 14 }}>
            <div className="empty-state-icon" style={{ margin: '0 auto' }}>
              <ShieldAlert size={26} />
            </div>
            <h1 style={{ margin: 0, fontSize: '1.6rem' }}>{settings.siteName} is Under Maintenance</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              We are currently performing scheduled updates. Please check back shortly.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-container public-header-inner">
          <Link to="/" className="public-brand">
            {settings.logoUrl ? (
              <img src={resolveAssetUrl(settings.logoUrl)} alt={settings.siteName} />
            ) : (
              <div className="brand-icon" style={{ width: 34, height: 34, fontSize: '0.95rem' }}>
                {settings.siteName?.charAt(0) || 'S'}
              </div>
            )}
            <div>
              <div>{settings.siteName}</div>
              {settings.tagline && (
                <div style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                  {settings.tagline}
                </div>
              )}
            </div>
          </Link>

          <nav className={`public-nav ${mobileMenuOpen ? 'open' : ''}`} aria-label="Main Navigation">
            {headerLinks.map(renderMenuLink)}
          </nav>

          <div className="public-header-right">
            <ThemeToggle />
            <button
              type="button"
              className="icon-btn public-mobile-toggle"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet context={{ bootstrap, refreshSite: loadBootstrap }} />
      </main>

      <footer className="public-footer">
        <div className="public-container">
          <div className="footer-grid">
            <div>
              <div className="brand-mark" style={{ marginBottom: 14 }}>
                <div className="brand-icon" style={{ width: 34, height: 34 }}>
                  {settings.siteName?.charAt(0) || 'S'}
                </div>
                <div>
                  <div className="brand-title">{settings.siteName}</div>
                  <div className="brand-tagline">{settings.tagline}</div>
                </div>
              </div>
              <p style={{ margin: 0, maxWidth: 380, color: '#94a3b8', fontSize: '0.92rem' }}>
                {settings.siteDescription}
              </p>
            </div>

            <div>
              <h4 className="footer-heading">Navigation</h4>
              <ul className="footer-links">
                {(footerLinks.length > 0 ? footerLinks : headerLinks).map((item) => (
                  <li key={item.id}>
                    {/^https?:\/\//i.test(item.url) ? (
                      <a href={item.url} target={item.target} rel="noopener noreferrer">
                        {item.label}
                      </a>
                    ) : (
                      <Link to={item.url}>{item.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="footer-heading">Contact</h4>
              <ul className="footer-links" style={{ color: '#94a3b8' }}>
                {settings.contactEmail && (
                  <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Mail size={15} />
                    <span>{settings.contactEmail}</span>
                  </li>
                )}
                {settings.contactPhone && (
                  <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Phone size={15} />
                    <span>{settings.contactPhone}</span>
                  </li>
                )}
                {settings.contactAddress && (
                  <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MapPin size={15} />
                    <span>{settings.contactAddress}</span>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>{settings.footerText || `© ${settings.siteName}. All rights reserved.`}</span>
            <span style={{ color: '#94a3b8' }}>{settings.tagline}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
