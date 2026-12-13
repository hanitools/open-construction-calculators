// Standalone routes remain unchanged. The GitHub Pages build uses one static
// entry point and query routes so it can be hosted under a project subpath.
const pagesMode = import.meta.env?.VITE_PAGES_MODE === '1';

export function publicHref(path) {
  if (!pagesMode || typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return path;
  const [pathname, hash] = path.split('#', 2);
  const query = pathname === '/' || pathname === '/bedarfsrechner' ? '' : '?rechner=' + encodeURIComponent(pathname);
  return './original.html' + query + (hash === undefined ? '' : '#' + hash);
}
export function publicRoute(url) {
  if (!pagesMode) return url.pathname.replace(/\/$/, '') || '/';
  return new URLSearchParams(url.search).get('rechner') || '/';
}
