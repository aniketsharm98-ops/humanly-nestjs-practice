const path = require('path');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../src/utils/password');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

async function ensureMenuWithItems({ name, slug, location, items }) {
  const menu = await prisma.navigationMenu.upsert({
    where: { slug },
    update: { name, location },
    create: { name, slug, location },
  });

  const existingItems = await prisma.navigationItem.findMany({
    where: { menuId: menu.id },
    orderBy: { order: 'asc' },
  });

  if (existingItems.length === 0) {
    await prisma.navigationItem.createMany({
      data: items.map((item, idx) => ({
        menuId: menu.id,
        label: item.label,
        url: item.url,
        target: item.target || '_self',
        order: item.order ?? idx,
      })),
    });
  }

  return menu;
}

async function main() {
  const adminName = process.env.SEED_ADMIN_NAME || 'SiteSync Admin';
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || '';

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in server/.env before seeding.'
    );
  }

  const passwordHash = await hashPassword(adminPassword);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName, passwordHash, role: 'SUPER_ADMIN', isActive: true },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  });

  await prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      siteName: 'SiteSync',
      tagline: 'Update Once. Live Everywhere.',
      siteDescription:
        'A full-stack content management platform built to publish pages, editorial posts, navigation, and SEO metadata seamlessly.',
      contactEmail: 'hello@sitesync.dev',
      contactPhone: '+1 (555) 234-8910',
      contactAddress: '100 Cloud Sync Way, San Francisco, CA',
      heroTitle: 'Update Once. Live Everywhere.',
      heroSubtitle:
        'Manage pages, editorial posts, media assets, navigation menus, and SEO metadata from one unified command center backed by PostgreSQL.',
      heroCtaLabel: 'Read the Blog',
      heroCtaUrl: '/blog',
      footerText: '© SiteSync CMS. Update Once. Live Everywhere.',
      defaultSeoTitle: 'SiteSync — Update Once. Live Everywhere.',
      defaultMetaDescription:
        'SiteSync is a modern full-stack CMS platform powered by React, Express, Prisma, and PostgreSQL.',
      seoKeywords: 'SiteSync, CMS, Content Management, Publishing, React, PostgreSQL',
      robotsIndex: true,
      sitemapEnabled: true,
      postsPerPage: 9,
      maintenanceMode: false,
    },
  });

  await ensureMenuWithItems({
    name: 'Primary Header',
    slug: 'primary-header',
    location: 'header',
    items: [
      { label: 'Home', url: '/', order: 0 },
      { label: 'About', url: '/page/about', order: 1 },
      { label: 'Features', url: '/page/features', order: 2 },
      { label: 'Blog', url: '/blog', order: 3 },
      { label: 'FAQs', url: '/faqs', order: 4 },
      { label: 'Contact Us', url: '/page/contact', order: 5 },
    ],
  });

  await ensureMenuWithItems({
    name: 'Footer Links',
    slug: 'footer-links',
    location: 'footer',
    items: [
      { label: 'Home', url: '/', order: 0 },
      { label: 'About Us', url: '/page/about', order: 1 },
      { label: 'Features', url: '/page/features', order: 2 },
      { label: 'Blog', url: '/blog', order: 3 },
      { label: 'FAQs', url: '/faqs', order: 4 },
      { label: 'Contact Us', url: '/page/contact', order: 5 },
    ],
  });

  const existingHome = await prisma.page.findFirst({ where: { isHome: true } });

  const pages = [
    {
      title: 'Welcome to SiteSync',
      slug: 'home',
      excerpt: 'One unified publishing workspace syncing every page, post, and menu live.',
      content:
        '## Publish Once, Sync Everywhere\n\nWelcome to the **SiteSync** public website. Every section on this site—from navigation links and hero messaging to pages and editorial articles—is managed through the SiteSync CMS and stored in PostgreSQL.\n\n### Why Teams Choose SiteSync\n- **Live Content Control**: Draft privately, preview cleanly, and publish in one click.\n- **Structured Taxonomy**: Organize stories with categories, tags, and featured media.\n- **Built-In SEO**: Customize titles, meta descriptions, and clean URL slugs.',
      status: 'PUBLISHED',
      isHome: !existingHome,
      seoTitle: 'SiteSync — Update Once. Live Everywhere.',
      metaDescription: 'Welcome to SiteSync, a PostgreSQL-backed CMS built for modern teams.',
      publishedAt: new Date(),
    },
    {
      title: 'About SiteSync',
      slug: 'about',
      excerpt: 'Why we built a fast, transparent, database-driven CMS platform.',
      content:
        '## Built for Modern Publishing Teams\n\nSiteSync eliminates fragmented content workflows. When an editor updates a page, publishes a post, or restructures navigation in the Admin Panel, changes are persisted immediately in PostgreSQL and served dynamically across the public website.\n\n### Core Principles\n- **Single Source of Truth**: Every page, article, image, and menu item lives in PostgreSQL.\n- **Instant Publishing Control**: Keep drafts private while iterating, and publish with one click.\n- **Clean Architecture**: Express REST APIs, Prisma ORM, and a responsive React frontend.',
      status: 'PUBLISHED',
      isHome: false,
      seoTitle: 'About SiteSync — Unified CMS Platform',
      metaDescription: 'Learn how SiteSync unifies content, media, navigation, and SEO in one platform.',
      publishedAt: new Date(),
    },
    {
      title: 'Platform Features',
      slug: 'features',
      excerpt: 'Explore pages, editorial workflows, media library, navigation, and SEO.',
      content:
        '## Everything You Need to Run a Dynamic Site\n\n### Page & Post Publishing\nCreate rich pages and blog articles with instant draft/published controls, custom slugs, categories, tags, and live previews.\n\n### Media Library\nUpload images directly to the server, manage alt text for accessibility, and attach featured visuals to articles.\n\n### Navigation & SEO\nReorder header and footer links visually and fine-tune SEO titles, meta descriptions, and canonical URLs without touching code.',
      status: 'PUBLISHED',
      isHome: false,
      seoTitle: 'Features — SiteSync CMS',
      metaDescription: 'Explore the complete feature set of the SiteSync CMS platform.',
      publishedAt: new Date(),
    },
    {
      title: 'Frequently Asked Questions',
      slug: 'faqs',
      excerpt:
        'Clear answers covering content publishing workflows, draft protection, role-based access control, media security, and live PostgreSQL updates.',
      content:
        '## How does SiteSync keep draft content hidden from public visitors?\n\nEvery Page and Post carries an explicit DRAFT or PUBLISHED status in PostgreSQL. Public API endpoints filter strictly on PUBLISHED records and return 404 for drafts.\n\n## Do navigation or settings changes require rebuilding the frontend?\n\nNo. Header menus, footer links, hero copy, contact details, and site branding are served dynamically from PostgreSQL via `/api/public/bootstrap`.\n\n## What roles are supported in the Admin Panel?\n\nSiteSync supports **Super Admin** (full access including Admin Management), **Admin** (CMS, Navigation, SEO, and Settings), and **Editor** (Pages, Posts, Categories, and Media).\n\n## How are uploaded images and SEO metadata handled?\n\nUploaded images undergo MIME, extension, and binary signature verification before storing metadata in PostgreSQL. SEO titles, meta descriptions, and robots tags update dynamically per route.\n\n## Can I preview pages and blog posts before publishing them?\n\nYes. Editors and Admins can open authenticated in-panel previews for draft pages and articles, verify typography and SEO fields, and publish when ready.',
      status: 'PUBLISHED',
      isHome: false,
      template: 'faq',
      seoTitle: 'FAQs — SiteSync CMS',
      metaDescription:
        'Frequently asked questions about SiteSync CMS publishing workflows, draft protection, themes, and architecture.',
      publishedAt: new Date(),
    },
    {
      title: 'Contact Us',
      slug: 'contact',
      excerpt: 'Get in touch with the SiteSync editorial and engineering team.',
      content:
        '## Connect With SiteSync\n\nHave questions about deploying SiteSync or migrating your content?\n\n- **Email**: hello@sitesync.dev\n- **Phone**: +1 (555) 234-8910\n- **Office**: 100 Cloud Sync Way, San Francisco, CA\n\nWe respond to all inquiries within one business day.',
      status: 'PUBLISHED',
      isHome: false,
      seoTitle: 'Contact — SiteSync CMS',
      metaDescription: 'Reach out to the SiteSync team.',
      publishedAt: new Date(),
    },
    {
      title: 'Upcoming Q4 Roadmap (Internal Draft)',
      slug: 'q4-roadmap-draft',
      excerpt: 'Internal draft page — must remain hidden from public visitors.',
      content:
        '## Internal Draft\n\nThis page is currently in DRAFT status and should only be visible in the Admin Panel.',
      status: 'DRAFT',
      isHome: false,
      seoTitle: 'Roadmap Draft',
      metaDescription: 'Internal draft.',
      publishedAt: null,
    },
  ];

  for (const page of pages) {
    await prisma.page.upsert({
      where: { slug: page.slug },
      update: {},
      create: { ...page, authorId: admin.id },
    });
  }

  const categoriesData = [
    { name: 'Product Updates', slug: 'product-updates', description: 'Releases and new CMS capabilities' },
    { name: 'Engineering', slug: 'engineering', description: 'Architecture, databases, and performance' },
    { name: 'Content Strategy', slug: 'content-strategy', description: 'SEO, navigation, and editorial workflows' },
  ];

  const categories = {};
  for (const cat of categoriesData) {
    categories[cat.slug] = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  const tagsData = ['CMS', 'PostgreSQL', 'Publishing', 'SEO'];
  const tags = {};
  for (const name of tagsData) {
    const slug = name.toLowerCase();
    tags[slug] = await prisma.tag.upsert({
      where: { slug },
      update: {},
      create: { name, slug },
    });
  }

  const postsData = [
    {
      title: 'Introducing SiteSync: Update Once, Live Everywhere',
      slug: 'introducing-sitesync',
      excerpt:
        'How SiteSync brings pages, editorial posts, media assets, and navigation together on a PostgreSQL-backed REST API.',
      content:
        '## Welcome to SiteSync\n\nModern web teams shouldn’t have to redeploy code every time a headline, menu link, or article changes.\n\nWith **SiteSync**, every piece of site content is stored cleanly in PostgreSQL via Prisma ORM and exposed over authenticated Admin APIs and fast public endpoints.\n\n### What Happens When You Click Publish\n1. The Admin Panel validates your title, slug, and metadata.\n2. Express persists the updated record to PostgreSQL.\n3. An audit entry appears in your Dashboard activity stream.\n4. The public website immediately serves the newly published version.',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 86400000 * 3),
      categoryId: categories['product-updates'].id,
      seoTitle: 'Introducing SiteSync CMS',
      metaDescription: 'Discover how SiteSync unifies content publishing across your web properties.',
      tagSlugs: ['cms', 'publishing'],
    },
    {
      title: 'Designing Reliable Content Schemas with Prisma & PostgreSQL',
      slug: 'designing-content-schemas-prisma-postgresql',
      excerpt:
        'A look inside SiteSync’s relational data model for pages, posts, tags, media references, and ordered navigation.',
      content:
        '## Relational Clarity for CMS Data\n\nContent platforms live and die by their schema design. Separating draft states from published states at the query boundary ensures draft pages and unfinished articles never leak to public visitors.\n\n### Key Modeling Choices\n- **Explicit Status Enums**: Every page and post uses `DRAFT` or `PUBLISHED`.\n- **Unique Slugs**: Automatic slug deduplication prevents routing collisions.\n- **Ordered Menus**: Navigation items track explicit integer ordering so reordering stays deterministic.',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 86400000),
      categoryId: categories['engineering'].id,
      seoTitle: 'Prisma & PostgreSQL CMS Schema Design',
      metaDescription: 'Learn how SiteSync models pages, posts, media, and menus in PostgreSQL.',
      tagSlugs: ['postgresql', 'cms'],
    },
    {
      title: 'Practical SEO Hygiene for Editorial Teams',
      slug: 'practical-seo-hygiene-editorial-teams',
      excerpt:
        'Simple habits for crafting clean URL slugs, concise meta descriptions, and structured navigation.',
      content:
        '## Make Every Published Page Discoverable\n\nGood SEO starts at authoring time—not as an afterthought.\n\n- Keep URL slugs short, descriptive, and lowercase.\n- Write meta descriptions between 120 and 160 characters.\n- Review your global SEO defaults in SiteSync Settings.',
      status: 'PUBLISHED',
      publishedAt: new Date(),
      categoryId: categories['content-strategy'].id,
      seoTitle: 'Practical SEO Hygiene for Editorial Teams',
      metaDescription: 'Actionable SEO habits for CMS editors managing pages and posts.',
      tagSlugs: ['seo', 'publishing'],
    },
    {
      title: 'Upcoming Media Optimization Pipeline (Draft)',
      slug: 'upcoming-media-optimization-draft',
      excerpt: 'Unpublished draft post to verify draft isolation.',
      content:
        '## Work in Progress\n\nThis post is still in draft and will not appear on the public blog.',
      status: 'DRAFT',
      publishedAt: null,
      categoryId: categories['engineering'].id,
      seoTitle: null,
      metaDescription: null,
      tagSlugs: ['cms'],
    },
  ];

  for (const post of postsData) {
    const { tagSlugs, ...postFields } = post;
    await prisma.post.upsert({
      where: { slug: post.slug },
      update: {},
      create: {
        ...postFields,
        authorId: admin.id,
        tags: {
          create: tagSlugs.map((s) => ({ tagId: tags[s].id })),
        },
      },
    });
  }

  const existingActivity = await prisma.activityLog.count();
  if (existingActivity === 0) {
    await prisma.activityLog.createMany({
      data: [
        {
          userId: admin.id,
          action: 'CREATE',
          entityType: 'SETTINGS',
          entityId: 1,
          description: 'Initialized SiteSync platform settings and navigation menus',
        },
        {
          userId: admin.id,
          action: 'PUBLISH',
          entityType: 'POST',
          description: 'Published initial editorial articles to the public blog',
        },
      ],
    });
  }

  console.log('[SiteSync] Database seeded successfully.');
  console.log(`[SiteSync] Seeded admin email: ${adminEmail}`);
}

main()
  .catch((err) => {
    console.error('[SiteSync Seed Error]', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
