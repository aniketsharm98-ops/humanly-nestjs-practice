import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEmail,
  validatePassword,
  validateText,
  validateSlug,
  validateHttpUrl,
  validateNavOrAssetUrl,
  validatePhone,
  validateIntRange,
  validateImageFile,
} from '../src/utils/validation.js';

test('validateEmail handles valid, invalid, empty, and whitespace emails', () => {
  assert.equal(validateEmail('  admin+test@sitesync.dev  ', { required: true }), '');
  assert.equal(validateEmail('', { required: false }), '');
  assert.notEqual(validateEmail('', { required: true }), '');
  assert.notEqual(validateEmail('not-an-email', { required: true }), '');
  assert.notEqual(validateEmail('bad@domain', { required: true }), '');
});

test('validatePassword enforces length and preserves special characters', () => {
  assert.equal(validatePassword('P@ssw0rd!#$%^&*', { required: true, min: 8 }), '');
  assert.notEqual(validatePassword('short', { required: true, min: 8 }), '');
  assert.notEqual(validatePassword('', { required: true }), '');
  assert.notEqual(validatePassword('a'.repeat(129), { required: true, max: 128 }), '');
});

test('validateText trims whitespace and rejects control characters', () => {
  assert.equal(validateText('  Valid Title!  ', { label: 'Title', required: true }), '');
  assert.notEqual(validateText('   ', { label: 'Title', required: true }), '');
  assert.notEqual(validateText('Bad\x00Text', { label: 'Title', required: true }), '');
  assert.equal(validateText('Line1\nLine2', { label: 'Body', allowNewlines: true }), '');
});

test('validateSlug enforces lowercase letters, numbers, and hyphens', () => {
  assert.equal(validateSlug('about-sitesync-2026'), '');
  assert.notEqual(validateSlug('About SiteSync'), '');
  assert.notEqual(validateSlug('bad--slug'), '');
  assert.notEqual(validateSlug('-leading-hyphen'), '');
});

test('URL validators block dangerous schemes and allow valid URLs', () => {
  assert.equal(validateHttpUrl('https://sitesync.dev/about'), '');
  assert.notEqual(validateHttpUrl('javascript:alert(1)'), '');
  assert.notEqual(validateHttpUrl('/relative/path'), '');

  assert.equal(validateNavOrAssetUrl('/page/about', { required: true }), '');
  assert.equal(validateNavOrAssetUrl('https://example.com', { required: true }), '');
  assert.notEqual(validateNavOrAssetUrl('javascript:alert(1)', { required: true }), '');
  assert.notEqual(validateNavOrAssetUrl('//evil.com', { required: true }), '');
});

test('validatePhone and validateIntRange enforce format and integer bounds', () => {
  assert.equal(validatePhone('+1 (555) 234-8910'), '');
  assert.notEqual(validatePhone('abc'), '');
  assert.equal(validateIntRange('9', { label: 'Posts per page', min: 1, max: 50 }), '');
  assert.notEqual(validateIntRange('0', { label: 'Posts per page', min: 1, max: 50 }), '');
  assert.notEqual(validateIntRange('51', { label: 'Posts per page', min: 1, max: 50 }), '');
  assert.notEqual(validateIntRange('3.5', { label: 'Posts per page', min: 1, max: 50 }), '');
});

test('validateImageFile rejects unsupported types, empty files, and oversized files', () => {
  assert.equal(validateImageFile({ type: 'image/png', size: 1024 }), '');
  assert.notEqual(validateImageFile({ type: 'application/pdf', size: 1024 }), '');
  assert.notEqual(validateImageFile({ type: 'image/png', size: 0 }), '');
  assert.notEqual(validateImageFile({ type: 'image/png', size: 9 * 1024 * 1024 }), '');
});
