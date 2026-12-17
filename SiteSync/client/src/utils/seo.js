export function applyDocumentSeo({ title, description, noIndex = false }) {
  if (title) {
    document.title = title;
  }

  let descMeta = document.querySelector('meta[name="description"]');
  if (!descMeta) {
    descMeta = document.createElement('meta');
    descMeta.setAttribute('name', 'description');
    document.head.appendChild(descMeta);
  }
  if (description) {
    descMeta.setAttribute('content', description);
  }

  let robotsMeta = document.querySelector('meta[name="robots"]');
  if (!robotsMeta) {
    robotsMeta = document.createElement('meta');
    robotsMeta.setAttribute('name', 'robots');
    document.head.appendChild(robotsMeta);
  }
  robotsMeta.setAttribute('content', noIndex ? 'noindex, nofollow' : 'index, follow');
}
