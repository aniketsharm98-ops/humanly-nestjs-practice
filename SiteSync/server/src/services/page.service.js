const prisma = require('../config/prisma');
const { slugify } = require('../utils/slug');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('./activity.service');

async function ensureUniquePageSlug(desiredSlug, excludeId = null) {
  const baseSlug = slugify(desiredSlug) || 'page';
  let candidate = baseSlug;
  let suffix = 1;

  while (true) {
    const existing = await prisma.page.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    suffix += 1;
    candidate = `${baseSlug}-${suffix}`;
  }
}

async function listPages({ status, search } = {}) {
  const where = {};
  if (status && ['DRAFT', 'PUBLISHED'].includes(status)) {
    where.status = status;
  }
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
    ];
  }

  return prisma.page.findMany({
    where,
    orderBy: [{ isHome: 'desc' }, { updatedAt: 'desc' }],
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
  });
}

async function getPageById(id) {
  const page = await prisma.page.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
  });
  if (!page) throw new ApiError(404, 'Page not found.');
  return page;
}

async function getPublishedPageBySlug(slug) {
  const page = await prisma.page.findFirst({
    where: { slug, status: 'PUBLISHED' },
    include: {
      author: { select: { id: true, name: true } },
    },
  });
  if (!page) throw new ApiError(404, 'Published page not found.');
  return page;
}

async function resolvePageSlug(explicitSlug, title, excludeId = null) {
  if (explicitSlug && explicitSlug.trim()) {
    const clean = slugify(explicitSlug);
    if (!clean) throw new ApiError(400, 'Page slug is invalid.');
    const existing = await prisma.page.findUnique({ where: { slug: clean } });
    if (existing && existing.id !== excludeId) {
      throw new ApiError(409, `A page with slug "${clean}" already exists.`);
    }
    return clean;
  }
  return ensureUniquePageSlug(title, excludeId);
}

async function createPage(data, userId) {
  const slug = await resolvePageSlug(data.slug, data.title);
  const status = data.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';

  const created = await prisma.$transaction(async (tx) => {
    if (data.isHome) {
      await tx.page.updateMany({ where: { isHome: true }, data: { isHome: false } });
    }
    return tx.page.create({
      data: {
        title: data.title.trim(),
        slug,
        excerpt: data.excerpt?.trim() || null,
        content: data.content || '',
        status,
        isHome: Boolean(data.isHome),
        template: data.template || 'default',
        seoTitle: data.seoTitle?.trim() || null,
        metaDescription: data.metaDescription?.trim() || null,
        canonicalUrl: data.canonicalUrl?.trim() || null,
        noIndex: Boolean(data.noIndex),
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        authorId: userId,
      },
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
    });
  });

  await logActivity({
    userId,
    action: status === 'PUBLISHED' ? 'PUBLISH' : 'CREATE',
    entityType: 'PAGE',
    entityId: created.id,
    description: `${status === 'PUBLISHED' ? 'Published' : 'Created draft'} page "${created.title}"`,
  });

  return created;
}

async function updatePage(id, data, userId) {
  const existing = await prisma.page.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Page not found.');

  const slug =
    data.slug !== undefined
      ? await resolvePageSlug(data.slug, data.title || existing.title, id)
      : existing.slug;

  const nextStatus = data.status || existing.status;
  let publishedAt = existing.publishedAt;
  if (nextStatus === 'PUBLISHED' && !existing.publishedAt) {
    publishedAt = new Date();
  } else if (nextStatus === 'DRAFT') {
    publishedAt = null;
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (data.isHome === true) {
      await tx.page.updateMany({
        where: { isHome: true, id: { not: id } },
        data: { isHome: false },
      });
    }
    return tx.page.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title.trim() : existing.title,
        slug,
        excerpt: data.excerpt !== undefined ? data.excerpt?.trim() || null : existing.excerpt,
        content: data.content !== undefined ? data.content : existing.content,
        status: nextStatus,
        isHome: data.isHome !== undefined ? Boolean(data.isHome) : existing.isHome,
        template: data.template !== undefined ? data.template : existing.template,
        seoTitle: data.seoTitle !== undefined ? data.seoTitle?.trim() || null : existing.seoTitle,
        metaDescription:
          data.metaDescription !== undefined
            ? data.metaDescription?.trim() || null
            : existing.metaDescription,
        canonicalUrl:
          data.canonicalUrl !== undefined
            ? data.canonicalUrl?.trim() || null
            : existing.canonicalUrl,
        noIndex: data.noIndex !== undefined ? Boolean(data.noIndex) : existing.noIndex,
        publishedAt,
      },
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
    });
  });

  let action = 'UPDATE';
  if (existing.status !== updated.status) {
    action = updated.status === 'PUBLISHED' ? 'PUBLISH' : 'UNPUBLISH';
  }

  await logActivity({
    userId,
    action,
    entityType: 'PAGE',
    entityId: updated.id,
    description: `${
      action === 'PUBLISH'
        ? 'Published'
        : action === 'UNPUBLISH'
          ? 'Unpublished'
          : 'Updated'
    } page "${updated.title}"`,
  });

  return updated;
}

async function setPageStatus(id, status, userId) {
  return updatePage(id, { status }, userId);
}

async function deletePage(id, userId) {
  const existing = await prisma.page.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Page not found.');

  await prisma.page.delete({ where: { id } });

  await logActivity({
    userId,
    action: 'DELETE',
    entityType: 'PAGE',
    entityId: id,
    description: `Deleted page "${existing.title}"`,
  });

  return { id };
}

module.exports = {
  listPages,
  getPageById,
  getPublishedPageBySlug,
  createPage,
  updatePage,
  setPageStatus,
  deletePage,
};
