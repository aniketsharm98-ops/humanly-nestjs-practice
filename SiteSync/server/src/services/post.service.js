const prisma = require('../config/prisma');
const { slugify } = require('../utils/slug');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('./activity.service');

const postInclude = {
  author: { select: { id: true, name: true, email: true } },
  category: { select: { id: true, name: true, slug: true } },
  featuredImage: { select: { id: true, url: true, altText: true, originalName: true } },
  tags: {
    include: {
      tag: { select: { id: true, name: true, slug: true } },
    },
  },
};

function formatPost(post) {
  if (!post) return null;
  return {
    ...post,
    featuredImageUrl: post.featuredImage?.url || post.featuredImageUrl || null,
    tags: (post.tags || []).map((pt) => pt.tag),
  };
}

async function ensureUniquePostSlug(desiredSlug, excludeId = null) {
  const baseSlug = slugify(desiredSlug) || 'post';
  let candidate = baseSlug;
  let suffix = 1;

  while (true) {
    const existing = await prisma.post.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    suffix += 1;
    candidate = `${baseSlug}-${suffix}`;
  }
}

async function resolveTags(tagNames = []) {
  const cleaned = [...new Set(tagNames.map((t) => String(t).trim()).filter(Boolean))];
  const tags = [];
  for (const name of cleaned) {
    const slug = slugify(name);
    if (!slug) continue;
    const tag = await prisma.tag.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
    tags.push(tag);
  }
  return tags;
}

async function listPosts({ status, categorySlug, tagSlug, search, limit } = {}) {
  const where = {};
  if (status && ['DRAFT', 'PUBLISHED'].includes(status)) {
    where.status = status;
  }
  if (categorySlug) {
    where.category = { slug: categorySlug };
  }
  if (tagSlug) {
    where.tags = { some: { tag: { slug: tagSlug } } };
  }
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { excerpt: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
    ];
  }

  const posts = await prisma.post.findMany({
    where,
    take: limit ? Number(limit) : undefined,
    orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
    include: postInclude,
  });

  return posts.map(formatPost);
}

async function getPostById(id) {
  const post = await prisma.post.findUnique({
    where: { id },
    include: postInclude,
  });
  if (!post) throw new ApiError(404, 'Post not found.');
  return formatPost(post);
}

async function getPublishedPostBySlug(slug) {
  const post = await prisma.post.findFirst({
    where: { slug, status: 'PUBLISHED' },
    include: postInclude,
  });
  if (!post) throw new ApiError(404, 'Published post not found.');
  return formatPost(post);
}

async function resolvePostSlug(explicitSlug, title, excludeId = null) {
  if (explicitSlug && explicitSlug.trim()) {
    const clean = slugify(explicitSlug);
    if (!clean) throw new ApiError(400, 'Post slug is invalid.');
    const existing = await prisma.post.findUnique({ where: { slug: clean } });
    if (existing && existing.id !== excludeId) {
      throw new ApiError(409, `A post with slug "${clean}" already exists.`);
    }
    return clean;
  }
  return ensureUniquePostSlug(title, excludeId);
}

async function createPost(data, userId) {
  const slug = await resolvePostSlug(data.slug, data.title);
  const status = data.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
  const tags = await resolveTags(data.tags || []);

  if (data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) throw new ApiError(400, 'Selected category does not exist.');
  }

  let featuredImageUrl = data.featuredImageUrl?.trim() || null;
  if (data.featuredImageId) {
    const media = await prisma.media.findUnique({ where: { id: data.featuredImageId } });
    if (!media) throw new ApiError(400, 'Selected featured image does not exist.');
    featuredImageUrl = media.url;
  }

  const publishedAt =
    status === 'PUBLISHED'
      ? data.publishedAt
        ? new Date(data.publishedAt)
        : new Date()
      : data.publishedAt
        ? new Date(data.publishedAt)
        : null;

  const created = await prisma.post.create({
    data: {
      title: data.title.trim(),
      slug,
      excerpt: data.excerpt?.trim() || null,
      content: data.content || '',
      status,
      featuredImageId: data.featuredImageId || null,
      featuredImageUrl,
      categoryId: data.categoryId || null,
      seoTitle: data.seoTitle?.trim() || null,
      metaDescription: data.metaDescription?.trim() || null,
      canonicalUrl: data.canonicalUrl?.trim() || null,
      noIndex: Boolean(data.noIndex),
      publishedAt,
      authorId: userId,
      tags: {
        create: tags.map((tag) => ({ tagId: tag.id })),
      },
    },
    include: postInclude,
  });

  await logActivity({
    userId,
    action: status === 'PUBLISHED' ? 'PUBLISH' : 'CREATE',
    entityType: 'POST',
    entityId: created.id,
    description: `${status === 'PUBLISHED' ? 'Published' : 'Created draft'} post "${created.title}"`,
  });

  return formatPost(created);
}

async function updatePost(id, data, userId) {
  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Post not found.');

  const slug =
    data.slug !== undefined
      ? await resolvePostSlug(data.slug, data.title || existing.title, id)
      : existing.slug;

  if (data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) throw new ApiError(400, 'Selected category does not exist.');
  }

  const nextStatus = data.status || existing.status;

  let publishedAt = existing.publishedAt;
  if (data.publishedAt !== undefined) {
    publishedAt = data.publishedAt ? new Date(data.publishedAt) : null;
  }
  if (nextStatus === 'PUBLISHED' && !publishedAt) {
    publishedAt = new Date();
  } else if (nextStatus === 'DRAFT' && data.status === 'DRAFT' && data.publishedAt === undefined) {
    publishedAt = null;
  }

  let featuredImageId =
    data.featuredImageId !== undefined ? data.featuredImageId : existing.featuredImageId;
  let featuredImageUrl =
    data.featuredImageUrl !== undefined
      ? data.featuredImageUrl?.trim() || null
      : existing.featuredImageUrl;

  if (data.featuredImageId) {
    const media = await prisma.media.findUnique({ where: { id: data.featuredImageId } });
    if (!media) throw new ApiError(400, 'Selected featured image does not exist.');
    featuredImageUrl = media.url;
  } else if (data.featuredImageId === null && data.featuredImageUrl === undefined) {
    featuredImageUrl = null;
  }

  const tags = data.tags !== undefined ? await resolveTags(data.tags) : null;

  const updated = await prisma.$transaction(async (tx) => {
    if (tags !== null) {
      await tx.postTag.deleteMany({ where: { postId: id } });
    }

    return tx.post.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title.trim() : existing.title,
        slug,
        excerpt: data.excerpt !== undefined ? data.excerpt?.trim() || null : existing.excerpt,
        content: data.content !== undefined ? data.content : existing.content,
        status: nextStatus,
        featuredImageId,
        featuredImageUrl,
        categoryId: data.categoryId !== undefined ? data.categoryId : existing.categoryId,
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
        ...(tags !== null
          ? {
              tags: {
                create: tags.map((tag) => ({ tagId: tag.id })),
              },
            }
          : {}),
      },
      include: postInclude,
    });
  });

  let action = 'UPDATE';
  if (existing.status !== updated.status) {
    action = updated.status === 'PUBLISHED' ? 'PUBLISH' : 'UNPUBLISH';
  }

  await logActivity({
    userId,
    action,
    entityType: 'POST',
    entityId: updated.id,
    description: `${
      action === 'PUBLISH'
        ? 'Published'
        : action === 'UNPUBLISH'
          ? 'Unpublished'
          : 'Updated'
    } post "${updated.title}"`,
  });

  return formatPost(updated);
}

async function deletePost(id, userId) {
  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Post not found.');

  await prisma.post.delete({ where: { id } });

  await logActivity({
    userId,
    action: 'DELETE',
    entityType: 'POST',
    entityId: id,
    description: `Deleted post "${existing.title}"`,
  });

  return { id };
}

module.exports = {
  listPosts,
  getPostById,
  getPublishedPostBySlug,
  createPost,
  updatePost,
  deletePost,
};
