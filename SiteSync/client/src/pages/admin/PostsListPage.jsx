import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  ExternalLink,
  Eye,
  Globe,
  Newspaper,
  PenSquare,
  Search,
  Trash2,
} from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';
import RichContent from '../../components/common/RichContent';

export default function PostsListPage() {
  const toast = useToast();
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [previewPost, setPreviewPost] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (categoryFilter) params.set('category', categoryFilter);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';

      const [postList, catList] = await Promise.all([
        api.get(`/admin/posts${query}`),
        api.get('/admin/categories'),
      ]);
      setPosts(postList);
      setCategories(catList);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, categoryFilter, search]);

  const handleToggleStatus = async (post) => {
    const nextStatus = post.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const updated = await api.put(`/admin/posts/${post.id}`, { status: nextStatus });
      setPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
      toast.success(
        nextStatus === 'PUBLISHED'
          ? `"${post.title}" published to blog.`
          : `"${post.title}" moved to drafts.`
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.del(`/admin/posts/${deleteTarget.id}`);
      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success(`Deleted post "${deleteTarget.title}".`);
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
          <h2>Blog Posts</h2>
          <p className="page-header-sub">
            Write, categorize, tag, schedule, and publish stories across your site.
          </p>
        </div>
        <Link to="/admin/posts/new" className="btn btn-primary">
          <PenSquare size={16} />
          <span>New Blog Post</span>
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="toolbar-row" style={{ width: '100%' }}>
            <div className="toolbar-filters">
              <div className="search-input-wrap">
                <Search size={16} />
                <input
                  aria-label="Search blog posts"
                  className="form-control"
                  placeholder="Search posts..."
                  maxLength={120}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter posts by status"
                className="form-control filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
              </select>
              <select
                aria-label="Filter posts by category"
                className="form-control filter-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {posts.length} {posts.length === 1 ? 'post' : 'posts'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Loading posts...</span>
          </div>
        ) : posts.length === 0 ? (
          <EmptyState
            icon={Newspaper}
            title="No blog posts found"
            description="Create a new blog post or adjust your filters."
            action={
              <Link to="/admin/posts/new" className="btn btn-primary btn-sm">
                Write Blog Post
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Post</th>
                  <th>Category & Tags</th>
                  <th>Status</th>
                  <th>Publish Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {post.featuredImageUrl ? (
                          <img
                            src={resolveAssetUrl(post.featuredImageUrl)}
                            alt={post.title}
                            className="thumb-sm"
                          />
                        ) : (
                          <div
                            className="thumb-sm"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--text-muted)',
                            }}
                          >
                            <Newspaper size={15} />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600 }}>{post.title}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            /blog/{post.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span className="badge badge-info" style={{ width: 'fit-content' }}>
                          {post.category?.name || 'Uncategorized'}
                        </span>
                        {post.tags?.length > 0 && (
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {post.tags.map((t) => (
                              <span key={t.id} className="badge badge-neutral">
                                #{t.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={post.status} />
                    </td>
                    <td>{formatDate(post.publishedAt)}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Preview Post"
                          onClick={() => setPreviewPost(post)}
                        >
                          <Eye size={15} />
                        </button>
                        {post.status === 'PUBLISHED' && (
                          <a
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost btn-sm"
                            title="Open Live Post"
                          >
                            <ExternalLink size={15} />
                          </a>
                        )}
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            post.status === 'PUBLISHED' ? 'btn-secondary' : 'btn-success-outline'
                          }`}
                          onClick={() => handleToggleStatus(post)}
                        >
                          <Globe size={14} />
                          <span>{post.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</span>
                        </button>
                        <Link to={`/admin/posts/${post.id}/edit`} className="btn btn-secondary btn-sm">
                          <Edit3 size={14} />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setDeleteTarget(post)}
                          title="Delete Post"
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
        isOpen={Boolean(previewPost)}
        onClose={() => setPreviewPost(null)}
        title={`Post Preview — ${previewPost?.title || ''}`}
        size="lg"
      >
        {previewPost && (
          <div>
            {previewPost.featuredImageUrl && (
              <img
                src={resolveAssetUrl(previewPost.featuredImageUrl)}
                alt={previewPost.title}
                className="article-cover"
              />
            )}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              <StatusBadge status={previewPost.status} />
              {previewPost.category && (
                <span className="badge badge-info">{previewPost.category.name}</span>
              )}
            </div>
            <h1 style={{ margin: '0 0 10px' }}>{previewPost.title}</h1>
            <RichContent content={previewPost.content} />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Blog Post"
        message={`Permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
      />
    </>
  );
}
