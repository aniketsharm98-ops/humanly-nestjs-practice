import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Menu as MenuIcon,
  Newspaper,
  SearchCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { resolveAssetUrl } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import RichContent from '../../components/common/RichContent';
import EmptyState from '../../components/common/EmptyState';
import SafeImage from '../../components/common/SafeImage';
import Reveal from '../../components/common/Reveal';
import FaqSection from '../../components/public/FaqSection';

const PLATFORM_FEATURES = [
  {
    icon: Globe,
    title: 'Instant Draft-to-Publish',
    description:
      'Keep works-in-progress private as drafts, preview live formatting, and publish to the public site in one click.',
  },
  {
    icon: Newspaper,
    title: 'Editorial Blog & Taxonomy',
    description:
      'Organize stories with categories, tags, featured media, publish timestamps, and instant search filtering.',
  },
  {
    icon: ImageIcon,
    title: 'Media Library & Asset Safety',
    description:
      'Upload verified images with alt text and automatic reference cleanup so deleting assets never leaves broken links.',
  },
  {
    icon: MenuIcon,
    title: 'Dynamic Menu Management',
    description:
      'Restructure header and footer navigation items and link order visually without touching application code.',
  },
  {
    icon: SearchCheck,
    title: 'Built-In SEO & SERP Preview',
    description:
      'Tune SEO titles, meta descriptions, canonical URLs, and clean slugs with real-time search snippet previews.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    description:
      'Govern team access across Super Admin, Admin, and Editor roles backed by bcrypt hashing and JWT verification.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Author & Preview',
    description:
      'Create pages or blog articles in the distraction-free editor with Markdown formatting, SEO metadata, and live modal previews.',
  },
  {
    step: '02',
    title: 'Persist in PostgreSQL',
    description:
      'Every update is validated on the Express API with Zod and committed reliably through Prisma ORM with activity audit logs.',
  },
  {
    step: '03',
    title: 'Sync Everywhere Live',
    description:
      'Published pages, posts, navigation menus, and site branding update across the public website immediately—drafts stay hidden.',
  },
];

export default function HomePage() {
  const { bootstrap } = useOutletContext();
  const {
    settings,
    homePage,
    publishedPages = [],
    latestPosts = [],
    categories = [],
  } = bootstrap;

  const [previewTab, setPreviewTab] = useState('overview');

  const secondaryPages = publishedPages.filter((p) => !p.isHome).slice(0, 3);

  return (
    <>
      {/* Animated SaaS Hero + Interactive Workspace Preview */}
      <section className="public-hero">
        <div className="hero-orb hero-orb-1" aria-hidden="true" />
        <div className="hero-orb hero-orb-2" aria-hidden="true" />

        <div className="public-container hero-split">
          <div>
            <div className="hero-badge">
              <Sparkles size={15} />
              <span>{settings.tagline || 'Update Once. Live Everywhere.'}</span>
            </div>
            <h1 className="hero-title">
              {settings.heroTitle || settings.tagline || 'Update Once. Live Everywhere.'}
            </h1>
            <p className="hero-subtitle">
              {settings.heroSubtitle || settings.siteDescription}
            </p>
            <div className="hero-actions">
              <Link to={settings.heroCtaUrl || '/blog'} className="btn btn-primary btn-lg">
                <span>{settings.heroCtaLabel || 'Explore Blog'}</span>
                <ArrowRight size={17} />
              </Link>
              <Link to="/page/features" className="btn btn-secondary btn-lg">
                <span>Explore Features</span>
              </Link>
            </div>

            <div className="hero-metrics-strip">
              <div className="hero-metric-item">
                <strong>{publishedPages.length}</strong>
                <span>Published Pages</span>
              </div>
              <div className="hero-metric-item">
                <strong>{latestPosts.length}+</strong>
                <span>Live Articles</span>
              </div>
              <div className="hero-metric-item">
                <strong>{categories.length}</strong>
                <span>Editorial Topics</span>
              </div>
            </div>
          </div>

          <div className="preview-window" aria-label="Interactive SiteSync Workspace Preview">
            <div className="preview-window-bar">
              <div className="window-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="preview-tabs" role="tablist" aria-label="Workspace Preview Tabs">
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewTab === 'overview'}
                  className={`preview-tab-btn ${previewTab === 'overview' ? 'active' : ''}`}
                  onClick={() => setPreviewTab('overview')}
                >
                  Overview
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewTab === 'pages'}
                  className={`preview-tab-btn ${previewTab === 'pages' ? 'active' : ''}`}
                  onClick={() => setPreviewTab('pages')}
                >
                  Live Pages
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewTab === 'blog'}
                  className={`preview-tab-btn ${previewTab === 'blog' ? 'active' : ''}`}
                  onClick={() => setPreviewTab('blog')}
                >
                  Blog & Topics
                </button>
              </div>
            </div>

            <div className="preview-window-body">
              {previewTab === 'overview' && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '0.95rem' }}>{settings.siteName} Sync Status</strong>
                    <span className="badge badge-published">
                      <CheckCircle2 size={12} /> PostgreSQL Live
                    </span>
                  </div>
                  <div className="preview-mini-grid">
                    <div className="preview-stat-box">
                      <strong>{publishedPages.length}</strong>
                      <span>Published Pages</span>
                    </div>
                    <div className="preview-stat-box">
                      <strong>{latestPosts.length}</strong>
                      <span>Recent Posts</span>
                    </div>
                    <div className="preview-stat-box">
                      <strong>{categories.length}</strong>
                      <span>Categories</span>
                    </div>
                  </div>
                  <div className="preview-row-item">
                    <span>Active Brand</span>
                    <code>{settings.siteName}</code>
                  </div>
                  <div className="preview-row-item">
                    <span>Database Engine</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                      <Database size={14} color="var(--brand-indigo)" /> PostgreSQL + Prisma
                    </span>
                  </div>
                </>
              )}

              {previewTab === 'pages' && (
                <>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    PUBLISHED ROUTES SYNCED FROM DATABASE
                  </div>
                  {publishedPages.slice(0, 4).map((p) => (
                    <Link key={p.id} to={p.isHome ? '/' : `/page/${p.slug}`} className="preview-row-item">
                      <span style={{ fontWeight: 600 }}>{p.title}</span>
                      <code>{p.isHome ? '/' : `/page/${p.slug}`}</code>
                    </Link>
                  ))}
                </>
              )}

              {previewTab === 'blog' && (
                <>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    LATEST EDITORIAL STORIES
                  </div>
                  {latestPosts.slice(0, 3).map((post) => (
                    <Link key={post.id} to={`/blog/${post.slug}`} className="preview-row-item">
                      <span
                        style={{
                          fontWeight: 600,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {post.title}
                      </span>
                      <span className="badge badge-info" style={{ flexShrink: 0 }}>
                        {post.category?.name || 'Article'}
                      </span>
                    </Link>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Homepage Content from PostgreSQL */}
      {homePage && (
        <section className="public-section">
          <div className="public-container">
            <Reveal>
              <div className="card">
                <div className="card-body" style={{ padding: 32 }}>
                  <span className="section-eyebrow">Live Homepage Content</span>
                  <h2 style={{ marginTop: 0 }}>{homePage.title}</h2>
                  <RichContent content={homePage.content} />
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* Feature Showcase */}
      <section className="public-section public-section-muted">
        <div className="public-container">
          <Reveal>
            <div className="section-head">
              <div>
                <span className="section-eyebrow">Platform Capabilities</span>
                <h2>Built for Modern Publishing Teams</h2>
                <p>
                  Everything needed to author, govern, optimize, and deliver content from one unified
                  full-stack platform.
                </p>
              </div>
              <Link to="/page/features" className="btn btn-secondary">
                <span>Feature Overview</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="cards-grid-3">
              {PLATFORM_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="feature-card">
                    <div className="feature-icon-box">
                      <Icon size={21} />
                    </div>
                    <h3>{feat.title}</h3>
                    <p>{feat.description}</p>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3-Step Workflow Visualization */}
      <section className="public-section">
        <div className="public-container">
          <Reveal>
            <div className="section-head">
              <div>
                <span className="section-eyebrow">How SiteSync Works</span>
                <h2>Update Once. Live Everywhere.</h2>
                <p>
                  A streamlined publishing pipeline connecting your editorial workspace to PostgreSQL
                  and live public routes.
                </p>
              </div>
            </div>

            <div className="workflow-grid">
              {WORKFLOW_STEPS.map((item) => (
                <div key={item.step} className="workflow-step">
                  <div className="workflow-num">{item.step}</div>
                  <h3 style={{ margin: '0 0 8px', fontSize: '1.12rem' }}>{item.title}</h3>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Published Pages Showcase */}
      <section className="public-section public-section-muted">
        <div className="public-container">
          <Reveal>
            <div className="section-head">
              <div>
                <span className="section-eyebrow">Dynamic Pages</span>
                <h2>Explore Published Pages</h2>
                <p>Pages authored in the CMS and synced dynamically from PostgreSQL.</p>
              </div>
            </div>

            {secondaryPages.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No published pages yet"
                description="Publish pages in the SiteSync Admin Panel to showcase them here."
              />
            ) : (
              <div className="cards-grid-3">
                {secondaryPages.map((page) => (
                  <Link key={page.id} to={`/page/${page.slug}`} className="post-card">
                    <div className="post-card-body">
                      <div className="feature-icon-box">
                        <FileText size={20} />
                      </div>
                      <h3 className="post-card-title">{page.title}</h3>
                      <p className="post-card-excerpt">
                        {page.excerpt || 'Read this published page on SiteSync.'}
                      </p>
                      <div className="post-card-footer">
                        <span>/page/{page.slug}</span>
                        <span style={{ color: 'var(--brand-indigo)', fontWeight: 600 }}>
                          Read Page →
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* Blog Showcase */}
      <section className="public-section">
        <div className="public-container">
          <Reveal>
            <div className="section-head">
              <div>
                <span className="section-eyebrow">Editorial Showcase</span>
                <h2>Latest From the Blog</h2>
                <p>Fresh stories, product releases, and engineering notes.</p>
              </div>
              <Link to="/blog" className="btn btn-secondary">
                <span>View All Posts</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            {latestPosts.length === 0 ? (
              <EmptyState
                icon={Newspaper}
                title="No published articles yet"
                description="Publish a blog post from the Admin Panel and it will appear here immediately."
              />
            ) : (
              <div className="cards-grid-3">
                {latestPosts.map((post) => (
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
                      <h3 className="post-card-title">{post.title}</h3>
                      <p className="post-card-excerpt">
                        {post.excerpt || 'Read the full story on the SiteSync blog.'}
                      </p>
                      <div className="post-card-footer">
                        <span>{formatDate(post.publishedAt)}</span>
                        <span style={{ color: 'var(--brand-indigo)', fontWeight: 600 }}>
                          Read More →
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section id="faqs" className="public-section public-section-muted">
        <div className="public-container">
          <Reveal>
            <FaqSection showViewAll idPrefix="home-faq" />
          </Reveal>
        </div>
      </section>

      {/* Closing CTA Banner */}
      <section className="public-section">
        <div className="public-container">
          <Reveal>
            <div className="cta-banner">
              <div>
                <h2>Ready to Explore More Stories?</h2>
                <p>
                  Browse published articles across engineering, product releases, and content strategy
                  or reach out to our team.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/blog" className="btn btn-cta-light btn-lg">
                  <span>Browse the Blog</span>
                  <ArrowRight size={17} />
                </Link>
                <Link
                  to="/page/contact"
                  className="btn btn-lg"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    color: '#ffffff',
                    borderColor: 'rgba(255,255,255,0.32)',
                  }}
                >
                  <span>Contact Us</span>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
