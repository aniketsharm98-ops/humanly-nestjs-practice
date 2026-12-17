import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Globe, Image as ImageIcon, Plus, Save, X } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { slugify, toDateTimeLocalInput } from '../../utils/formatters';
import { validateHttpUrl, validateSlug, validateText } from '../../utils/validation';
import ContentToolbar from '../../components/admin/ContentToolbar';
import RichContent from '../../components/common/RichContent';
import StatusBadge from '../../components/common/StatusBadge';
import MediaPickerModal from '../../components/common/MediaPickerModal';
import Modal from '../../components/common/Modal';
import SafeImage from '../../components/common/SafeImage';
import AutoWrapInput from '../../components/common/AutoWrapInput';

export default function PostEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const textareaRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [slugLocked, setSlugLocked] = useState(isEditing);
  const [categories, setCategories] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [showInlinePreview, setShowInlinePreview] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    status: 'DRAFT',
    categoryId: '',
    tags: [],
    featuredImageId: null,
    featuredImageUrl: '',
    publishedAt: '',
    seoTitle: '',
    metaDescription: '',
    canonicalUrl: '',
    noIndex: false,
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const cats = await api.get('/admin/categories');
        if (!active) return;
        setCategories(cats);

        if (isEditing) {
          const post = await api.get(`/admin/posts/${id}`);
          if (!active) return;
          setForm({
            title: post.title || '',
            slug: post.slug || '',
            excerpt: post.excerpt || '',
            content: post.content || '',
            status: post.status || 'DRAFT',
            categoryId: post.categoryId ? String(post.categoryId) : '',
            tags: (post.tags || []).map((t) => t.name),
            featuredImageId: post.featuredImageId || null,
            featuredImageUrl: post.featuredImageUrl || '',
            publishedAt: toDateTimeLocalInput(post.publishedAt),
            seoTitle: post.seoTitle || '',
            metaDescription: post.metaDescription || '',
            canonicalUrl: post.canonicalUrl || '',
            noIndex: Boolean(post.noIndex),
          });
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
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
    if (fieldErrors.title) setFieldErrors((er) => ({ ...er, title: '' }));
  };

  const addTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    if (clean.length > 50) {
      setFieldErrors((er) => ({ ...er, tags: 'Each tag cannot exceed 50 characters.' }));
      return;
    }
    if (form.tags.length >= 25) {
      setFieldErrors((er) => ({ ...er, tags: 'Maximum 25 tags allowed per post.' }));
      return;
    }
    if (!form.tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setForm((prev) => ({ ...prev, tags: [...prev.tags, clean] }));
    }
    setTagInput('');
    if (fieldErrors.tags) setFieldErrors((er) => ({ ...er, tags: '' }));
  };

  const removeTag = (tagToRemove) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove),
    }));
  };

  const validateForm = () => {
    const errors = {};
    const titleErr = validateText(form.title, { label: 'Post title', required: true, min: 1, max: 200 });
    if (titleErr) errors.title = titleErr;

    const slugErr = validateSlug(form.slug, { required: false, max: 200 });
    if (slugErr) errors.slug = slugErr;

    const excerptErr = validateText(form.excerpt, {
      label: 'Excerpt',
      required: false,
      max: 600,
      allowNewlines: true,
    });
    if (excerptErr) errors.excerpt = excerptErr;

    if (form.publishedAt) {
      const parsedDate = new Date(form.publishedAt);
      if (Number.isNaN(parsedDate.getTime())) {
        errors.publishedAt = 'Please enter a valid publish date and time.';
      }
    }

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

  const submitPost = async (targetStatus) => {
    setError('');
    if (!validateForm() || saving) {
      return;
    }

    setSaving(true);
    try {
      const nextStatus = targetStatus || form.status;
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || undefined,
        excerpt: form.excerpt.trim() || null,
        content: form.content,
        status: nextStatus,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        tags: form.tags,
        featuredImageId: form.featuredImageId || null,
        featuredImageUrl: form.featuredImageUrl.trim() || null,
        publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : null,
        seoTitle: form.seoTitle.trim() || null,
        metaDescription: form.metaDescription.trim() || null,
        canonicalUrl: form.canonicalUrl.trim() || null,
        noIndex: form.noIndex,
      };

      const saved = isEditing
        ? await api.put(`/admin/posts/${id}`, payload)
        : await api.post('/admin/posts', payload);

      toast.success(
        saved.status === 'PUBLISHED'
          ? `Post "${saved.title}" published!`
          : `Draft "${saved.title}" saved.`
      );
      navigate('/admin/posts');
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
        <span>Loading post editor...</span>
      </div>
    );
  }

  return (
    <>
      <div className="page-header-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/admin/posts" className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} />
            <span>Back</span>
          </Link>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isEditing ? 'Edit Blog Post' : 'New Blog Post'}
            <StatusBadge status={form.status} />
          </h2>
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
            onClick={() => submitPost('DRAFT')}
          >
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save Draft'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={() => submitPost('PUBLISHED')}
          >
            <Globe size={15} />
            <span>{saving ? 'Publishing...' : 'Publish Post'}</span>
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
              <label className="form-label" htmlFor="post-title">
                Post Title *
              </label>
              <AutoWrapInput
                id="post-title"
                placeholder="e.g., How SiteSync Scales Content Publishing"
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
              <label className="form-label" htmlFor="post-slug">
                URL Slug
              </label>
              <input
                id="post-slug"
                className={`form-control ${fieldErrors.slug ? 'is-invalid' : ''}`}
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
              <span className="form-hint">Public URL: /blog/{form.slug || 'your-slug'}</span>
              {fieldErrors.slug && (
                <span className="form-error" role="alert">
                  {fieldErrors.slug}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="post-excerpt">
                Excerpt
                <span className="form-hint">{form.excerpt.length}/600</span>
              </label>
              <textarea
                id="post-excerpt"
                className={`form-control ${fieldErrors.excerpt ? 'is-invalid' : ''}`}
                style={{ minHeight: 74 }}
                maxLength={600}
                placeholder="Short summary for blog listing cards..."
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
              <label className="form-label" htmlFor="post-content">
                Article Content (Markdown supported)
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
                  id="post-content"
                  ref={textareaRef}
                  className="form-control editor-textarea"
                  placeholder="Write your article..."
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
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Publishing & Schedule</h3>
            </div>
            <div className="card-body form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="post-status">
                  Status
                </label>
                <select
                  id="post-status"
                  className="form-control"
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="post-published-at">
                  Publish Date
                </label>
                <input
                  id="post-published-at"
                  type="datetime-local"
                  className={`form-control ${fieldErrors.publishedAt ? 'is-invalid' : ''}`}
                  value={form.publishedAt}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, publishedAt: e.target.value }));
                    if (fieldErrors.publishedAt) {
                      setFieldErrors((er) => ({ ...er, publishedAt: '' }));
                    }
                  }}
                />
                {fieldErrors.publishedAt ? (
                  <span className="form-error" role="alert">
                    {fieldErrors.publishedAt}
                  </span>
                ) : (
                  <span className="form-hint">Defaults to current time when published.</span>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Taxonomy</h3>
            </div>
            <div className="card-body form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="post-category">
                  Category
                </label>
                <select
                  id="post-category"
                  className="form-control"
                  value={form.categoryId}
                  onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                >
                  <option value="">Uncategorized</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="post-tag-input">
                  Tags
                </label>
                <div className="input-action-row">
                  <input
                    id="post-tag-input"
                    className={`form-control ${fieldErrors.tags ? 'is-invalid' : ''}`}
                    placeholder="Add tag & press Enter"
                    maxLength={50}
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={addTag}
                    aria-label="Add tag"
                  >
                    <Plus size={15} />
                  </button>
                </div>
                {fieldErrors.tags && (
                  <span className="form-error" role="alert">
                    {fieldErrors.tags}
                  </span>
                )}
                {form.tags.length > 0 && (
                  <div className="tags-input-wrap">
                    {form.tags.map((tag) => (
                      <span key={tag} className="tag-chip">
                        #{tag}
                        <button type="button" onClick={() => removeTag(tag)} aria-label={`Remove ${tag}`}>
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Featured Image</h3>
            </div>
            <div className="card-body form-grid">
              {form.featuredImageUrl ? (
                <div>
                  <SafeImage
                    src={resolveAssetUrl(form.featuredImageUrl)}
                    alt="Featured"
                    style={{
                      width: '100%',
                      height: 160,
                      objectFit: 'cover',
                      borderRadius: 8,
                      border: '1px solid var(--border-color)',
                      marginBottom: 10,
                    }}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setMediaPickerOpen(true)}
                    >
                      Change Image
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() =>
                        setForm((p) => ({ ...p, featuredImageId: null, featuredImageUrl: '' }))
                      }
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setMediaPickerOpen(true)}
                >
                  <ImageIcon size={16} />
                  <span>Choose from Media Library</span>
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>SEO Metadata</h3>
            </div>
            <div className="card-body form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="post-seo-title">
                  SEO Title
                  <span className="form-hint">{form.seoTitle.length}/200</span>
                </label>
                <AutoWrapInput
                  id="post-seo-title"
                  maxLength={200}
                  placeholder={form.title || 'Post SEO title'}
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
                <label className="form-label" htmlFor="post-meta-desc">
                  Meta Description
                  <span className="form-hint">{form.metaDescription.length}/500</span>
                </label>
                <textarea
                  id="post-meta-desc"
                  className={`form-control ${fieldErrors.metaDescription ? 'is-invalid' : ''}`}
                  style={{ minHeight: 80 }}
                  maxLength={500}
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
                <label className="form-label" htmlFor="post-canonical">
                  Canonical URL
                </label>
                <input
                  id="post-canonical"
                  type="url"
                  className={`form-control ${fieldErrors.canonicalUrl ? 'is-invalid' : ''}`}
                  maxLength={500}
                  placeholder="https://yourdomain.com/blog/slug"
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

      <MediaPickerModal
        isOpen={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(media) =>
          setForm((p) => ({
            ...p,
            featuredImageId: media.id,
            featuredImageUrl: media.url,
          }))
        }
      />

      <Modal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        title={`Post Preview — ${form.title || 'Untitled Post'}`}
        size="lg"
      >
        {form.featuredImageUrl && (
          <SafeImage
            src={resolveAssetUrl(form.featuredImageUrl)}
            alt={form.title}
            className="article-cover"
          />
        )}
        <h1 style={{ margin: '0 0 10px' }}>{form.title || 'Untitled Post'}</h1>
        {form.excerpt && (
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>{form.excerpt}</p>
        )}
        <RichContent content={form.content} />
      </Modal>
    </>
  );
}
