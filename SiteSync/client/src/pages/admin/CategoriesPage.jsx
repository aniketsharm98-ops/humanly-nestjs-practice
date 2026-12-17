import { useEffect, useState } from 'react';
import { Edit3, FolderTree, Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { slugify } from '../../utils/formatters';
import { validateSlug, validateText } from '../../utils/validation';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';

export default function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/admin/categories'), api.get('/admin/tags')])
      .then(([catList, tagList]) => {
        if (active) {
          setCategories(catList);
          setTags(tagList);
        }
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

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', slug: '', description: '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({ name: cat.name, slug: cat.slug, description: cat.description || '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errors = {};
    const nameErr = validateText(form.name, { label: 'Category name', required: true, max: 100 });
    if (nameErr) errors.name = nameErr;
    const slugErr = validateSlug(form.slug, { required: false, max: 120 });
    if (slugErr) errors.slug = slugErr;
    const descErr = validateText(form.description, {
      label: 'Description',
      required: false,
      max: 400,
      allowNewlines: true,
    });
    if (descErr) errors.description = descErr;

    setFormErrors(errors);
    if (Object.keys(errors).length > 0 || saving) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim() || null,
      };
      if (editing) {
        const updated = await api.put(`/admin/categories/${editing.id}`, payload);
        setCategories((prev) => prev.map((c) => (c.id === editing.id ? updated : c)));
        toast.success(`Updated category "${updated.name}".`);
      } else {
        const created = await api.post('/admin/categories', payload);
        setCategories((prev) => [...prev, created]);
        toast.success(`Created category "${created.name}".`);
      }
      setModalOpen(false);
    } catch (err) {
      setFormErrors({ form: err.message });
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.del(`/admin/categories/${deleteTarget.id}`);
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success(`Deleted category "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header-row">
        <div>
          <h2>Categories & Tags</h2>
          <p className="page-header-sub">
            Organize blog posts by topic categories and inspect active tags.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} />
          <span>New Category</span>
        </button>
      </div>

      <div className="dashboard-split">
        <div className="card">
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Categories</h3>
          </div>
          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
              <span>Loading categories...</span>
            </div>
          ) : categories.length === 0 ? (
            <EmptyState
              icon={FolderTree}
              title="No categories yet"
              description="Create categories to group your blog articles."
              action={
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  Add Category
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Slug</th>
                    <th>Posts</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{cat.name}</div>
                        {cat.description && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {cat.description}
                          </div>
                        )}
                      </td>
                      <td>
                        <code>{cat.slug}</code>
                      </td>
                      <td>{cat._count?.posts ?? 0}</td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            aria-label={`Edit ${cat.name}`}
                            onClick={() => openEdit(cat)}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            aria-label={`Delete ${cat.name}`}
                            onClick={() => setDeleteTarget(cat)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card" style={{ height: 'fit-content' }}>
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Active Tags</h3>
          </div>
          <div className="card-body">
            {tags.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                Tags are created automatically when you add them to blog posts.
              </p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {tags.map((tag) => (
                  <span key={tag.id} className="tag-chip">
                    #{tag.name} ({tag._count?.posts ?? 0})
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Create Category'}
        size="sm"
      >
        <form onSubmit={handleSave} className="form-grid" noValidate>
          {formErrors.form && (
            <div className="alert alert-error" role="alert">
              <span>{formErrors.form}</span>
            </div>
          )}
          <div className="form-group">
            <label className="form-label" htmlFor="cat-name">
              Name *
            </label>
            <input
              id="cat-name"
              className={`form-control ${formErrors.name ? 'is-invalid' : ''}`}
              maxLength={100}
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({
                  ...p,
                  name: e.target.value,
                  slug: editing ? p.slug : slugify(e.target.value),
                }));
                if (formErrors.name) setFormErrors((er) => ({ ...er, name: '' }));
              }}
              aria-invalid={formErrors.name ? 'true' : undefined}
              required
            />
            {formErrors.name && (
              <span className="form-error" role="alert">
                {formErrors.name}
              </span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cat-slug">
              Slug
            </label>
            <input
              id="cat-slug"
              className={`form-control ${formErrors.slug ? 'is-invalid' : ''}`}
              maxLength={120}
              value={form.slug}
              onChange={(e) => {
                setForm((p) => ({ ...p, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }));
                if (formErrors.slug) setFormErrors((er) => ({ ...er, slug: '' }));
              }}
              onBlur={() => setForm((p) => ({ ...p, slug: slugify(p.slug) }))}
            />
            {formErrors.slug && (
              <span className="form-error" role="alert">
                {formErrors.slug}
              </span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cat-desc">
              Description
            </label>
            <textarea
              id="cat-desc"
              className={`form-control ${formErrors.description ? 'is-invalid' : ''}`}
              style={{ minHeight: 80 }}
              maxLength={400}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
            {formErrors.description && (
              <span className="form-error" role="alert">
                {formErrors.description}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name}"? Existing posts in this category will become uncategorized.`}
      />
    </>
  );
}
