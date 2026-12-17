import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  Globe,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';
import RichContent from '../../components/common/RichContent';

export default function PagesListPage() {
  const toast = useToast();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewPage, setPreviewPage] = useState(null);

  const loadPages = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await api.get(`/admin/pages${query}`);
      setPages(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadPages, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search]);

  const handleToggleStatus = async (page) => {
    const nextStatus = page.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const updated = await api.patch(`/admin/pages/${page.id}/status`, { status: nextStatus });
      setPages((prev) => prev.map((p) => (p.id === page.id ? updated : p)));
      toast.success(
        nextStatus === 'PUBLISHED'
          ? `"${page.title}" is now published.`
          : `"${page.title}" moved to drafts.`
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.del(`/admin/pages/${deleteTarget.id}`);
      setPages((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success(`Deleted page "${deleteTarget.title}".`);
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
          <h2>Pages</h2>
          <p className="page-header-sub">
            Create, preview, publish, and organize dynamic website pages.
          </p>
        </div>
        <Link to="/admin/pages/new" className="btn btn-primary">
          <FilePlus2 size={16} />
          <span>Create Page</span>
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="toolbar-row" style={{ width: '100%' }}>
            <div className="toolbar-filters">
              <div className="search-input-wrap">
                <Search size={16} />
                <input
                  aria-label="Search pages"
                  className="form-control"
                  placeholder="Search pages by title or slug..."
                  maxLength={120}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter pages by status"
                className="form-control filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {pages.length} {pages.length === 1 ? 'page' : 'pages'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Loading pages...</span>
          </div>
        ) : pages.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No pages found"
            description="Create your first dynamic page or adjust your search filters."
            action={
              <Link to="/admin/pages/new" className="btn btn-primary btn-sm">
                Create Page
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>URL Slug</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((page) => (
                  <tr key={page.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {page.title}{' '}
                        {page.isHome && (
                          <span className="badge badge-info" style={{ marginLeft: 6 }}>
                            Homepage
                          </span>
                        )}
                      </div>
                      {page.excerpt && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {page.excerpt.slice(0, 75)}
                          {page.excerpt.length > 75 ? '...' : ''}
                        </div>
                      )}
                    </td>
                    <td>
                      <code>/page/{page.slug}</code>
                    </td>
                    <td>
                      <StatusBadge status={page.status} />
                    </td>
                    <td>{formatDate(page.updatedAt)}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Preview Page"
                          onClick={() => setPreviewPage(page)}
                        >
                          <Eye size={15} />
                        </button>
                        {page.status === 'PUBLISHED' && (
                          <a
                            href={`/page/${page.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost btn-sm"
                            title="Open Live Page"
                          >
                            <ExternalLink size={15} />
                          </a>
                        )}
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            page.status === 'PUBLISHED' ? 'btn-secondary' : 'btn-success-outline'
                          }`}
                          onClick={() => handleToggleStatus(page)}
                        >
                          <Globe size={14} />
                          <span>{page.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</span>
                        </button>
                        <Link to={`/admin/pages/${page.id}/edit`} className="btn btn-secondary btn-sm">
                          <Edit3 size={14} />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setDeleteTarget(page)}
                          title="Delete Page"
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

      <Modal
        isOpen={Boolean(previewPage)}
        onClose={() => setPreviewPage(null)}
        title={`Page Preview — ${previewPage?.title || ''}`}
        size="lg"
        footer={
          <button type="button" className="btn btn-secondary" onClick={() => setPreviewPage(null)}>
            Close Preview
          </button>
        }
      >
        {previewPage && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <StatusBadge status={previewPage.status} />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                /page/{previewPage.slug}
              </span>
            </div>
            <h1 style={{ margin: '0 0 10px' }}>{previewPage.title}</h1>
            {previewPage.excerpt && (
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', marginBottom: 22 }}>
                {previewPage.excerpt}
              </p>
            )}
            <RichContent content={previewPage.content} />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Page"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
      />
    </>
  );
}
