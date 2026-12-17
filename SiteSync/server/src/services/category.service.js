const prisma = require('../config/prisma');
const { slugify } = require('../utils/slug');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('./activity.service');

async function listCategories() {
  return prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { posts: true } },
    },
  });
}

async function createCategory(data, userId) {
  const name = data.name.trim();
  const slug = slugify(data.slug || name);
  if (!slug) throw new ApiError(400, 'Category name or slug is invalid.');

  const created = await prisma.category.create({
    data: {
      name,
      slug,
      description: data.description?.trim() || null,
    },
    include: {
      _count: { select: { posts: true } },
    },
  });

  await logActivity({
    userId,
    action: 'CREATE',
    entityType: 'CATEGORY',
    entityId: created.id,
    description: `Created category "${created.name}"`,
  });

  return created;
}

async function updateCategory(id, data, userId) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Category not found.');

  const name = data.name !== undefined ? data.name.trim() : existing.name;
  const slug = data.slug !== undefined ? slugify(data.slug || name) : existing.slug;

  const updated = await prisma.category.update({
    where: { id },
    data: {
      name,
      slug,
      description:
        data.description !== undefined ? data.description?.trim() || null : existing.description,
    },
    include: {
      _count: { select: { posts: true } },
    },
  });

  await logActivity({
    userId,
    action: 'UPDATE',
    entityType: 'CATEGORY',
    entityId: updated.id,
    description: `Updated category "${updated.name}"`,
  });

  return updated;
}

async function deleteCategory(id, userId) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Category not found.');

  await prisma.category.delete({ where: { id } });

  await logActivity({
    userId,
    action: 'DELETE',
    entityType: 'CATEGORY',
    entityId: id,
    description: `Deleted category "${existing.name}"`,
  });

  return { id };
}

async function listTags() {
  return prisma.tag.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { posts: true } },
    },
  });
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listTags,
};
