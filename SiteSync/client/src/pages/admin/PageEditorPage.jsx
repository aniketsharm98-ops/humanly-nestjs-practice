import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Globe, Save } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { slugify } from '../../utils/formatters';
import { validateHttpUrl, validateSlug, validateText } from '../../utils/validation';
import ContentToolbar from '../../components/admin/ContentToolbar';
import RichContent from '../../components/common/RichContent';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import AutoWrapInput from '../../components/common/AutoWrapInput';

export default function PageEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const textareaRef = useRef(null);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [slugLocked, setSlugLocked] = useState(isEditing);
  const [showInlinePreview, setShowInlinePreview] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    status: 'DRAFT',
    isHome: false,
    seoTitle: '',
    metaDescription: '',
    canonicalUrl: '',
    noIndex: false,
  });

  useEffect(() => {
    if (!isEditing) return undefined;
    let active = true;
    api
      .get(`/admin/pages/${id}`)
      .then((page) => {
        if (!active) return;
        setForm({
          title: page.title || '',
          slug: page.slug || '',
          excerpt: page.excerpt || '',
          content: page.content || '',
          status: page.status || 'DRAFT',
          isHome: Boolean(page.isHome),
          seoTitle: page.seoTitle || '',
          metaDescription: page.metaDescription || '',
          canonicalUrl: page.canonicalUrl || '',
          noIndex: Boolean(page.noIndex),
        });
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
  }, [id, isEditing]);

  const handleTitleChange = (title) => {
    setForm((prev) => ({
      ...prev,
      title,
      slug: slugLocked ? prev.slug : slugify(title),
    }));
    if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
  };

  const validateForm = () => {
    const errors = {};
    const titleErr = validateText(form.title, { label: 'Page title', required: true, min: 1, max: 200 });
    if (titleErr) errors.title = titleErr;

    const slugErr = validateSlug(form.slug, { required: false, max: 200 });
    if (slugErr) errors.slug = slugErr;

    const excerptErr = validateText(form.excerpt, {
      label: 'Excerpt',
      required: false,
      max: 500,
      allowNewlines: true,
    });
    if (excerptErr) errors.excerpt = excerptErr;

    const seoTitleErr = validateText(form.seoTitle, { label: 'SEO title', required: false, max: 200 });
    if (seoTitleErr) errors.seoTitle = seoTitleErr;

    const metaDescErr = validateText(form.metaDescription, {
      label: 'Meta description',
      required: false,
      max: 500,
      allowNewlines: true,
    });
    if (metaDescErr) errors.metaDescription = metaDescErr;

    const canonicalErr = validateHttpUrl(form.canonicalUrl, { label: 'Canonical URL', required: false });
    if (canonicalErr) errors.canonicalUrl = canonicalErr;

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submitPage = async (targetStatus) => {
    setError('');
    if (!validateForm() || saving) {
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || undefined,
        excerpt: form.excerpt.trim() || null,
        content: form.content,
        status: targetStatus || form.status,
        isHome: form.isHome,
        seoTitle: form.seoTitle.trim() || null,
        metaDescription: form.metaDescription.trim() || null,
        canonicalUrl: form.canonicalUrl.trim() || null,
        noIndex: form.noIndex,
      };
      const saved = isEditing
        ? await api.put(`/admin/pages/${id}`, payload)
        : await api.post('/admin/pages', payload);

      toast.success(
        saved.status === 'PUBLISHED'
          ? `Page "${saved.title}" published!`
          : `Draft "${saved.title}" saved.`
      );
      navigate('/admin/pages');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <span>Loading page editor...</span>
      </div>
    );
  }

  return (
    <>
      <div className="page-header-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/admin/pages" className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} />
            <span>Back</span>
          </Link>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {isEditing ? 'Edit Page' : 'Create Page'}
              <StatusBadge status={form.status} />
            </h2>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setPreviewModalOpen(true)}
          >
            <Eye size={15} />
            <span>Preview</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={() => submitPage('DRAFT')}
          >
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save as Draft'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={() => submitPage('PUBLISHED')}
          >
            <Globe size={15} />
            <span>{saving ? 'Publishing...' : 'Publish Page'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="editor-layout">
        <div className="card">
          <div className="card-body form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="page-title">
                Page Title *
              </label>
              <AutoWrapInput
                id="page-title"
                placeholder="e.g., About SiteSync"
                maxLength={200}
                value={form.title}
                onChange={handleTitleChange}
                hasError={Boolean(fieldErrors.title)}
                ariaInvalid={fieldErrors.title ? 'true' : undefined}
                required
              />
              {fieldErrors.title && (
                <span className="form-error" role="alert">
                  {fieldErrors.title}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="page-slug">
                URL Slug
              </label>
              <input
                id="page-slug"
                className={`form-control ${fieldErrors.slug ? 'is-invalid' : ''}`}
                placeholder="about-sitesync"
                maxLength={200}
                value={form.slug}
                onChange={(e) => {
                  setSlugLocked(true);
                  setForm((p) => ({ ...p, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }));
                  if (fieldErrors.slug) setFieldErrors((er) => ({ ...er, slug: '' }));
                }}
                onBlur={() => setForm((p) => ({ ...p, slug: slugify(p.slug) }))}
                aria-invalid={fieldErrors.slug ? 'true' : undefined}
              />
              <span className="form-hint">Public URL: /page/{form.slug || 'your-slug'}</span>
              {fieldErrors.slug && (
                <span className="form-error" role="alert">
                  {fieldErrors.slug}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="page-excerpt">
                Summary / Excerpt
                <span className="form-hint">{form.excerpt.length}/500</span>
              </label>
              <textarea
                id="page-excerpt"
                className={`form-control ${fieldErrors.excerpt ? 'is-invalid' : ''}`}
                style={{ minHeight: 74 }}
                maxLength={500}
                placeholder="Short summary displayed on cards and page headers..."
                value={form.excerpt}
                onChange={(e) => {
                  setForm((p) => ({ ...p, excerpt: e.target.value }));
                  if (fieldErrors.excerpt) setFieldErrors((er) => ({ ...er, excerpt: '' }));
                }}
              />
              {fieldErrors.excerpt && (
                <span className="form-error" role="alert">
                  {fieldErrors.excerpt}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="page-content">
                Page Content (Markdown supported)
              </label>
              <ContentToolbar
                textareaRef={textareaRef}
                value={form.content}
                onChange={(content) => setForm((p) => ({ ...p, content }))}
                showPreview={showInlinePreview}
                onTogglePreview={() => setShowInlinePreview((s) => !s)}
              />
              {showInlinePreview ? (
                <div className="markdown-preview-box">
                  <RichContent content={form.content} />
                </div>
              ) : (
                <textarea
                  id="page-content"
                  ref={textareaRef}
                  className="form-control editor-textarea"
                  placeholder="Write your page content using headings (##), lists (- item), **bold**, and links..."
                  value={form.content}
                  onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                />
              )}
            </div>
          </div>
        </div>

        <div className="editor-sidebar">
          <div className="card">
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Publishing Options</h3>
            </div>
            <div className="card-body form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="page-status">
                  Status
                </label>
                <select
                  id="page-status"
                  className="form-control"
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                >
                  <option value="DRAFT">Draft (Hidden from public)</option>
                  <option value="PUBLISHED">Published (Live)</option>
                </select>
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.isHome}
                  onChange={(e) => setForm((p) => ({ ...p, isHome: e.target.checked }))}
                />
                <span>Feature as Custom Homepage Content</span>
              </label>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>SEO Settings</h3>
            </div>
            <div className="card-body form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="page-seo-title">
                  SEO Title
                  <span className="form-hint">{form.seoTitle.length}/200</span>
                </label>
                <AutoWrapInput
                  id="page-seo-title"
                  maxLength={200}
                  placeholder={form.title || 'Page SEO title'}
                  value={form.seoTitle}
                  onChange={(seoTitle) => {
                    setForm((p) => ({ ...p, seoTitle }));
                    if (fieldErrors.seoTitle) setFieldErrors((er) => ({ ...er, seoTitle: '' }));
                  }}
                  hasError={Boolean(fieldErrors.seoTitle)}
                />
                {fieldErrors.seoTitle && (
                  <span className="form-error" role="alert">
                    {fieldErrors.seoTitle}
                  </span>
                )}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="page-meta-desc">
                  Meta Description
                  <span className="form-hint">{form.metaDescription.length}/500</span>
                </label>
                <textarea
                  id="page-meta-desc"
                  className={`form-control ${fieldErrors.metaDescription ? 'is-invalid' : ''}`}
                  style={{ minHeight: 84 }}
                  maxLength={500}
                  placeholder="120-160 character search engine summary"
                  value={form.metaDescription}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, metaDescription: e.target.value }));
                    if (fieldErrors.metaDescription) {
                      setFieldErrors((er) => ({ ...er, metaDescription: '' }));
                    }
                  }}
                />
                {fieldErrors.metaDescription && (
                  <span className="form-error" role="alert">
                    {fieldErrors.metaDescription}
                  </span>
                )}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="page-canonical">
                  Canonical URL
                </label>
                <input
                  id="page-canonical"
                  type="url"
                  className={`form-control ${fieldErrors.canonicalUrl ? 'is-invalid' : ''}`}
                  maxLength={500}
                  placeholder="https://yourdomain.com/page/slug"
                  value={form.canonicalUrl}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, canonicalUrl: e.target.value }));
                    if (fieldErrors.canonicalUrl) {
                      setFieldErrors((er) => ({ ...er, canonicalUrl: '' }));
                    }
                  }}
                />
                {fieldErrors.canonicalUrl && (
                  <span className="form-error" role="alert">
                    {fieldErrors.canonicalUrl}
                  </span>
                )}
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.noIndex}
                  onChange={(e) => setForm((p) => ({ ...p, noIndex: e.target.checked }))}
                />
                <span>Discourage search engines (noindex)</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        title={`Live Preview — ${form.title || 'Untitled Page'}`}
        size="lg"
      >
        <div style={{ marginBottom: 12 }}>
          <StatusBadge status={form.status} />
        </div>
        <h1 style={{ margin: '0 0 10px' }}>{form.title || 'Untitled Page'}</h1>
        {form.excerpt && (
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>{form.excerpt}</p>
        )}
        <RichContent content={form.content} />
      </Modal>
    </>
  );
}
