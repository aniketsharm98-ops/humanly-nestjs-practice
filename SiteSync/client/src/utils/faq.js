export const DEFAULT_FAQS = [
  {
    q: 'How does SiteSync keep draft content hidden from public visitors?',
    a: 'Every Page and Post carries an explicit DRAFT or PUBLISHED status in PostgreSQL. Public API endpoints filter strictly on PUBLISHED records and return 404 for drafts.',
  },
  {
    q: 'Do navigation or settings changes require rebuilding the frontend?',
    a: 'No. Header menus, footer links, hero copy, contact details, and site branding are served dynamically from PostgreSQL via `/api/public/bootstrap`.',
  },
  {
    q: 'What roles are supported in the Admin Panel?',
    a: 'SiteSync supports **Super Admin** (full access including Admin Management), **Admin** (CMS, Navigation, SEO, and Settings), and **Editor** (Pages, Posts, Categories, and Media).',
  },
  {
    q: 'How are uploaded images and SEO metadata handled?',
    a: 'Uploaded images undergo MIME, extension, and binary signature verification before storing metadata in PostgreSQL. SEO titles, meta descriptions, and robots tags update dynamically per route.',
  },
  {
    q: 'Can I preview pages and blog posts before publishing them?',
    a: 'Yes. Editors and Admins can open authenticated in-panel previews for draft pages and articles, verify typography and SEO fields, and publish when ready.',
  },
];

/**
 * Extracts `## Question` + answer Markdown sections from a CMS Page's content
 * into interactive FAQ accordion items.
 */
export function parseFaqMarkdown(markdown = '') {
  if (!markdown || typeof markdown !== 'string') return [];

  const normalized = markdown.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const items = [];
  let currentQuestion = null;
  let answerLines = [];

  for (const line of lines) {
    const headingMatch = line.match(/^#{2,3}\s+(.+)$/);
    if (headingMatch) {
      if (currentQuestion) {
        const answer = answerLines.join('\n').trim();
        if (answer) items.push({ q: currentQuestion, a: answer });
      }
      currentQuestion = headingMatch[1].trim();
      answerLines = [];
    } else if (currentQuestion) {
      answerLines.push(line);
    }
  }

  if (currentQuestion) {
    const answer = answerLines.join('\n').trim();
    if (answer) items.push({ q: currentQuestion, a: answer });
  }

  return items;
}
