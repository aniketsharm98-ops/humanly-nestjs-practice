const prisma = require('../config/prisma');
const { slugify } = require('../utils/slug');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('./activity.service');

const menuInclude = {
  items: {
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
  },
};

async function listMenus() {
  return prisma.navigationMenu.findMany({
    orderBy: { id: 'asc' },
    include: menuInclude,
  });
}

async function getMenuByLocation(location) {
  return prisma.navigationMenu.findFirst({
    where: { location },
    include: menuInclude,
  });
}

async function createMenu(data, userId) {
  const name = data.name.trim();
  const slug = slugify(data.slug || name);
  if (!slug) throw new ApiError(400, 'Menu name or slug is invalid.');

  const created = await prisma.navigationMenu.create({
    data: {
      name,
      slug,
      location: data.location || 'header',
    },
    include: menuInclude,
  });

  await logActivity({
    userId,
    action: 'CREATE',
    entityType: 'MENU',
    entityId: created.id,
    description: `Created navigation menu "${created.name}"`,
  });

  return created;
}

async function updateMenu(id, data, userId) {
  const existing = await prisma.navigationMenu.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Navigation menu not found.');

  const updated = await prisma.navigationMenu.update({
    where: { id },
    data: {
      name: data.name !== undefined ? data.name.trim() : existing.name,
      location: data.location !== undefined ? data.location : existing.location,
    },
    include: menuInclude,
  });

  await logActivity({
    userId,
    action: 'UPDATE',
    entityType: 'MENU',
    entityId: updated.id,
    description: `Updated navigation menu "${updated.name}"`,
  });

  return updated;
}

async function deleteMenu(id, userId) {
  const existing = await prisma.navigationMenu.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Navigation menu not found.');

  await prisma.navigationMenu.delete({ where: { id } });

  await logActivity({
    userId,
    action: 'DELETE',
    entityType: 'MENU',
    entityId: id,
    description: `Deleted navigation menu "${existing.name}"`,
  });

  return { id };
}

async function addMenuItem(menuId, data, userId) {
  const menu = await prisma.navigationMenu.findUnique({
    where: { id: menuId },
    include: { items: true },
  });
  if (!menu) throw new ApiError(404, 'Navigation menu not found.');

  const maxOrder = menu.items.reduce((max, item) => Math.max(max, item.order), -1);

  const item = await prisma.navigationItem.create({
    data: {
      menuId,
      label: data.label.trim(),
      url: data.url.trim(),
      target: data.target === '_blank' ? '_blank' : '_self',
      order: data.order !== undefined ? Number(data.order) : maxOrder + 1,
    },
  });

  await logActivity({
    userId,
    action: 'CREATE',
    entityType: 'MENU',
    entityId: menuId,
    description: `Added "${item.label}" to menu "${menu.name}"`,
  });

  return item;
}

async function updateMenuItem(itemId, data, userId) {
  const existing = await prisma.navigationItem.findUnique({
    where: { id: itemId },
    include: { menu: true },
  });
  if (!existing) throw new ApiError(404, 'Navigation item not found.');

  const updated = await prisma.navigationItem.update({
    where: { id: itemId },
    data: {
      label: data.label !== undefined ? data.label.trim() : existing.label,
      url: data.url !== undefined ? data.url.trim() : existing.url,
      target: data.target !== undefined ? (data.target === '_blank' ? '_blank' : '_self') : existing.target,
      order: data.order !== undefined ? Number(data.order) : existing.order,
    },
  });

  await logActivity({
    userId,
    action: 'UPDATE',
    entityType: 'MENU',
    entityId: existing.menuId,
    description: `Updated menu item "${updated.label}"`,
  });

  return updated;
}

async function deleteMenuItem(itemId, userId) {
  const existing = await prisma.navigationItem.findUnique({
    where: { id: itemId },
    include: { menu: true },
  });
  if (!existing) throw new ApiError(404, 'Navigation item not found.');

  await prisma.navigationItem.delete({ where: { id: itemId } });

  await logActivity({
    userId,
    action: 'DELETE',
    entityType: 'MENU',
    entityId: existing.menuId,
    description: `Removed "${existing.label}" from menu "${existing.menu.name}"`,
  });

  return { id: itemId };
}

async function reorderMenuItems(menuId, orderedIds, userId) {
  const menu = await prisma.navigationMenu.findUnique({ where: { id: menuId } });
  if (!menu) throw new ApiError(404, 'Navigation menu not found.');

  await prisma.$transaction(
    orderedIds.map((itemId, index) =>
      prisma.navigationItem.updateMany({
        where: { id: Number(itemId), menuId },
        data: { order: index },
      })
    )
  );

  await logActivity({
    userId,
    action: 'UPDATE',
    entityType: 'MENU',
    entityId: menuId,
    description: `Reordered items in menu "${menu.name}"`,
  });

  return prisma.navigationMenu.findUnique({
    where: { id: menuId },
    include: menuInclude,
  });
}

module.exports = {
  listMenus,
  getMenuByLocation,
  createMenu,
  updateMenu,
  deleteMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  reorderMenuItems,
};
