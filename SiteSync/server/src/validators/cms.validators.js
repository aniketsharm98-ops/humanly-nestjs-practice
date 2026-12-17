const { z } = require('zod');

// Reject ASCII control characters (allow newline/tab in multi-line content fields)
// eslint-disable-next-line no-control-regex
const SINGLE_LINE_CTRL_REGEX = /[\x00-\x1F\x7F]/;
// eslint-disable-next-line no-control-regex
const MULTILINE_CTRL_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PHONE_REGEX = /^[+\d\s().-]{5,30}$/;

function noControlChars(schema, allowNewlines = false) {
  const regex = allowNewlines ? MULTILINE_CTRL_REGEX : SINGLE_LINE_CTRL_REGEX;
  return schema.refine((val) => !regex.test(val), {
    message: 'Text contains invalid control characters.',
  });
}

function isValidHttpUrl(val) {
  try {
    const u = new URL(val);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidNavOrAssetUrl(val) {
  if (val.startsWith('/') && !val.startsWith('//')) {
    return !/\s/.test(val);
  }
  return isValidHttpUrl(val);
}

const optionalSafeHttpUrl = z
  .string()
  .trim()
  .max(500, 'URL cannot exceed 500 characters.')
  .refine((v) => v === '' || isValidHttpUrl(v), {
    message: 'Must be a valid http:// or https:// URL.',
  })
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .optional();

const optionalSafeNavOrAssetUrl = z
  .string()
  .trim()
  .max(500, 'URL cannot exceed 500 characters.')
  .refine((v) => v === '' || isValidNavOrAssetUrl(v), {
    message: 'Must be a valid internal path (/example) or http(s):// URL.',
  })
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .optional();

const requiredSafeNavUrl = noControlChars(
  z
    .string()
    .trim()
    .min(1, 'URL is required.')
    .max(300, 'URL cannot exceed 300 characters.')
    .refine(isValidNavOrAssetUrl, {
      message: 'URL must start with / (internal path) or http:// / https://.',
    })
);

function makeSlugField(maxLen = 200) {
  return z
    .string()
    .trim()
    .max(maxLen, `Slug cannot exceed ${maxLen} characters.`)
    .refine((v) => v === '' || SLUG_REGEX.test(v), {
      message: 'Slug must contain only lowercase letters, numbers, and hyphens.',
    });
}

const slugField = makeSlugField(200);

const optionalNullableDateString = z
  .union([z.string().trim(), z.null()])
  .optional()
  .refine(
    (v) => {
      if (v === undefined || v === null || v === '') return true;
      const d = new Date(v);
      return !Number.isNaN(d.getTime());
    },
    { message: 'Publish date must be a valid date.' }
  )
  .transform((v) => (v === '' ? null : v));

const loginSchema = z
  .object({
    email: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Email address is required.')
        .max(254, 'Email address is too long.')
        .email('Please enter a valid email address.')
    ),
    password: z
      .string()
      .min(1, 'Password is required.')
      .max(128, 'Password cannot exceed 128 characters.'),
  })
  .strict();

const profileUpdateSchema = z
  .object({
    name: noControlChars(
      z
        .string()
        .trim()
        .min(2, 'Display name must be at least 2 characters.')
        .max(100, 'Display name cannot exceed 100 characters.')
    ).optional(),
    avatarUrl: optionalSafeNavOrAssetUrl,
    currentPassword: z.string().max(128).optional(),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .max(128, 'New password cannot exceed 128 characters.')
      .optional()
      .or(z.literal('')),
  })
  .strict()
  .refine((data) => !data.newPassword || Boolean(data.currentPassword), {
    message: 'Current password is required to set a new password.',
    path: ['currentPassword'],
  })
  .transform((data) => ({
    ...data,
    newPassword: data.newPassword === '' ? undefined : data.newPassword,
  }));

const pageCreateSchema = z
  .object({
    title: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Page title is required.')
        .max(200, 'Page title cannot exceed 200 characters.')
    ),
    slug: slugField.optional(),
    excerpt: noControlChars(
      z.string().trim().max(500, 'Excerpt cannot exceed 500 characters.'),
      true
    )
      .nullable()
      .optional(),
    content: noControlChars(z.string().max(100000, 'Content is too long.'), true).default(''),
    status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
    isHome: z.boolean().optional(),
    template: noControlChars(z.string().trim().max(50)).optional(),
    seoTitle: noControlChars(
      z.string().trim().max(200, 'SEO title cannot exceed 200 characters.')
    )
      .nullable()
      .optional(),
    metaDescription: noControlChars(
      z.string().trim().max(500, 'Meta description cannot exceed 500 characters.'),
      true
    )
      .nullable()
      .optional(),
    canonicalUrl: optionalSafeHttpUrl,
    noIndex: z.boolean().optional(),
  })
  .strict();

const pageUpdateSchema = pageCreateSchema.partial();

const pageStatusSchema = z
  .object({
    status: z.enum(['DRAFT', 'PUBLISHED'], {
      errorMap: () => ({ message: 'Status must be DRAFT or PUBLISHED.' }),
    }),
  })
  .strict();

const postCreateSchema = z
  .object({
    title: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Post title is required.')
        .max(200, 'Post title cannot exceed 200 characters.')
    ),
    slug: slugField.optional(),
    excerpt: noControlChars(
      z.string().trim().max(600, 'Excerpt cannot exceed 600 characters.'),
      true
    )
      .nullable()
      .optional(),
    content: noControlChars(z.string().max(100000, 'Content is too long.'), true).default(''),
    status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
    featuredImageId: z.number().int().positive().nullable().optional(),
    featuredImageUrl: optionalSafeNavOrAssetUrl,
    categoryId: z.number().int().positive().nullable().optional(),
    tags: z
      .array(
        noControlChars(
          z
            .string()
            .trim()
            .min(1, 'Tag cannot be empty.')
            .max(50, 'Tag cannot exceed 50 characters.')
        )
      )
      .max(25, 'Maximum 25 tags per post.')
      .optional(),
    seoTitle: noControlChars(
      z.string().trim().max(200, 'SEO title cannot exceed 200 characters.')
    )
      .nullable()
      .optional(),
    metaDescription: noControlChars(
      z.string().trim().max(500, 'Meta description cannot exceed 500 characters.'),
      true
    )
      .nullable()
      .optional(),
    canonicalUrl: optionalSafeHttpUrl,
    noIndex: z.boolean().optional(),
    publishedAt: optionalNullableDateString,
  })
  .strict();

const postUpdateSchema = postCreateSchema.partial();

const categorySchema = z
  .object({
    name: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Category name is required.')
        .max(100, 'Category name cannot exceed 100 characters.')
    ),
    slug: makeSlugField(120).optional(),
    description: noControlChars(
      z.string().trim().max(400, 'Description cannot exceed 400 characters.'),
      true
    )
      .nullable()
      .optional(),
  })
  .strict();

const mediaUpdateSchema = z
  .object({
    altText: noControlChars(
      z.string().trim().max(255, 'Alt text cannot exceed 255 characters.')
    )
      .nullable()
      .optional(),
  })
  .strict();

const menuCreateSchema = z
  .object({
    name: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Menu name is required.')
        .max(100, 'Menu name cannot exceed 100 characters.')
    ),
    slug: makeSlugField(100).optional(),
    location: z.enum(['header', 'footer', 'custom']).default('header'),
  })
  .strict();

const menuUpdateSchema = menuCreateSchema.partial();

const menuItemSchema = z
  .object({
    label: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Menu item label is required.')
        .max(100, 'Menu item label cannot exceed 100 characters.')
    ),
    url: requiredSafeNavUrl,
    target: z.enum(['_self', '_blank']).default('_self'),
    order: z.number().int().min(0).max(1000).optional(),
  })
  .strict();

const menuItemUpdateSchema = menuItemSchema.partial();

const reorderMenuSchema = z
  .object({
    orderedIds: z.array(z.number().int().positive()).min(1, 'Order list cannot be empty.'),
  })
  .strict();

const seoEntitySchema = z
  .object({
    type: z.enum(['page', 'post']),
    id: z.number().int().positive(),
    slug: z
      .string()
      .trim()
      .min(1, 'Slug cannot be empty.')
      .max(200, 'Slug cannot exceed 200 characters.')
      .refine((v) => SLUG_REGEX.test(v), {
        message: 'Slug must contain only lowercase letters, numbers, and hyphens.',
      })
      .optional(),
    seoTitle: noControlChars(
      z.string().trim().max(200, 'SEO title cannot exceed 200 characters.')
    )
      .nullable()
      .optional(),
    metaDescription: noControlChars(
      z.string().trim().max(500, 'Meta description cannot exceed 500 characters.'),
      true
    )
      .nullable()
      .optional(),
    canonicalUrl: optionalSafeHttpUrl,
    noIndex: z.boolean().optional(),
  })
  .strict();

const settingsUpdateSchema = z
  .object({
    siteName: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Website name is required.')
        .max(120, 'Website name cannot exceed 120 characters.')
    ).optional(),
    tagline: noControlChars(
      z.string().trim().max(200, 'Tagline cannot exceed 200 characters.')
    ).optional(),
    siteDescription: noControlChars(
      z.string().trim().max(600, 'Website description cannot exceed 600 characters.'),
      true
    ).optional(),
    logoUrl: optionalSafeNavOrAssetUrl,
    faviconUrl: optionalSafeNavOrAssetUrl,
    contactEmail: noControlChars(
      z
        .string()
        .trim()
        .max(254, 'Contact email is too long.')
        .email('Please enter a valid contact email.')
    )
      .or(z.literal(''))
      .nullable()
      .optional(),
    contactPhone: noControlChars(z.string().trim().max(30))
      .refine((v) => v === '' || PHONE_REGEX.test(v), {
        message: 'Please enter a valid phone number (digits, +, spaces, hyphens, parentheses).',
      })
      .nullable()
      .optional(),
    contactAddress: noControlChars(
      z.string().trim().max(300, 'Address cannot exceed 300 characters.')
    )
      .nullable()
      .optional(),
    heroTitle: noControlChars(
      z.string().trim().max(200, 'Hero title cannot exceed 200 characters.')
    )
      .nullable()
      .optional(),
    heroSubtitle: noControlChars(
      z.string().trim().max(500, 'Hero subtitle cannot exceed 500 characters.'),
      true
    )
      .nullable()
      .optional(),
    heroCtaLabel: noControlChars(
      z.string().trim().max(80, 'CTA label cannot exceed 80 characters.')
    )
      .nullable()
      .optional(),
    heroCtaUrl: optionalSafeNavOrAssetUrl,
    footerText: noControlChars(
      z.string().trim().max(300, 'Footer text cannot exceed 300 characters.')
    )
      .nullable()
      .optional(),
    defaultSeoTitle: noControlChars(
      z.string().trim().max(200, 'Default SEO title cannot exceed 200 characters.')
    )
      .nullable()
      .optional(),
    defaultMetaDescription: noControlChars(
      z.string().trim().max(500, 'Default meta description cannot exceed 500 characters.'),
      true
    )
      .nullable()
      .optional(),
    seoKeywords: noControlChars(
      z.string().trim().max(400, 'Keywords cannot exceed 400 characters.')
    )
      .nullable()
      .optional(),
    ogImageUrl: optionalSafeNavOrAssetUrl,
    robotsIndex: z.boolean().optional(),
    sitemapEnabled: z.boolean().optional(),
    postsPerPage: z
      .number({ invalid_type_error: 'Posts per page must be a valid integer.' })
      .int('Posts per page must be a whole number.')
      .min(1, 'Posts per page must be at least 1.')
      .max(50, 'Posts per page cannot exceed 50.')
      .optional(),
    maintenanceMode: z.boolean().optional(),
  })
  .strict();

const adminRoleEnum = z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR'], {
  errorMap: () => ({ message: 'Role must be SUPER_ADMIN, ADMIN, or EDITOR.' }),
});

const adminUserCreateSchema = z
  .object({
    name: noControlChars(
      z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters.')
        .max(100, 'Name cannot exceed 100 characters.')
    ),
    email: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Email address is required.')
        .max(254, 'Email address is too long.')
        .email('Please enter a valid email address.')
    ),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password cannot exceed 128 characters.'),
    role: adminRoleEnum.default('ADMIN'),
    isActive: z.boolean().optional(),
  })
  .strict();

const adminUserUpdateSchema = z
  .object({
    name: noControlChars(
      z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters.')
        .max(100, 'Name cannot exceed 100 characters.')
    ).optional(),
    email: noControlChars(
      z
        .string()
        .trim()
        .min(1, 'Email address is required.')
        .max(254, 'Email address is too long.')
        .email('Please enter a valid email address.')
    ).optional(),
    role: adminRoleEnum.optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

const adminUserStatusSchema = z
  .object({
    isActive: z.boolean({ required_error: 'isActive boolean is required.' }),
  })
  .strict();

const adminUserResetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .max(128, 'New password cannot exceed 128 characters.'),
  })
  .strict();

module.exports = {
  loginSchema,
  profileUpdateSchema,
  pageCreateSchema,
  pageUpdateSchema,
  pageStatusSchema,
  postCreateSchema,
  postUpdateSchema,
  categorySchema,
  mediaUpdateSchema,
  menuCreateSchema,
  menuUpdateSchema,
  menuItemSchema,
  menuItemUpdateSchema,
  reorderMenuSchema,
  seoEntitySchema,
  settingsUpdateSchema,
  adminUserCreateSchema,
  adminUserUpdateSchema,
  adminUserStatusSchema,
  adminUserResetPasswordSchema,
};
