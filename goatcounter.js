export const archiveUrl = new URL('https://tienthanh214.github.io/little-projects/');
export const goatcounterUrl = 'https://jug.goatcounter.com';

export function pagePath(url) {
  return '/' + url.hostname + url.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '');
}
