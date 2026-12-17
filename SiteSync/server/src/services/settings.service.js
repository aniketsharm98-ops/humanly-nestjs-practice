const prisma = require('../config/prisma');
const { slugify } = require('../utils/slug');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('./activity.service');

async function getSettings() {
  return prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      siteName: 'SiteSync',
      tagline: 'Update Once. Live Everywhere.',
      siteDescription:
        'Modern full-stack CMS platform for publishing pages, stories, and media everywhere.',
      contactEmail: 'hello@sitesync.dev',
      contactPhone: '+1 (555) 234-8910',
      contactAddress: '100 Cloud Sync Way, San Francisco, CA',
      heroTitle: 'Update Once. Live Everywhere.',
      heroSubtitle:
        'Publish dynamic pages, rich blog stories, and structured navigation from one unified command center.',
      heroCtaLabel: 'Explore Blog',
      heroCtaUrl: '/blog',
      footerText: 'Powered by SiteSync CMS. Update Once. Live Everywhere.',
      defaultSeoTitle: 'SiteSync — Update Once. Live Everywhere.',
      defaultMetaDescription:
        'A unified content management platform built for modern publishing teams.',
      seoKeywords: 'CMS, SiteSync, Content Management, Publishing',
      robotsIndex: true,
      sitemapEnabled: true,
      postsPerPage: 9,
      maintenanceMode: false,
    },
  });
}

async function updateSettings(data, userId) {
  await getSettings();

  const updated = await prisma.siteSettings.update({
    where: { id: 1 },
    data: {
      ...(data.siteName !== undefined ? { siteName: data.siteName.trim() } : {}),
      ...(data.tagline !== undefined ? { tagline: data.tagline.trim() } : {}),
      ...(data.siteDescription !== undefined
        ? { siteDescription: data.siteDescription.trim() }
        : {}),
      ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl?.trim() || null } : {}),
      ...(data.faviconUrl !== undefined ? { faviconUrl: data.faviconUrl?.trim() || null } : {}),
      ...(data.contactEmail !== undefined
        ? { contactEmail: data.contactEmail?.trim() || null }
        : {}),
      ...(data.contactPhone !== undefined
        ? { contactPhone: data.contactPhone?.trim() || null }
        : {}),
      ...(data.contactAddress !== undefined
        ? { contactAddress: data.contactAddress?.trim() || null }
        : {}),
      ...(data.heroTitle !== undefined ? { heroTitle: data.heroTitle?.trim() || null } : {}),
      ...(data.heroSubtitle !== undefined
        ? { heroSubtitle: data.heroSubtitle?.trim() || null }
        : {}),
      ...(data.heroCtaLabel !== undefined
        ? { heroCtaLabel: data.heroCtaLabel?.trim() || null }
        : {}),
      ...(data.heroCtaUrl !== undefined ? { heroCtaUrl: data.heroCtaUrl?.trim() || null } : {}),
      ...(data.footerText !== undefined ? { footerText: data.footerText?.trim() || null } : {}),
      ...(data.defaultSeoTitle !== undefined
        ? { defaultSeoTitle: data.defaultSeoTitle?.trim() || null }
        : {}),
      ...(data.defaultMetaDescription !== undefined
        ? { defaultMetaDescription: data.defaultMetaDescription?.trim() || null }
        : {}),
      ...(data.seoKeywords !== undefined
        ? { seoKeywords: data.seoKeywords?.trim() || null }
        : {}),
      ...(data.ogImageUrl !== undefined ? { ogImageUrl: data.ogImageUrl?.trim() || null } : {}),
      ...(data.robotsIndex !== undefined ? { robotsIndex: Boolean(data.robotsIndex) } : {}),
      ...(data.sitemapEnabled !== undefined
        ? { sitemapEnabled: Boolean(data.sitemapEnabled) }
        : {}),
      ...(data.postsPerPage !== undefined ? { postsPerPage: Number(data.postsPerPage) } : {}),
      ...(data.maintenanceMode !== undefined
        ? { maintenanceMode: Boolean(data.maintenanceMode) }
        : {}),
    },
  });

  await logActivity({
    userId,
    action: 'UPDATE',
    entityType: 'SETTINGS',
    entityId: 1,
    description: 'Updated site settings',
  });

  return updated;
}

async function getSeoOverview() {
  const [settings, pages, posts] = await Promise.all([
    getSettings(),
    prisma.page.findMany({
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        seoTitle: true,
        metaDescription: true,
        canonicalUrl: true,
        noIndex: true,
        updatedAt: true,
      },
    }),
    prisma.post.findMany({
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        seoTitle: true,
        metaDescription: true,
        canonicalUrl: true,
        noIndex: true,
        updatedAt: true,
      },
    }),
  ]);

  return { settings, pages, posts };
}

async function updateEntitySeo({ type, id, seoTitle, metaDescription, slug, canonicalUrl, noIndex }, userId) {
  const cleanSlug = slug !== undefined ? slugify(slug) : undefined;
  if (slug !== undefined && !cleanSlug) {
    throw new ApiError(400, 'URL slug cannot be empty.');
  }

  if (type === 'page') {
    const updated = await prisma.page.update({
      where: { id },
      data: {
        ...(cleanSlug !== undefined ? { slug: cleanSlug } : {}),
        ...(seoTitle !== undefined ? { seoTitle: seoTitle?.trim() || null } : {}),
        ...(metaDescription !== undefined
          ? { metaDescription: metaDescription?.trim() || null }
          : {}),
        ...(canonicalUrl !== undefined ? { canonicalUrl: canonicalUrl?.trim() || null } : {}),
        ...(noIndex !== undefined ? { noIndex: Boolean(noIndex) } : {}),
      },
    });

    await logActivity({
      userId,
      action: 'UPDATE',
      entityType: 'SEO',
      entityId: updated.id,
      description: `Updated SEO metadata for page "${updated.title}"`,
    });
    return updated;
  }

  if (type === 'post') {
    const updated = await prisma.post.update({
      where: { id },
      data: {
        ...(cleanSlug !== undefined ? { slug: cleanSlug } : {}),
        ...(seoTitle !== undefined ? { seoTitle: seoTitle?.trim() || null } : {}),
        ...(metaDescription !== undefined
          ? { metaDescription: metaDescription?.trim() || null }
          : {}),
        ...(canonicalUrl !== undefined ? { canonicalUrl: canonicalUrl?.trim() || null } : {}),
        ...(noIndex !== undefined ? { noIndex: Boolean(noIndex) } : {}),
      },
    });

    await logActivity({
      userId,
      action: 'UPDATE',
      entityType: 'SEO',
      entityId: updated.id,
      description: `Updated SEO metadata for post "${updated.title}"`,
    });
    return updated;
  }

  throw new ApiError(400, 'Invalid SEO entity type.');
}

module.exports = {
  getSettings,
  updateSettings,
  getSeoOverview,
  updateEntitySeo,
};
