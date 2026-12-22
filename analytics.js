import { archiveUrl, goatcounterUrl, pagePath } from './goatcounter.js?v=paths-1';

if (location.origin === archiveUrl.origin &&
    (location.pathname === archiveUrl.pathname.slice(0, -1) || location.pathname.startsWith(archiveUrl.pathname))) {
  window.setTimeout(() => {
    const script = document.createElement('script');
    script.src = 'https://gc.zgo.at/count.js';
    script.async = true;
    script.dataset.goatcounter = `${goatcounterUrl}/count`;
    script.dataset.goatcounterSettings = '{"no_onload":true}';
    script.addEventListener('load', () => window.goatcounter.count({ path: pagePath(location) }), { once: true });
    document.head.append(script);
  }, 5000);
}
