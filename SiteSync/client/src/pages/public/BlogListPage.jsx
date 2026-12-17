import { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { Newspaper, Search } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { applyDocumentSeo } from '../../utils/seo';
import EmptyState from '../../components/common/EmptyState';
import SafeImage from '../../components/common/SafeImage';
import { SkeletonCards } from '../../components/common/SkeletonCards';

export default function BlogListPage() {
  const { bootstrap } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState(searchParams.get('search') || '');
  const [currentPage, setCurrentPage] = useState(1);

  const activeCategory = searchParams.get('category') || '';
  const activeTag = searchParams.get('tag') || '';
  const perPage = Math.max(1, Number(bootstrap.settings.postsPerPage) || 9);

  useEffect(() => {
    applyDocumentSeo({
      title: `Blog — ${bootstrap.settings.siteName}`,
      description: bootstrap.settings.defaultMetaDescription || bootstrap.settings.siteDescription,
    });
  }, [bootstrap.settings]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (activeCategory) params.set('category', activeCategory);
        if (activeTag) params.set('tag', activeTag);
        if (searchText.trim()) params.set('search', searchText.trim());
        const query = params.toString() ? `?${params.toString()}` : '';
        const data = await api.get(`/public/posts${query}`, { auth: false });
        if (!active) return;
        setPosts(data.posts || []);
        setCategories(data.categories || []);
        setTags(data.tags || []);
        setCurrentPage(1);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load blog posts.');
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [activeCategory, activeTag, searchText]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  };

  const totalPages = Math.max(1, Math.ceil(posts.length / perPage));
  const safePage = Math.min(currentPage, totalPages);
  const visiblePosts = posts.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <section className="public-section">
      <div className="public-container">
        <div className="section-head">
          <div>
            <h1 style={{ margin: 0, fontSize: '2.2rem' }}>Editorial Blog</h1>
            <p>Published insights, product announcements, and guides.</p>
          </div>
          <div className="search-input-wrap">
            <Search size={16} />
            <input
              aria-label="Search blog articles"
              className="form-control"
              placeholder="Search articles..."
              maxLength={120}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          <button
            type="button"
            className={`btn btn-sm ${!activeCategory && !activeTag ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setSearchText('');
              setSearchParams({});
            }}
          >
            All Posts
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`btn btn-sm ${activeCategory === cat.slug ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('category', activeCategory === cat.slug ? '' : cat.slug)}
            >
              {cat.name}
            </button>
          ))}
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className={`btn btn-sm ${activeTag === tag.slug ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('tag', activeTag === tag.slug ? '' : tag.slug)}
            >
              #{tag.name}
            </button>
          ))}
        </div>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: 20 }}>
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <SkeletonCards count={3} />
        ) : visiblePosts.length === 0 ? (
          <EmptyState
            icon={Newspaper}
            title="No matching articles"
            description="Try clearing your search or category filters to see all published posts."
          />
        ) : (
          <>
            <div className="cards-grid-3">
              {visiblePosts.map((post) => (
                <Link key={post.id} to={`/blog/${post.slug}`} className="post-card">
                  <div className="post-card-cover">
                    {post.featuredImageUrl ? (
                      <SafeImage
                        src={resolveAssetUrl(post.featuredImageUrl)}
                        alt={post.title}
                        fallback={<Newspaper size={36} />}
                      />
                    ) : (
                      <Newspaper size={36} />
                    )}
                  </div>
                  <div className="post-card-body">
                    {post.category && (
                      <span className="badge badge-info" style={{ width: 'fit-content' }}>
                        {post.category.name}
                      </span>
                    )}
                    <h2 className="post-card-title">{post.title}</h2>
                    <p className="post-card-excerpt">
                      {post.excerpt || 'Click to read the full article.'}
                    </p>
                    {post.tags?.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {post.tags.map((t) => (
                          <span key={t.id} className="badge badge-neutral">
                            #{t.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="post-card-footer">
                      <span>{formatDate(post.publishedAt)}</span>
                      <span style={{ color: 'var(--brand-indigo)', fontWeight: 600 }}>
                        Read Article →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 12,
                  marginTop: 32,
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
