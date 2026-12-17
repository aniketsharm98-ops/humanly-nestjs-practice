const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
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
    // non-json
  }
  return { status: res.status, json, text };
}

let superHeaders = {};
const createdUserIds = [];

test.before(async () => {
  try {
    const h = await fetch(`${BASE}/api/health`);
    if (!h.ok) throw new Error('not ready');
  } catch {
    const app = require('../src/app');
    ephemeralServer = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    BASE = `http://127.0.0.1:${ephemeralServer.address().port}`;
  }

  const loginRes = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.SEED_ADMIN_EMAIL,
      password: process.env.SEED_ADMIN_PASSWORD,
    }),
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.json.data.user.role, 'SUPER_ADMIN');
  superHeaders = {
    Authorization: `Bearer ${loginRes.json.data.token}`,
    'Content-Type': 'application/json',
  };
});

test.after(async () => {
  if (createdUserIds.length > 0) {
    await prisma.activityLog.deleteMany({
      where: { entityType: 'USER', entityId: { in: createdUserIds } },
    });
    await prisma.activityLog.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
  }
  if (ephemeralServer) {
    await new Promise((resolve) => ephemeralServer.close(resolve));
  }
  await prisma.$disconnect();
});

test('Admin Management: create ADMIN & EDITOR, bcrypt hash in PostgreSQL, duplicate email rejection, validation', async () => {
  const unique = Date.now();
  const adminEmail = `rbac-admin-${unique}@sitesync.dev`;
  const editorEmail = `rbac-editor-${unique}@sitesync.dev`;
  const initialPass = 'StrongPass!123';

  // Invalid inputs rejected
  const badShortPass = await req('/api/admin/users', {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({
      name: 'Short Pass',
      email: `bad-${unique}@sitesync.dev`,
      password: '123',
      role: 'ADMIN',
    }),
  });
  assert.equal(badShortPass.status, 400);

  const badRole = await req('/api/admin/users', {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({
      name: 'Bad Role',
      email: `badrole-${unique}@sitesync.dev`,
      password: initialPass,
      role: 'OWNER',
    }),
  });
  assert.equal(badRole.status, 400);

  // Create ADMIN
  const createAdmin = await req('/api/admin/users', {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({
      name: 'RBAC Test Admin',
      email: adminEmail,
      password: initialPass,
      role: 'ADMIN',
    }),
  });
  assert.equal(createAdmin.status, 201);
  assert.equal(createAdmin.json.data.passwordHash, undefined);
  createdUserIds.push(createAdmin.json.data.id);

  // Create EDITOR
  const createEditor = await req('/api/admin/users', {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({
      name: 'RBAC Test Editor',
      email: editorEmail,
      password: initialPass,
      role: 'EDITOR',
    }),
  });
  assert.equal(createEditor.status, 201);
  createdUserIds.push(createEditor.json.data.id);

  // Duplicate email rejected (409)
  const dupEmail = await req('/api/admin/users', {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({
      name: 'Duplicate',
      email: adminEmail.toUpperCase(),
      password: initialPass,
      role: 'EDITOR',
    }),
  });
  assert.equal(dupEmail.status, 409);

  // Verify PostgreSQL stored bcrypt hash (never plain-text!)
  const dbAdmin = await prisma.user.findUnique({ where: { id: createAdmin.json.data.id } });
  assert.ok(dbAdmin);
  assert.notEqual(dbAdmin.passwordHash, initialPass);
  assert.ok(dbAdmin.passwordHash.startsWith('$2'));
  assert.equal(dbAdmin.role, 'ADMIN');
  assert.equal(dbAdmin.isActive, true);

  // Verify searchable list endpoint finds our new users
  const searchRes = await req(`/api/admin/users?search=${encodeURIComponent(editorEmail)}`, {
    headers: superHeaders,
  });
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.json.data.users.length, 1);
  assert.equal(searchRes.json.data.users[0].email, editorEmail);
});

test('Role permissions: ADMIN and EDITOR cannot manage admins or create SUPER_ADMIN; EDITOR cannot modify navigation/settings', async () => {
  const unique = Date.now() + 1;
  const adminEmail = `perm-admin-${unique}@sitesync.dev`;
  const editorEmail = `perm-editor-${unique}@sitesync.dev`;
  const pass = 'PermTest#2026';

  const aRes = await req('/api/admin/users', {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({ name: 'Perm Admin', email: adminEmail, password: pass, role: 'ADMIN' }),
  });
  const eRes = await req('/api/admin/users', {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({ name: 'Perm Editor', email: editorEmail, password: pass, role: 'EDITOR' }),
  });
  createdUserIds.push(aRes.json.data.id, eRes.json.data.id);

  // Login as ADMIN
  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: pass }),
  });
  assert.equal(adminLogin.status, 200);
  const adminHeaders = {
    Authorization: `Bearer ${adminLogin.json.data.token}`,
    'Content-Type': 'application/json',
  };

  // ADMIN forbidden from /api/admin/users and from creating SUPER_ADMIN
  assert.equal((await req('/api/admin/users', { headers: adminHeaders })).status, 403);
  assert.equal(
    (
      await req('/api/admin/users', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Rogue Super',
          email: `rogue-${unique}@sitesync.dev`,
          password: pass,
          role: 'SUPER_ADMIN',
        }),
      })
    ).status,
    403
  );
  // ADMIN can access pages & settings
  assert.equal((await req('/api/admin/pages', { headers: adminHeaders })).status, 200);
  assert.equal((await req('/api/admin/settings', { headers: adminHeaders })).status, 200);

  // Login as EDITOR
  const editorLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: editorEmail, password: pass }),
  });
  assert.equal(editorLogin.status, 200);
  const editorHeaders = {
    Authorization: `Bearer ${editorLogin.json.data.token}`,
    'Content-Type': 'application/json',
  };

  // EDITOR can read pages/posts/seo, CANNOT manage users, menus, or global settings
  assert.equal((await req('/api/admin/pages', { headers: editorHeaders })).status, 200);
  assert.equal((await req('/api/admin/users', { headers: editorHeaders })).status, 403);
  assert.equal(
    (
      await req('/api/admin/menus', {
        method: 'POST',
        headers: editorHeaders,
        body: JSON.stringify({ name: 'Blocked Menu', location: 'custom' }),
      })
    ).status,
    403
  );
  assert.equal(
    (
      await req('/api/admin/settings', {
        method: 'PUT',
        headers: editorHeaders,
        body: JSON.stringify({ tagline: 'Hacked' }),
      })
    ).status,
    403
  );
});

test('Edit, Deactivate, Reactivate, Password Reset, Last Super Admin protection, and ActivityLog', async () => {
  const unique = Date.now() + 2;
  const email = `lifecycle-${unique}@sitesync.dev`;
  const pass1 = 'Lifecycle1!2026';
  const pass2 = 'Lifecycle2!2026';

  const createRes = await req('/api/admin/users', {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({ name: 'Lifecycle User', email, password: pass1, role: 'EDITOR' }),
  });
  assert.equal(createRes.status, 201);
  const userId = createRes.json.data.id;
  createdUserIds.push(userId);

  // Edit name & role to ADMIN
  const editRes = await req(`/api/admin/users/${userId}`, {
    method: 'PUT',
    headers: superHeaders,
    body: JSON.stringify({ name: 'Lifecycle Updated', role: 'ADMIN' }),
  });
  assert.equal(editRes.status, 200);
  assert.equal(editRes.json.data.name, 'Lifecycle Updated');
  assert.equal(editRes.json.data.role, 'ADMIN');

  // Login before deactivation to obtain a token
  const loginBefore = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: pass1 }),
  });
  assert.equal(loginBefore.status, 200);
  const userToken = loginBefore.json.data.token;

  // Deactivate account
  const deactRes = await req(`/api/admin/users/${userId}/status`, {
    method: 'PATCH',
    headers: superHeaders,
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal(deactRes.status, 200);
  assert.equal(deactRes.json.data.isActive, false);

  // Verify existing token is immediately rejected and login is blocked
  assert.equal(
    (await req('/api/admin/pages', { headers: { Authorization: `Bearer ${userToken}` } })).status,
    403
  );
  const loginWhileInactive = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: pass1 }),
  });
  assert.equal(loginWhileInactive.status, 403);

  // Reactivate account
  const reactRes = await req(`/api/admin/users/${userId}/status`, {
    method: 'PATCH',
    headers: superHeaders,
    body: JSON.stringify({ isActive: true }),
  });
  assert.equal(reactRes.status, 200);
  assert.equal(reactRes.json.data.isActive, true);

  // Reset password
  const resetRes = await req(`/api/admin/users/${userId}/reset-password`, {
    method: 'POST',
    headers: superHeaders,
    body: JSON.stringify({ newPassword: pass2 }),
  });
  assert.equal(resetRes.status, 200);

  // Old password fails, new password succeeds
  const oldLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: pass1 }),
  });
  assert.equal(oldLogin.status, 401);

  const newLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: pass2 }),
  });
  assert.equal(newLogin.status, 200);

  // Last active Super Admin protection: check how many active SUPER_ADMINs exist
  const activeSuperAdmins = await prisma.user.findMany({
    where: { role: 'SUPER_ADMIN', isActive: true },
  });
  if (activeSuperAdmins.length === 1) {
    const onlySuperId = activeSuperAdmins[0].id;
    const demoteOnly = await req(`/api/admin/users/${onlySuperId}`, {
      method: 'PUT',
      headers: superHeaders,
      body: JSON.stringify({ role: 'ADMIN' }),
    });
    assert.equal(demoteOnly.status, 400);

    const deactivateSelf = await req(`/api/admin/users/${onlySuperId}/status`, {
      method: 'PATCH',
      headers: superHeaders,
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(deactivateSelf.status, 400);
  }

  // Verify ActivityLog captured lifecycle events
  const logs = await prisma.activityLog.findMany({
    where: { entityType: 'USER', entityId: userId },
    orderBy: { createdAt: 'asc' },
  });
  const actions = logs.map((l) => l.action);
  assert.ok(actions.includes('CREATE'));
  assert.ok(actions.includes('UPDATE'));
  assert.ok(actions.includes('DEACTIVATE'));
  assert.ok(actions.includes('REACTIVATE'));
  assert.ok(actions.includes('PASSWORD_RESET'));
});
