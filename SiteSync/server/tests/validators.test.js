const test = require('node:test');
const assert = require('node:assert/strict');
const {
  loginSchema,
  profileUpdateSchema,
  pageCreateSchema,
  pageStatusSchema,
  postCreateSchema,
  categorySchema,
  mediaUpdateSchema,
  menuItemSchema,
  seoEntitySchema,
  settingsUpdateSchema,
} = require('../src/validators/cms.validators');

test('loginSchema validates email/password and rejects extra fields', () => {
  const valid = loginSchema.parse({ email: '  admin@sitesync.dev ', password: 'P@ss!1234()' });
  assert.equal(valid.email, 'admin@sitesync.dev');
  assert.equal(valid.password, 'P@ss!1234()');

  assert.throws(() => loginSchema.parse({ email: 'bad-email', password: 'abc' }));
  assert.throws(() => loginSchema.parse({ email: 'admin@sitesync.dev', password: 'abc', extra: true }));
});

test('profileUpdateSchema requires currentPassword when changing password', () => {
  assert.throws(() =>
    profileUpdateSchema.parse({ name: 'Admin', newPassword: 'NewPassword123!' })
  );
  const ok = profileUpdateSchema.parse({
    name: 'Admin User',
    currentPassword: 'OldPassword123!',
    newPassword: 'NewPassword123!',
  });
  assert.equal(ok.name, 'Admin User');
});

test('pageCreateSchema validates slug, canonicalUrl, and control characters', () => {
  const ok = pageCreateSchema.parse({
    title: 'About Us',
    slug: 'about-us',
    canonicalUrl: 'https://sitesync.dev/page/about-us',
    status: 'PUBLISHED',
  });
  assert.equal(ok.slug, 'about-us');

  assert.throws(() => pageCreateSchema.parse({ title: '   ' }));
  assert.throws(() => pageCreateSchema.parse({ title: 'Test', slug: 'Invalid Slug!' }));
  assert.throws(() =>
    pageCreateSchema.parse({ title: 'Test', canonicalUrl: 'javascript:alert(1)' })
  );
  assert.throws(() => pageCreateSchema.parse({ title: 'Bad\x00Title' }));
  assert.throws(() => pageStatusSchema.parse({ status: 'ARCHIVED' }));
});

test('postCreateSchema validates publish date, tags, and numeric IDs', () => {
  assert.throws(() =>
    postCreateSchema.parse({ title: 'Post', publishedAt: 'not-a-valid-date' })
  );
  assert.throws(() => postCreateSchema.parse({ title: 'Post', categoryId: -5 }));
  const ok = postCreateSchema.parse({
    title: 'Valid Post',
    tags: ['CMS', 'PostgreSQL'],
    publishedAt: '2026-12-16T10:00:00.000Z',
  });
  assert.equal(ok.tags.length, 2);
});

test('menuItemSchema rejects dangerous URL schemes and protocol-relative URLs', () => {
  assert.equal(menuItemSchema.parse({ label: 'Blog', url: '/blog' }).url, '/blog');
  assert.equal(
    menuItemSchema.parse({ label: 'Docs', url: 'https://example.com' }).url,
    'https://example.com'
  );
  assert.throws(() => menuItemSchema.parse({ label: 'XSS', url: 'javascript:alert(1)' }));
  assert.throws(() => menuItemSchema.parse({ label: 'OpenRedirect', url: '//evil.com' }));
});

test('settingsUpdateSchema validates email, phone, and postsPerPage bounds', () => {
  assert.throws(() => settingsUpdateSchema.parse({ postsPerPage: 0 }));
  assert.throws(() => settingsUpdateSchema.parse({ postsPerPage: 51 }));
  assert.throws(() => settingsUpdateSchema.parse({ postsPerPage: 2.5 }));
  assert.throws(() => settingsUpdateSchema.parse({ contactEmail: 'invalid-email' }));
  assert.throws(() => settingsUpdateSchema.parse({ contactPhone: 'invalid-phone-abc' }));

  const ok = settingsUpdateSchema.parse({
    siteName: 'SiteSync',
    contactEmail: 'hello@sitesync.dev',
    contactPhone: '+1 (555) 234-8910',
    postsPerPage: 9,
  });
  assert.equal(ok.postsPerPage, 9);
});

test('category, media, and seo schemas reject invalid input', () => {
  assert.throws(() => categorySchema.parse({ name: '' }));
  assert.throws(() => mediaUpdateSchema.parse({ altText: 'ok', unknown: 1 }));
  assert.throws(() => seoEntitySchema.parse({ type: 'page', id: 0, slug: 'bad' }));
});
