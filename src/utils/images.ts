const unsplashUrlPattern = /^(https?:\/\/images\.unsplash\.com\/[^?#]+)(?:\?([^#]*))?(#.*)?$/i;

export function getCoverImageUri(uri: string): string {
  const match = uri.match(unsplashUrlPattern);
  if (!match) return uri;

  const retainedParameters = (match[2] || '')
    .split('&')
    .filter(parameter => parameter && !/^(auto|fit|w|q)=/i.test(parameter));
  const query = [...retainedParameters, 'auto=format', 'fit=crop', 'w=1800', 'q=90'].join('&');
  return `${match[1]}?${query}${match[3] || ''}`;
}
