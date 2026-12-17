const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

let BASE = `http://localhost:${process.env.PORT || 5000}`;
const prisma = new PrismaClient();
let ephemeralServer = null;

async function req(urlPath, opts = {}) {
  const res = await fetch(`${BASE}${urlPath}`, opts);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Non-JSON response
  }
  return { status: res.status, json, text, headers: res.headers };
}

let authHeaders = {};

test.before(async () => {
  try {
    await fetch(`${BASE}/api/health`);
  } catch {
    const app = require('../src/app');
    ephemeralServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const { port } = ephemeralServer.address();
    BASE = `http://127.0.0.1:${port}`;
  }

  const loginRes = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.SEED_ADMIN_EMAIL,
      password: process.env.SEED_ADMIN_PASSWORD,
    }),
  });
  assert.equal(loginRes.status, 200, 'Admin login must succeed for integration tests');
  authHeaders = { Authorization: `Bearer ${loginRes.json.data.token}` };
});

test.after(async () => {
  if (ephemeralServer) {
    await new Promise((resolve) => ephemeralServer.close(resolve));
  }
  await prisma.$disconnect();
});

test('PostgreSQL connection & /api/health', async () => {
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.database, 'connected');
});

test('Auth rejection: invalid credentials, empty body, malformed JSON, invalid token, unauthenticated admin APIs', async () => {
  const unauthDash = await req('/api/admin/dashboard');
  assert.equal(unauthDash.status, 401);

  const badToken = await req('/api/admin/pages', {
    headers: { Authorization: 'Bearer invalid.jwt.token' },
  });
  assert.equal(badToken.status, 401);

  const wrongLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.SEED_ADMIN_EMAIL, password: 'WrongPassword123!' }),
  });
  assert.equal(wrongLogin.status, 401);

  const emptyLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: '', password: '' }),
  });
  assert.equal(emptyLogin.status, 400);

  const malformedJson = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"email": "broken"',
  });
  assert.equal(malformedJson.status, 400);
});

test('Invalid ID parameters & unexpected properties return 400 instead of 500', async () => {
  const badPageId = await req('/api/admin/pages/not-a-number', { headers: authHeaders });
  assert.equal(badPageId.status, 400);

  const badPostId = await req('/api/admin/posts/-10', { headers: authHeaders });
  assert.equal(badPostId.status, 400);

  const extraField = await req('/api/admin/pages', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Extra', unexpectedProp: 'bad' }),
  });
  assert.equal(extraField.status, 400);
});

test('Public API strictly serves published content and excludes drafts', async () => {
  const boot = await req('/api/public/bootstrap');
  assert.equal(boot.status, 200);
  assert.equal(boot.json.data.settings.siteName, 'SiteSync');
  assert.ok(boot.json.data.publishedPages.every((p) => p.slug !== 'q4-roadmap-draft'));
  assert.ok(boot.json.data.latestPosts.every((p) => p.slug !== 'upcoming-media-optimization-draft'));

  const draftPage = await req('/api/public/pages/q4-roadmap-draft');
  assert.equal(draftPage.status, 404);

  const draftPost = await req('/api/public/posts/upcoming-media-optimization-draft');
  assert.equal(draftPost.status, 404);

  const aboutPage = await req('/api/public/pages/about');
  assert.equal(aboutPage.status, 200);
});

test('Page CRUD, duplicate slug rejection, publish/unpublish, and PostgreSQL persistence', async () => {
  const testSlug = `audit-test-page-${Date.now()}`;
  const created = await req('/api/admin/pages', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Audit Test Page',
      slug: testSlug,
      excerpt: 'Testing DB persistence',
      content: '## Audit Content',
      status: 'DRAFT',
      seoTitle: 'Audit SEO Title',
      metaDescription: 'Audit Meta Description',
    }),
  });
  assert.equal(created.status, 201);
  const pageId = created.json.data.id;

  // Verify PostgreSQL record directly
  let dbPage = await prisma.page.findUnique({ where: { id: pageId } });
  assert.ok(dbPage);
  assert.equal(dbPage.title, 'Audit Test Page');
  assert.equal(dbPage.status, 'DRAFT');

  // Duplicate slug check
  const dup = await req('/api/admin/pages', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Duplicate Slug', slug: testSlug, status: 'DRAFT' }),
  });
  assert.equal(dup.status, 409);

  // Edit & Publish
  const updated = await req(`/api/admin/pages/${pageId}`, {
    method: 'PUT',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Audit Test Page Edited', status: 'PUBLISHED' }),
  });
  assert.equal(updated.status, 200);

  dbPage = await prisma.page.findUnique({ where: { id: pageId } });
  assert.equal(dbPage.title, 'Audit Test Page Edited');
  assert.equal(dbPage.status, 'PUBLISHED');
  assert.ok(dbPage.publishedAt !== null);

  assert.equal((await req(`/api/public/pages/${testSlug}`)).status, 200);

  // Unpublish
  const unpub = await req(`/api/admin/pages/${pageId}/status`, {
    method: 'PATCH',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'DRAFT' }),
  });
  assert.equal(unpub.status, 200);
  dbPage = await prisma.page.findUnique({ where: { id: pageId } });
  assert.equal(dbPage.status, 'DRAFT');
  assert.equal((await req(`/api/public/pages/${testSlug}`)).status, 404);

  // Delete & verify removal in PostgreSQL
  const del = await req(`/api/admin/pages/${pageId}`, { method: 'DELETE', headers: authHeaders });
  assert.equal(del.status, 200);
  assert.equal(await prisma.page.findUnique({ where: { id: pageId } }), null);
});

test('Category, Tag, Post, Media upload/cleanup, and PostgreSQL relational integrity', async () => {
  const unique = Date.now();
  const catRes = await req('/api/admin/categories', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: `AuditCat ${unique}`, slug: `auditcat-${unique}` }),
  });
  assert.equal(catRes.status, 201);
  const catId = catRes.json.data.id;

  // Duplicate category rejection
  const dupCat = await req('/api/admin/categories', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: `AuditCat ${unique}`, slug: `auditcat-${unique}` }),
  });
  assert.equal(dupCat.status, 409);

  // Invalid upload signature rejection (fake PNG)
  const fakeForm = new FormData();
  fakeForm.append('file', new Blob(['not-actually-a-png'], { type: 'image/png' }), 'fake.png');
  const badUpload = await req('/api/admin/media', {
    method: 'POST',
    headers: authHeaders,
    body: fakeForm,
  });
  assert.equal(badUpload.status, 400);

  // Valid PNG upload
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  const validForm = new FormData();
  validForm.append('file', new Blob([pngBytes], { type: 'image/png' }), 'audit-img.png');
  validForm.append('altText', 'Audit Alt Text');
  const uploadRes = await req('/api/admin/media', {
    method: 'POST',
    headers: authHeaders,
    body: validForm,
  });
  assert.equal(uploadRes.status, 201);
  const media = uploadRes.json.data;

  // Verify DB record and file on disk
  const dbMedia = await prisma.media.findUnique({ where: { id: media.id } });
  assert.ok(dbMedia);
  const diskPath = path.resolve(__dirname, '../uploads', dbMedia.filename);
  assert.ok(fs.existsSync(diskPath));

  // Create Post linked to Category, Tag, and Media
  const postSlug = `audit-post-${unique}`;
  const tagName = `AuditTag${unique}`;
  const postRes = await req('/api/admin/posts', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Audit Relational Post',
      slug: postSlug,
      content: 'Body',
      status: 'PUBLISHED',
      categoryId: catId,
      featuredImageId: media.id,
      tags: [tagName],
    }),
  });
  assert.equal(postRes.status, 201);
  const postId = postRes.json.data.id;

  const dbPost = await prisma.post.findUnique({
    where: { id: postId },
    include: { category: true, featuredImage: true, tags: { include: { tag: true } } },
  });
  assert.equal(dbPost.categoryId, catId);
  assert.equal(dbPost.featuredImageId, media.id);
  assert.equal(dbPost.featuredImageUrl, media.url);
  assert.equal(dbPost.tags[0].tag.name, tagName);

  // Delete media and verify Post does NOT keep broken featuredImageUrl!
  const delMedia = await req(`/api/admin/media/${media.id}`, {
    method: 'DELETE',
    headers: authHeaders,
  });
  assert.equal(delMedia.status, 200);
  assert.equal(fs.existsSync(diskPath), false);
  const postAfterMediaDelete = await prisma.post.findUnique({ where: { id: postId } });
  assert.equal(postAfterMediaDelete.featuredImageId, null);
  assert.equal(postAfterMediaDelete.featuredImageUrl, null);

  // Cleanup Post, Category, Tag
  await req(`/api/admin/posts/${postId}`, { method: 'DELETE', headers: authHeaders });
  await req(`/api/admin/categories/${catId}`, { method: 'DELETE', headers: authHeaders });
  await prisma.tag.deleteMany({ where: { name: tagName } });
});

test('Navigation menu items, reordering, SEO validation, and SiteSettings persistence in PostgreSQL', async () => {
  const unique = Date.now();
  const menuRes = await req('/api/admin/menus', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: `AuditMenu ${unique}`, slug: `auditmenu-${unique}`, location: 'custom' }),
  });
  assert.equal(menuRes.status, 201);
  const menuId = menuRes.json.data.id;

  // Reject dangerous javascript: URL in menu item
  const xssItem = await req(`/api/admin/menus/${menuId}/items`, {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ label: 'XSS', url: 'javascript:alert(1)' }),
  });
  assert.equal(xssItem.status, 400);

  const item1 = await req(`/api/admin/menus/${menuId}/items`, {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ label: 'First', url: '/page/about', target: '_self' }),
  });
  const item2 = await req(`/api/admin/menus/${menuId}/items`, {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ label: 'Second', url: '/blog', target: '_self' }),
  });
  assert.equal(item1.status, 201);
  assert.equal(item2.status, 201);

  const reordered = await req(`/api/admin/menus/${menuId}/reorder`, {
    method: 'PUT',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderedIds: [item2.json.data.id, item1.json.data.id] }),
  });
  assert.equal(reordered.status, 200);

  const dbItems = await prisma.navigationItem.findMany({
    where: { menuId },
    orderBy: { order: 'asc' },
  });
  assert.equal(dbItems[0].label, 'Second');
  assert.equal(dbItems[1].label, 'First');

  await req(`/api/admin/menus/${menuId}`, { method: 'DELETE', headers: authHeaders });
  assert.equal(await prisma.navigationMenu.findUnique({ where: { id: menuId } }), null);

  // Settings validation & persistence roundtrip
  const badSettings = await req('/api/admin/settings', {
    method: 'PUT',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ postsPerPage: 999 }),
  });
  assert.equal(badSettings.status, 400);

  const orig = (await req('/api/admin/settings', { headers: authHeaders })).json.data;
  const newTagline = `Update Once. Live Everywhere. [${unique}]`;
  const saved = await req('/api/admin/settings', {
    method: 'PUT',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ tagline: newTagline }),
  });
  assert.equal(saved.status, 200);
  const dbSettings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  assert.equal(dbSettings.tagline, newTagline);

  // Restore original tagline
  await req('/api/admin/settings', {
    method: 'PUT',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ tagline: orig.tagline }),
  });
});
