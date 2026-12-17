import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Newspaper, User } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { applyDocumentSeo } from '../../utils/seo';
import RichContent from '../../components/common/RichContent';
import EmptyState from '../../components/common/EmptyState';
import SafeImage from '../../components/common/SafeImage';
import { SkeletonArticle } from '../../components/common/SkeletonCards';

export default function BlogPostPage() {
  const { slug } = useParams();
  const { bootstrap } = useOutletContext();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const loadPost = async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const data = await api.get(`/public/posts/${slug}`, { auth: false });
        setPost(data);
        applyDocumentSeo({
          title: data.seoTitle || `${data.title} — ${bootstrap.settings.siteName}`,
          description: data.metaDescription || data.excerpt || bootstrap.settings.defaultMetaDescription,
          noIndex: data.noIndex,
        });
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    loadPost();
  }, [slug, bootstrap.settings.siteName, bootstrap.settings.defaultMetaDescription]);

  if (loading) {
    return <SkeletonArticle />;
  }

  if (notFound || !post) {
    return (
      <div className="article-wrap">
        <EmptyState
          icon={Newspaper}
          title="Article Not Found"
          description="This post may have been removed or is still in draft status."
          action={
            <Link to="/blog" className="btn btn-primary">
              Back to Blog
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <article className="article-wrap">
      <div className="article-header">
        <Link
          to="/blog"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--brand-indigo)',
            fontSize: '0.9rem',
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={15} />
          <span>All Blog Posts</span>
        </Link>

        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          {post.category && (
            <Link to={`/blog?category=${post.category.slug}`} className="badge badge-info">
              {post.category.name}
            </Link>
          )}
          {post.tags?.map((t) => (
            <Link key={t.id} to={`/blog?tag=${t.slug}`} className="badge badge-neutral">
              #{t.name}
            </Link>
          ))}
        </div>

        <h1>{post.title}</h1>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            fontSize: '0.88rem',
            color: 'var(--text-muted)',
          }}
        >
          {post.author?.name && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <User size={15} />
              {post.author.name}
            </span>
          )}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={15} />
            {formatDate(post.publishedAt)}
          </span>
        </div>
      </div>

      {post.featuredImageUrl && (
        <SafeImage
          src={resolveAssetUrl(post.featuredImageUrl)}
          alt={post.featuredImage?.altText || post.title}
          className="article-cover"
        />
      )}

      <div className="card">
        <div className="card-body" style={{ padding: 32 }}>
          {post.excerpt && (
            <p
              style={{
                fontSize: '1.12rem',
                color: 'var(--text-primary)',
                fontWeight: 500,
                marginBottom: 22,
                paddingBottom: 18,
                borderBottom: '1px solid var(--border-color)',
              }}
            >
              {post.excerpt}
            </p>
          )}
          <RichContent content={post.content} />
        </div>
      </div>
    </article>
  );
}
