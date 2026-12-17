const fs = require('fs');
const path = require('path');
const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { uploadsDir, verifyUploadedImageSignature } = require('../middleware/upload.middleware');
const { logActivity } = require('./activity.service');

async function listMedia() {
  return prisma.media.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

async function createMedia(file, altText, userId) {
  if (!file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  verifyUploadedImageSignature(file);

  const cleanAlt = altText ? String(altText).trim().slice(0, 255) : file.originalname.slice(0, 255);
  const url = `/uploads/${file.filename}`;
  const created = await prisma.media.create({
    data: {
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url,
      altText: cleanAlt,
    },
  });

  await logActivity({
    userId,
    action: 'UPLOAD',
    entityType: 'MEDIA',
    entityId: created.id,
    description: `Uploaded media "${created.originalName}"`,
  });

  return created;
}

async function updateMedia(id, altText, userId) {
  const existing = await prisma.media.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Media item not found.');

  const updated = await prisma.media.update({
    where: { id },
    data: { altText: altText ? String(altText).trim().slice(0, 255) : null },
  });

  await logActivity({
    userId,
    action: 'UPDATE',
    entityType: 'MEDIA',
    entityId: updated.id,
    description: `Updated alt text for "${updated.originalName}"`,
  });

  return updated;
}

async function deleteMedia(id, userId) {
  const existing = await prisma.media.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Media item not found.');

  // Clean up any post or site-settings references so deleting media leaves no broken URLs
  await prisma.$transaction(async (tx) => {
    await tx.post.updateMany({
      where: {
        OR: [{ featuredImageId: id }, { featuredImageUrl: existing.url }],
      },
      data: {
        featuredImageId: null,
        featuredImageUrl: null,
      },
    });

    await tx.siteSettings.updateMany({
      where: { logoUrl: existing.url },
      data: { logoUrl: null },
    });
    await tx.siteSettings.updateMany({
      where: { faviconUrl: existing.url },
      data: { faviconUrl: null },
    });
    await tx.siteSettings.updateMany({
      where: { ogImageUrl: existing.url },
      data: { ogImageUrl: null },
    });

    await tx.media.delete({ where: { id } });
  });

  const filePath = path.join(uploadsDir, existing.filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  await logActivity({
    userId,
    action: 'DELETE',
    entityType: 'MEDIA',
    entityId: id,
    description: `Deleted media "${existing.originalName}"`,
  });

  return { id };
}

module.exports = {
  listMedia,
  createMedia,
  updateMedia,
  deleteMedia,
};
