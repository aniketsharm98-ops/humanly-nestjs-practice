import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, FileText, HelpCircle } from 'lucide-react';
import { api } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { parseFaqMarkdown } from '../../utils/faq';
import { applyDocumentSeo } from '../../utils/seo';
import RichContent from '../../components/common/RichContent';
import FaqSection from '../../components/public/FaqSection';
import Reveal from '../../components/common/Reveal';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonArticle } from '../../components/common/SkeletonCards';

export default function DynamicPage({ forcedSlug }) {
  const { slug: routeSlug } = useParams();
  const slug = forcedSlug || routeSlug;
  const { bootstrap } = useOutletContext();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const loadPage = async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const data = await api.get(`/public/pages/${slug}`, { auth: false });
        setPage(data);
        applyDocumentSeo({
          title: data.seoTitle || `${data.title} — ${bootstrap.settings.siteName}`,
          description:
            data.metaDescription || data.excerpt || bootstrap.settings.defaultMetaDescription,
          noIndex: data.noIndex,
        });
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    loadPage();
  }, [slug, bootstrap.settings.siteName, bootstrap.settings.defaultMetaDescription]);

  if (loading) {
    return <SkeletonArticle />;
  }

  if (notFound || !page) {
    return (
      <div className="article-wrap">
        <EmptyState
          icon={FileText}
          title="Page Not Found"
          description="This page does not exist or is still saved as a draft."
          action={
            <Link to="/" className="btn btn-primary">
              Back to Homepage
            </Link>
          }
        />
      </div>
    );
  }

  const isFaqPage = page.template === 'faq' || slug === 'faqs';
  const parsedFaqs = isFaqPage ? parseFaqMarkdown(page.content) : [];

  if (isFaqPage) {
    return (
      <>
        <section className="public-section">
          <div className="public-container">
            <div className="faqs-page-wrap">
              <div className="faqs-page-hero">
                <span className="hero-badge" style={{ marginBottom: 14 }}>
                  <HelpCircle size={14} />
                  <span>Help &amp; Architecture</span>
                </span>
                <h1>{page.title}</h1>
                {page.excerpt && <p>{page.excerpt}</p>}
              </div>

              <Reveal>
                {parsedFaqs.length > 0 ? (
                  <FaqSection items={parsedFaqs} showHeading={false} idPrefix="faqs-page" />
                ) : (
                  <div className="card">
                    <div className="card-body" style={{ padding: 30 }}>
                      <RichContent content={page.content} />
                    </div>
                  </div>
                )}
              </Reveal>
            </div>
          </div>
        </section>

        <section className="public-section public-section-muted">
          <div className="public-container">
            <Reveal>
              <div className="cta-banner">
                <div>
                  <h2>Still Have Questions?</h2>
                  <p>
                    Reach out directly to our team or browse the latest engineering guides on our
                    blog.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <Link to="/page/contact" className="btn btn-cta-light btn-lg">
                    <span>Contact Us</span>
                    <ArrowRight size={17} />
                  </Link>
                  <Link
                    to="/blog"
                    className="btn btn-lg"
                    style={{
                      background: 'rgba(255,255,255,0.14)',
                      color: '#ffffff',
                      borderColor: 'rgba(255,255,255,0.32)',
                    }}
                  >
                    <span>Explore Blog</span>
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </>
    );
  }

  return (
    <article className="article-wrap">
      <div className="article-header">
        <Link
          to="/"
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
          <span>Back to Home</span>
        </Link>
        <h1>{page.title}</h1>
        {page.excerpt && (
          <p style={{ fontSize: '1.12rem', color: 'var(--text-secondary)', margin: '0 0 12px' }}>
            {page.excerpt}
          </p>
        )}
        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Updated {formatDate(page.updatedAt)}
          {page.author?.name ? ` • By ${page.author.name}` : ''}
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ padding: 30 }}>
          <RichContent content={page.content} />
        </div>
      </div>
    </article>
  );
}
