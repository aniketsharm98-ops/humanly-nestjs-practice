import { useEffect, useState } from 'react';
import { Edit3, Save, SearchCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { slugify } from '../../utils/formatters';
import { validateHttpUrl, validateSlug, validateText } from '../../utils/validation';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import AutoWrapInput from '../../components/common/AutoWrapInput';

export default function SeoManagementPage() {
  const { user } = useAuth();
  const canEditGlobalSeo = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [savingEntity, setSavingEntity] = useState(false);

  const [globalSeo, setGlobalSeo] = useState({
    defaultSeoTitle: '',
    defaultMetaDescription: '',
    seoKeywords: '',
    robotsIndex: true,
    sitemapEnabled: true,
  });
  const [globalErrors, setGlobalErrors] = useState({});

  const [pages, setPages] = useState([]);
  const [posts, setPosts] = useState([]);
  const [editTarget, setEditTarget] = useState(null);
  const [entityErrors, setEntityErrors] = useState({});

  useEffect(() => {
    let active = true;
    api
      .get('/admin/seo')
      .then((data) => {
        if (!active) return;
        setGlobalSeo({
          defaultSeoTitle: data.settings.defaultSeoTitle || '',
          defaultMetaDescription: data.settings.defaultMetaDescription || '',
          seoKeywords: data.settings.seoKeywords || '',
          robotsIndex: Boolean(data.settings.robotsIndex),
          sitemapEnabled: Boolean(data.settings.sitemapEnabled),
        });
        setPages(data.pages);
        setPosts(data.posts);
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

  const handleSaveGlobal = async (e) => {
    e.preventDefault();
    const errors = {};
    const titleErr = validateText(globalSeo.defaultSeoTitle, {
      label: 'Default SEO title',
      required: false,
      max: 200,
    });
    if (titleErr) errors.defaultSeoTitle = titleErr;
    const kwErr = validateText(globalSeo.seoKeywords, {
      label: 'Keywords',
      required: false,
      max: 400,
    });
    if (kwErr) errors.seoKeywords = kwErr;
    const descErr = validateText(globalSeo.defaultMetaDescription, {
      label: 'Default meta description',
      required: false,
      max: 500,
      allowNewlines: true,
    });
    if (descErr) errors.defaultMetaDescription = descErr;

    setGlobalErrors(errors);
    if (Object.keys(errors).length > 0 || savingGlobal) return;

    setSavingGlobal(true);
    try {
      await api.put('/admin/settings', {
        defaultSeoTitle: globalSeo.defaultSeoTitle.trim() || null,
        defaultMetaDescription: globalSeo.defaultMetaDescription.trim() || null,
        seoKeywords: globalSeo.seoKeywords.trim() || null,
        robotsIndex: globalSeo.robotsIndex,
        sitemapEnabled: globalSeo.sitemapEnabled,
      });
      toast.success('Global SEO settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingGlobal(false);
    }
  };

  const openEntityEdit = (type, item) => {
    setEntityErrors({});
    setEditTarget({
      type,
      id: item.id,
      title: item.title,
      slug: item.slug,
      seoTitle: item.seoTitle || '',
      metaDescription: item.metaDescription || '',
      canonicalUrl: item.canonicalUrl || '',
      noIndex: Boolean(item.noIndex),
    });
  };

  const handleSaveEntity = async (e) => {
    e.preventDefault();
    if (!editTarget || savingEntity) return;

    const errors = {};
    const slugErr = validateSlug(editTarget.slug, { required: true, max: 200 });
    if (slugErr) errors.slug = slugErr;
    const seoTitleErr = validateText(editTarget.seoTitle, {
      label: 'SEO title',
      required: false,
      max: 200,
    });
    if (seoTitleErr) errors.seoTitle = seoTitleErr;
    const metaErr = validateText(editTarget.metaDescription, {
      label: 'Meta description',
      required: false,
      max: 500,
      allowNewlines: true,
    });
    if (metaErr) errors.metaDescription = metaErr;
    const canonErr = validateHttpUrl(editTarget.canonicalUrl, {
      label: 'Canonical URL',
      required: false,
    });
    if (canonErr) errors.canonicalUrl = canonErr;

    setEntityErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingEntity(true);
    try {
      const updated = await api.put('/admin/seo/entity', {
        type: editTarget.type,
        id: editTarget.id,
        slug: editTarget.slug.trim(),
        seoTitle: editTarget.seoTitle.trim() || null,
        metaDescription: editTarget.metaDescription.trim() || null,
        canonicalUrl: editTarget.canonicalUrl.trim() || null,
        noIndex: editTarget.noIndex,
      });

      if (editTarget.type === 'page') {
        setPages((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
      } else {
        setPosts((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
      }
      toast.success('SEO metadata updated.');
      setEditTarget(null);
    } catch (err) {
      setEntityErrors({ form: err.message });
      toast.error(err.message);
    } finally {
      setSavingEntity(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <span>Loading SEO configuration...</span>
      </div>
    );
  }

  return (
    <>
      <div className="page-header-row">
        <div>
          <h2>SEO Management</h2>
          <p className="page-header-sub">
            Configure global search defaults and tune SEO titles, meta descriptions, and URL slugs.
          </p>
        </div>
      </div>

      <form className="card" onSubmit={handleSaveGlobal} noValidate>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SearchCheck size={18} color="var(--brand-indigo)" />
            <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Global SEO Settings</h3>
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={savingGlobal || !canEditGlobalSeo}
            title={!canEditGlobalSeo ? 'Only Admins and Super Admins can modify global SEO defaults' : undefined}
          >
            <Save size={14} />
            <span>{savingGlobal ? 'Saving...' : 'Save Global SEO'}</span>
          </button>
        </div>
        <div className="card-body form-grid">
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="seo-default-title">
                Default SEO Title
                <span className="form-hint">{globalSeo.defaultSeoTitle.length}/200</span>
              </label>
              <input
                id="seo-default-title"
                className={`form-control ${globalErrors.defaultSeoTitle ? 'is-invalid' : ''}`}
                maxLength={200}
                value={globalSeo.defaultSeoTitle}
                onChange={(e) => setGlobalSeo((p) => ({ ...p, defaultSeoTitle: e.target.value }))}
              />
              {globalErrors.defaultSeoTitle && (
                <span className="form-error" role="alert">
                  {globalErrors.defaultSeoTitle}
                </span>
              )}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="seo-keywords">
                Focus Keywords (comma-separated)
                <span className="form-hint">{globalSeo.seoKeywords.length}/400</span>
              </label>
              <input
                id="seo-keywords"
                className={`form-control ${globalErrors.seoKeywords ? 'is-invalid' : ''}`}
                maxLength={400}
                value={globalSeo.seoKeywords}
                onChange={(e) => setGlobalSeo((p) => ({ ...p, seoKeywords: e.target.value }))}
              />
              {globalErrors.seoKeywords && (
                <span className="form-error" role="alert">
                  {globalErrors.seoKeywords}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="seo-default-desc">
              Default Meta Description
              <span className="form-hint">{globalSeo.defaultMetaDescription.length}/500</span>
            </label>
            <textarea
              id="seo-default-desc"
              className={`form-control ${globalErrors.defaultMetaDescription ? 'is-invalid' : ''}`}
              style={{ minHeight: 75 }}
              maxLength={500}
              value={globalSeo.defaultMetaDescription}
              onChange={(e) =>
                setGlobalSeo((p) => ({ ...p, defaultMetaDescription: e.target.value }))
              }
            />
            {globalErrors.defaultMetaDescription && (
              <span className="form-error" role="alert">
                {globalErrors.defaultMetaDescription}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={globalSeo.robotsIndex}
                onChange={(e) => setGlobalSeo((p) => ({ ...p, robotsIndex: e.target.checked }))}
              />
              <span>Allow search engines to index this site</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={globalSeo.sitemapEnabled}
                onChange={(e) => setGlobalSeo((p) => ({ ...p, sitemapEnabled: e.target.checked }))}
              />
              <span>Enable XML sitemap metadata</span>
            </label>
          </div>
        </div>
      </form>

      <div className="card">
        <div className="card-header">
          <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Pages & Posts SEO Audit</h3>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Title & Slug</th>
                <th>SEO Title</th>
                <th>Meta Description</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Edit</th>
              </tr>
            </thead>
            <tbody>
              {[
                ...pages.map((p) => ({ ...p, _type: 'page' })),
                ...posts.map((p) => ({ ...p, _type: 'post' })),
              ].map((item) => (
                <tr key={`${item._type}-${item.id}`}>
                  <td>
                    <span className="badge badge-info" style={{ textTransform: 'uppercase' }}>
                      {item._type}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{item.title}</div>
                    <code>
                      /{item._type === 'page' ? 'page' : 'blog'}/{item.slug}
                    </code>
                  </td>
                  <td>
                    {item.seoTitle || (
                      <span style={{ color: 'var(--warning)' }}>Using default title</span>
                    )}
                  </td>
                  <td style={{ maxWidth: 280 }}>
                    {item.metaDescription ? (
                      <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {item.metaDescription.slice(0, 85)}
                        {item.metaDescription.length > 85 ? '...' : ''}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--warning)', fontSize: '0.84rem' }}>
                        Missing description
                      </span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEntityEdit(item._type, item)}
                    >
                      <Edit3 size={14} />
                      <span>Edit SEO</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit SEO — ${editTarget?.title || ''}`}
      >
        {editTarget && (
          <form onSubmit={handleSaveEntity} className="form-grid" noValidate>
            {entityErrors.form && (
              <div className="alert alert-error" role="alert">
                <span>{entityErrors.form}</span>
              </div>
            )}
            <div className="serp-preview">
              <div className="serp-url">
                sitesync.dev/{editTarget.type === 'page' ? 'page' : 'blog'}/{editTarget.slug}
              </div>
              <div className="serp-title">{editTarget.seoTitle || editTarget.title}</div>
              <div className="serp-desc">
                {editTarget.metaDescription || globalSeo.defaultMetaDescription}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="entity-seo-slug">
                URL Slug *
              </label>
              <input
                id="entity-seo-slug"
                className={`form-control ${entityErrors.slug ? 'is-invalid' : ''}`}
                maxLength={200}
                value={editTarget.slug}
                onChange={(e) => {
                  setEditTarget((p) => ({
                    ...p,
                    slug: e.target.value.toLowerCase().replace(/\s+/g, '-'),
                  }));
                  if (entityErrors.slug) setEntityErrors((er) => ({ ...er, slug: '' }));
                }}
                onBlur={() => setEditTarget((p) => ({ ...p, slug: slugify(p.slug) }))}
                required
              />
              {entityErrors.slug && (
                <span className="form-error" role="alert">
                  {entityErrors.slug}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="entity-seo-title">
                SEO Title
                <span className="form-hint">{editTarget.seoTitle.length}/200</span>
              </label>
              <AutoWrapInput
                id="entity-seo-title"
                maxLength={200}
                value={editTarget.seoTitle}
                onChange={(seoTitle) => setEditTarget((p) => ({ ...p, seoTitle }))}
                hasError={Boolean(entityErrors.seoTitle)}
              />
              {entityErrors.seoTitle && (
                <span className="form-error" role="alert">
                  {entityErrors.seoTitle}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="entity-seo-desc">
                Meta Description
                <span className="form-hint">{editTarget.metaDescription.length}/500</span>
              </label>
              <textarea
                id="entity-seo-desc"
                className={`form-control ${entityErrors.metaDescription ? 'is-invalid' : ''}`}
                style={{ minHeight: 86 }}
                maxLength={500}
                value={editTarget.metaDescription}
                onChange={(e) =>
                  setEditTarget((p) => ({ ...p, metaDescription: e.target.value }))
                }
              />
              {entityErrors.metaDescription && (
                <span className="form-error" role="alert">
                  {entityErrors.metaDescription}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="entity-seo-canonical">
                Canonical URL
              </label>
              <input
                id="entity-seo-canonical"
                type="url"
                className={`form-control ${entityErrors.canonicalUrl ? 'is-invalid' : ''}`}
                maxLength={500}
                placeholder="https://yourdomain.com/..."
                value={editTarget.canonicalUrl}
                onChange={(e) => {
                  setEditTarget((p) => ({ ...p, canonicalUrl: e.target.value }));
                  if (entityErrors.canonicalUrl) {
                    setEntityErrors((er) => ({ ...er, canonicalUrl: '' }));
                  }
                }}
              />
              {entityErrors.canonicalUrl && (
                <span className="form-error" role="alert">
                  {entityErrors.canonicalUrl}
                </span>
              )}
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={editTarget.noIndex}
                onChange={(e) => setEditTarget((p) => ({ ...p, noIndex: e.target.checked }))}
              />
              <span>No-Index this {editTarget.type}</span>
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditTarget(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={savingEntity}>
                {savingEntity ? 'Saving...' : 'Save SEO Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
