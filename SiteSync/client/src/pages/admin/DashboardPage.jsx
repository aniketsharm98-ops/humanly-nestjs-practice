import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FilePlus2,
  FileText,
  ImagePlus,
  Menu,
  Newspaper,
  PenSquare,
  Settings,
} from 'lucide-react';
import { api } from '../../services/api';
import { formatDate, formatRelativeTime } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = () => {
    setLoading(true);
    setError('');
    api
      .get('/admin/dashboard')
      .then((overview) => setData(overview))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    api
      .get('/admin/dashboard')
      .then((overview) => {
        if (active) {
          setData(overview);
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
  }, []);

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <span>Loading dashboard metrics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <span>{error}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadOverview}>
          Retry
        </button>
      </div>
    );
  }

  const { stats, recentActivities, recentPages, recentPosts } = data;

  return (
    <>
      <div className="page-header-row">
        <div>
          <h2>CMS Command Center</h2>
          <p className="page-header-sub">
            Real-time overview of your pages, posts, media assets, and live site activity.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/pages/new" className="btn btn-secondary">
            <FilePlus2 size={16} />
            <span>New Page</span>
          </Link>
          <Link to="/admin/posts/new" className="btn btn-primary">
            <PenSquare size={16} />
            <span>New Post</span>
          </Link>
        </div>
      </div>

      <section className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Pages</div>
            <div className="stat-value">{stats.totalPages}</div>
            <div className="stat-meta">
              {stats.publishedPages} published • {stats.draftPages} draft
            </div>
          </div>
          <div className="stat-icon">
            <FileText size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Blog Posts</div>
            <div className="stat-value">{stats.totalPosts}</div>
            <div className="stat-meta">
              {stats.publishedPosts} published • {stats.draftPosts} draft
            </div>
          </div>
          <div className="stat-icon">
            <Newspaper size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Published Content</div>
            <div className="stat-value">{stats.totalPublished}</div>
            <div className="stat-meta">Live across public website</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Media & Menus</div>
            <div className="stat-value">{stats.totalMedia}</div>
            <div className="stat-meta">
              Assets • {stats.totalMenus} navigation menus
            </div>
          </div>
          <div className="stat-icon">
            <ImagePlus size={22} />
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Quick Actions</h3>
        </div>
        <div className="card-body">
          <div className="quick-actions-grid">
            <Link to="/admin/pages/new" className="quick-action-card">
              <FilePlus2 size={20} color="var(--brand-indigo)" />
              <strong>Create Page</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Build and publish a dynamic page
              </span>
            </Link>
            <Link to="/admin/posts/new" className="quick-action-card">
              <PenSquare size={20} color="var(--brand-indigo)" />
              <strong>Write Blog Post</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Publish news, articles & guides
              </span>
            </Link>
            <Link to="/admin/media" className="quick-action-card">
              <ImagePlus size={20} color="var(--brand-indigo)" />
              <strong>Upload Media</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Add images to Media Library
              </span>
            </Link>
            <Link to="/admin/navigation" className="quick-action-card">
              <Menu size={20} color="var(--brand-indigo)" />
              <strong>Manage Menus</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Edit header & footer navigation
              </span>
            </Link>
            <Link to="/admin/settings" className="quick-action-card">
              <Settings size={20} color="var(--brand-indigo)" />
              <strong>Site Settings</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Brand name, logo & contact info
              </span>
            </Link>
          </div>
        </div>
      </section>

      <div className="dashboard-split">
        <section className="card">
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Recently Updated Content</h3>
            <Link to="/admin/posts" className="btn btn-ghost btn-sm">
              View All
            </Link>
          </div>
          <div className="card-body" style={{ display: 'grid', gap: 16 }}>
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                PAGES
              </h4>
              {recentPages.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No pages yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {recentPages.map((p) => (
                    <Link
                      key={p.id}
                      to={`/admin/pages/${p.id}/edit`}
                      className="menu-item-row"
                    >
                      <div>
                        <strong>{p.title}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          /page/{p.slug} • Updated {formatDate(p.updatedAt)}
                        </div>
                      </div>
                      <StatusBadge status={p.status} />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                BLOG POSTS
              </h4>
              {recentPosts.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No posts yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {recentPosts.map((post) => (
                    <Link
                      key={post.id}
                      to={`/admin/posts/${post.id}/edit`}
                      className="menu-item-row"
                    >
                      <div>
                        <strong>{post.title}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {post.category?.name || 'Uncategorized'} • Updated {formatDate(post.updatedAt)}
                        </div>
                      </div>
                      <StatusBadge status={post.status} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Recent Activity</h3>
          </div>
          <div className="card-body">
            {recentActivities.length === 0 ? (
              <EmptyState
                title="No activity recorded yet"
                description="Actions like publishing pages, uploading media, and updating settings will appear here."
              />
            ) : (
              <div className="activity-list">
                {recentActivities.map((act) => (
                  <div key={act.id} className="activity-item">
                    <div className="activity-dot" />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>{act.description}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {act.action} • {act.entityType} • {formatRelativeTime(act.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
