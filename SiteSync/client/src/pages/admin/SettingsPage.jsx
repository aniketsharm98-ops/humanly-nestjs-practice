import { useEffect, useState } from 'react';
import { Image as ImageIcon, Save } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  validateEmail,
  validateIntRange,
  validateNavOrAssetUrl,
  validatePhone,
  validateText,
} from '../../utils/validation';
import MediaPickerModal from '../../components/common/MediaPickerModal';
import SafeImage from '../../components/common/SafeImage';
import AutoWrapInput from '../../components/common/AutoWrapInput';

export default function SettingsPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    siteName: '',
    tagline: '',
    siteDescription: '',
    logoUrl: '',
    contactEmail: '',
    contactPhone: '',
    contactAddress: '',
    heroTitle: '',
    heroSubtitle: '',
    heroCtaLabel: '',
    heroCtaUrl: '',
    footerText: '',
    postsPerPage: 9,
    maintenanceMode: false,
  });

  useEffect(() => {
    let active = true;
    api
      .get('/admin/settings')
      .then((s) => {
        if (!active) return;
        setForm({
          siteName: s.siteName || '',
          tagline: s.tagline || '',
          siteDescription: s.siteDescription || '',
          logoUrl: s.logoUrl || '',
          contactEmail: s.contactEmail || '',
          contactPhone: s.contactPhone || '',
          contactAddress: s.contactAddress || '',
          heroTitle: s.heroTitle || '',
          heroSubtitle: s.heroSubtitle || '',
          heroCtaLabel: s.heroCtaLabel || '',
          heroCtaUrl: s.heroCtaUrl || '',
          footerText: s.footerText || '',
          postsPerPage: s.postsPerPage ?? 9,
          maintenanceMode: Boolean(s.maintenanceMode),
        });
      })
      .catch((err) => {
        if (active) toast.error(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validateForm = () => {
    const errors = {};
    const nameErr = validateText(form.siteName, { label: 'Website name', required: true, max: 120 });
    if (nameErr) errors.siteName = nameErr;

    const tagErr = validateText(form.tagline, { label: 'Tagline', required: false, max: 200 });
    if (tagErr) errors.tagline = tagErr;

    const descErr = validateText(form.siteDescription, {
      label: 'Website description',
      required: false,
      max: 600,
      allowNewlines: true,
    });
    if (descErr) errors.siteDescription = descErr;

    const logoErr = validateNavOrAssetUrl(form.logoUrl, { label: 'Logo URL', required: false });
    if (logoErr) errors.logoUrl = logoErr;

    const heroTitleErr = validateText(form.heroTitle, { label: 'Hero headline', required: false, max: 200 });
    if (heroTitleErr) errors.heroTitle = heroTitleErr;

    const heroSubErr = validateText(form.heroSubtitle, {
      label: 'Hero subtitle',
      required: false,
      max: 500,
      allowNewlines: true,
    });
    if (heroSubErr) errors.heroSubtitle = heroSubErr;

    const ctaLabelErr = validateText(form.heroCtaLabel, { label: 'CTA label', required: false, max: 80 });
    if (ctaLabelErr) errors.heroCtaLabel = ctaLabelErr;

    const ctaUrlErr = validateNavOrAssetUrl(form.heroCtaUrl, {
      label: 'Primary CTA URL',
      required: false,
      max: 300,
    });
    if (ctaUrlErr) errors.heroCtaUrl = ctaUrlErr;

    const footerErr = validateText(form.footerText, { label: 'Footer text', required: false, max: 300 });
    if (footerErr) errors.footerText = footerErr;

    const emailErr = validateEmail(form.contactEmail, { required: false });
    if (emailErr) errors.contactEmail = emailErr;

    const phoneErr = validatePhone(form.contactPhone);
    if (phoneErr) errors.contactPhone = phoneErr;

    const addrErr = validateText(form.contactAddress, { label: 'Contact address', required: false, max: 300 });
    if (addrErr) errors.contactAddress = addrErr;

    const pppErr = validateIntRange(form.postsPerPage, { label: 'Posts per page', min: 1, max: 50 });
    if (pppErr) errors.postsPerPage = pppErr;

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm() || saving) return;

    setSaving(true);
    try {
      await api.put('/admin/settings', {
        siteName: form.siteName.trim(),
        tagline: form.tagline.trim(),
        siteDescription: form.siteDescription.trim(),
        logoUrl: form.logoUrl.trim() || null,
        contactEmail: form.contactEmail.trim() || '',
        contactPhone: form.contactPhone.trim() || null,
        contactAddress: form.contactAddress.trim() || null,
        heroTitle: form.heroTitle.trim() || null,
        heroSubtitle: form.heroSubtitle.trim() || null,
        heroCtaLabel: form.heroCtaLabel.trim() || null,
        heroCtaUrl: form.heroCtaUrl.trim() || null,
        footerText: form.footerText.trim() || null,
        postsPerPage: Number(form.postsPerPage),
        maintenanceMode: form.maintenanceMode,
      });
      toast.success('Website settings saved and live!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <span>Loading settings...</span>
      </div>
    );
  }

  return (
    <>
      <div className="page-header-row">
        <div>
          <h2>Site Settings</h2>
          <p className="page-header-sub">
            Configure website identity, logo, homepage hero, contact details, and publishing defaults.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="form-grid" style={{ gap: 20 }} noValidate>
        <div className="card">
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1.02rem' }}>General Identity</h3>
          </div>
          <div className="card-body form-grid">
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="set-site-name">
                  Website Name *
                </label>
                <input
                  id="set-site-name"
                  className={`form-control ${fieldErrors.siteName ? 'is-invalid' : ''}`}
                  maxLength={120}
                  value={form.siteName}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, siteName: e.target.value }));
                    if (fieldErrors.siteName) setFieldErrors((er) => ({ ...er, siteName: '' }));
                  }}
                  required
                />
                {fieldErrors.siteName && (
                  <span className="form-error" role="alert">
                    {fieldErrors.siteName}
                  </span>
                )}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="set-tagline">
                  Tagline
                </label>
                <input
                  id="set-tagline"
                  className={`form-control ${fieldErrors.tagline ? 'is-invalid' : ''}`}
                  maxLength={200}
                  value={form.tagline}
                  onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                />
                {fieldErrors.tagline && (
                  <span className="form-error" role="alert">
                    {fieldErrors.tagline}
                  </span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="set-site-desc">
                Website Description
                <span className="form-hint">{form.siteDescription.length}/600</span>
              </label>
              <textarea
                id="set-site-desc"
                className={`form-control ${fieldErrors.siteDescription ? 'is-invalid' : ''}`}
                style={{ minHeight: 84 }}
                maxLength={600}
                value={form.siteDescription}
                onChange={(e) => setForm((p) => ({ ...p, siteDescription: e.target.value }))}
              />
              {fieldErrors.siteDescription && (
                <span className="form-error" role="alert">
                  {fieldErrors.siteDescription}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="set-logo-url">
                Website Logo
              </label>
              <div className="input-action-row" style={{ flexWrap: 'wrap' }}>
                <input
                  id="set-logo-url"
                  className={`form-control ${fieldErrors.logoUrl ? 'is-invalid' : ''}`}
                  style={{ flex: '1 1 200px' }}
                  maxLength={500}
                  placeholder="/uploads/logo.png or https://..."
                  value={form.logoUrl}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, logoUrl: e.target.value }));
                    if (fieldErrors.logoUrl) setFieldErrors((er) => ({ ...er, logoUrl: '' }));
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setMediaPickerOpen(true)}
                >
                  <ImageIcon size={16} />
                  <span>Choose Logo</span>
                </button>
              </div>
              {form.logoUrl && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                  <SafeImage
                    src={resolveAssetUrl(form.logoUrl)}
                    alt="Website Logo Preview"
                    style={{
                      height: 44,
                      width: 44,
                      objectFit: 'contain',
                      borderRadius: 8,
                      border: '1px solid var(--border-color)',
                      padding: 4,
                      background: 'var(--bg-input)',
                      flexShrink: 0,
                    }}
                  />
                  <span className="form-hint">Logo preview</span>
                </div>
              )}
              {fieldErrors.logoUrl && (
                <span className="form-error" role="alert">
                  {fieldErrors.logoUrl}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Homepage Hero & Footer</h3>
          </div>
          <div className="card-body form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="set-hero-title">
                Hero Headline
              </label>
              <AutoWrapInput
                id="set-hero-title"
                maxLength={200}
                value={form.heroTitle}
                onChange={(heroTitle) => setForm((p) => ({ ...p, heroTitle }))}
                hasError={Boolean(fieldErrors.heroTitle)}
              />
              {fieldErrors.heroTitle && (
                <span className="form-error" role="alert">
                  {fieldErrors.heroTitle}
                </span>
              )}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="set-hero-sub">
                Hero Subtitle
              </label>
              <textarea
                id="set-hero-sub"
                className={`form-control ${fieldErrors.heroSubtitle ? 'is-invalid' : ''}`}
                style={{ minHeight: 75 }}
                maxLength={500}
                value={form.heroSubtitle}
                onChange={(e) => setForm((p) => ({ ...p, heroSubtitle: e.target.value }))}
              />
              {fieldErrors.heroSubtitle && (
                <span className="form-error" role="alert">
                  {fieldErrors.heroSubtitle}
                </span>
              )}
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="set-cta-label">
                  Primary CTA Label
                </label>
                <input
                  id="set-cta-label"
                  className={`form-control ${fieldErrors.heroCtaLabel ? 'is-invalid' : ''}`}
                  maxLength={80}
                  value={form.heroCtaLabel}
                  onChange={(e) => setForm((p) => ({ ...p, heroCtaLabel: e.target.value }))}
                />
                {fieldErrors.heroCtaLabel && (
                  <span className="form-error" role="alert">
                    {fieldErrors.heroCtaLabel}
                  </span>
                )}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="set-cta-url">
                  Primary CTA URL
                </label>
                <input
                  id="set-cta-url"
                  className={`form-control ${fieldErrors.heroCtaUrl ? 'is-invalid' : ''}`}
                  maxLength={300}
                  value={form.heroCtaUrl}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, heroCtaUrl: e.target.value }));
                    if (fieldErrors.heroCtaUrl) setFieldErrors((er) => ({ ...er, heroCtaUrl: '' }));
                  }}
                />
                {fieldErrors.heroCtaUrl && (
                  <span className="form-error" role="alert">
                    {fieldErrors.heroCtaUrl}
                  </span>
                )}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="set-footer-text">
                Footer Copyright / Text
              </label>
              <input
                id="set-footer-text"
                className={`form-control ${fieldErrors.footerText ? 'is-invalid' : ''}`}
                maxLength={300}
                value={form.footerText}
                onChange={(e) => setForm((p) => ({ ...p, footerText: e.target.value }))}
              />
              {fieldErrors.footerText && (
                <span className="form-error" role="alert">
                  {fieldErrors.footerText}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Contact & Publishing Settings</h3>
          </div>
          <div className="card-body form-grid">
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="set-email">
                  Contact Email
                </label>
                <input
                  id="set-email"
                  type="email"
                  className={`form-control ${fieldErrors.contactEmail ? 'is-invalid' : ''}`}
                  maxLength={254}
                  value={form.contactEmail}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, contactEmail: e.target.value }));
                    if (fieldErrors.contactEmail) {
                      setFieldErrors((er) => ({ ...er, contactEmail: '' }));
                    }
                  }}
                />
                {fieldErrors.contactEmail && (
                  <span className="form-error" role="alert">
                    {fieldErrors.contactEmail}
                  </span>
                )}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="set-phone">
                  Contact Phone
                </label>
                <input
                  id="set-phone"
                  type="tel"
                  className={`form-control ${fieldErrors.contactPhone ? 'is-invalid' : ''}`}
                  maxLength={30}
                  value={form.contactPhone}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, contactPhone: e.target.value }));
                    if (fieldErrors.contactPhone) {
                      setFieldErrors((er) => ({ ...er, contactPhone: '' }));
                    }
                  }}
                />
                {fieldErrors.contactPhone && (
                  <span className="form-error" role="alert">
                    {fieldErrors.contactPhone}
                  </span>
                )}
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="set-address">
                  Contact Address
                </label>
                <input
                  id="set-address"
                  className={`form-control ${fieldErrors.contactAddress ? 'is-invalid' : ''}`}
                  maxLength={300}
                  value={form.contactAddress}
                  onChange={(e) => setForm((p) => ({ ...p, contactAddress: e.target.value }))}
                />
                {fieldErrors.contactAddress && (
                  <span className="form-error" role="alert">
                    {fieldErrors.contactAddress}
                  </span>
                )}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="set-posts-per-page">
                  Posts Per Page (1–50)
                </label>
                <input
                  id="set-posts-per-page"
                  type="number"
                  min={1}
                  max={50}
                  step={1}
                  className={`form-control ${fieldErrors.postsPerPage ? 'is-invalid' : ''}`}
                  value={form.postsPerPage}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, postsPerPage: e.target.value }));
                    if (fieldErrors.postsPerPage) {
                      setFieldErrors((er) => ({ ...er, postsPerPage: '' }));
                    }
                  }}
                />
                {fieldErrors.postsPerPage && (
                  <span className="form-error" role="alert">
                    {fieldErrors.postsPerPage}
                  </span>
                )}
              </div>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) => setForm((p) => ({ ...p, maintenanceMode: e.target.checked }))}
              />
              <span>Enable Maintenance Mode on Public Website</span>
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            <Save size={17} />
            <span>{saving ? 'Saving Settings...' : 'Save All Settings'}</span>
          </button>
        </div>
      </form>

      <MediaPickerModal
        isOpen={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(media) => setForm((p) => ({ ...p, logoUrl: media.url }))}
      />
    </>
  );
}
