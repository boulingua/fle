/* Observe the existing reading image once. Never create or reload it. */
(() => {
  'use strict';
  const sites = {
    'cttir.github.io': ['clinical-data-science-in-r-course', 'clinical-data-science-in-r', 'courses',
      'data-algorithms-responsibility', 'equilibria', 'methods-in-r', 'scientometrics-in-r',
      'strategy-in-r', 'tutorials',
      'gait-analysis-in-r', 'hyperspectral-imaging-in-r', 'pressure-analysis-in-r',
      'quantitative-imaging-in-r', 'spatial-image-analysis-in-r'],
    'boulingua.github.io': ['daf', 'efl', 'fle'],
    'r-heller.github.io': ['folding-in-r']
  };
  if (location.protocol !== 'https:' || !sites[location.host]?.includes(location.pathname.split('/')[1])
      || window.top !== window || navigator.globalPrivacyControl || navigator.doNotTrack === '1'
      || window.doNotTrack === '1' || !window.crypto?.subtle || !window.fetch) return;
  try { if (localStorage.getItem('plausible_ignore') === 'true') return; } catch {}
  const guard = Symbol.for('hellebo.reading.v1');
  if (document[guard]) return;
  document[guard] = true;
  const path = location.origin + location.pathname;
  const page = crypto.subtle.digest('SHA-256', new TextEncoder().encode(path))
    .then(bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join(''));
  function referred() {
    const domains = ['chatgpt.com', 'chat.openai.com', 'claude.ai', 'perplexity.ai',
      'copilot.microsoft.com', 'gemini.google.com', 'chat.mistral.ai', 'grok.com', 'chat.deepseek.com'];
    const host = document.referrer ? new URL(document.referrer).hostname : '';
    const source = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
    return domains.some(d => host === d || host.endsWith('.' + d) || source === d)
      || ['chatgpt', 'claude', 'perplexity', 'gemini', 'copilot'].includes(source);
  }
  const aiLink = referred();
  function observe() {
    let done = false, timer;
    function finish(state) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      document.removeEventListener('load', onImage, true);
      document.removeEventListener('error', onImage, true);
      document.removeEventListener('DOMContentLoaded', inspect);
      window.removeEventListener('pagehide', leaving);
      page.then(key => fetch('https://analytics.hellebo.de/reading/v1/count', {
        method: 'POST', credentials: 'omit', keepalive: true, mode: 'cors', redirect: 'error',
        referrerPolicy: 'no-referrer', headers: {'Content-Type': 'text/plain'},
        body: JSON.stringify([key, state, navigator.webdriver === true, aiLink])
      })).catch(() => {});
    }
    function matches(img) {
      if (!(img instanceof HTMLImageElement)) return false;
      const mark = img.previousElementSibling;
      if (!mark?.matches('noscript[data-reading]')) return false;
      const canonical = path.endsWith('/index.html') ? path.slice(0, -10) : path;
      return (mark.dataset.reading === path || mark.dataset.reading === canonical)
        && /^https:\/\/vg[a-z0-9]+\.met\.vgwort\.de\/na\/[a-f0-9]{32}$/i.test(img.src);
    }
    function onImage(event) {
      if (event.isTrusted && matches(event.target)) {
        finish(event.type === 'load' && event.target.naturalWidth > 0 ? 'loaded' : 'error');
      }
    }
    function inspect() {
      if (done) return;
      const markers = document.querySelectorAll('noscript[data-reading]');
      if (!markers.length) return finish('absent');
      const img = markers[0].nextElementSibling;
      if (markers.length !== 1 || !matches(img)) return finish('open');
      if (img.complete) return finish(img.naturalWidth > 0 ? 'loaded' : 'error');
      timer = setTimeout(leaving, 8000);
    }
    function leaving() { finish('open'); }
    document.addEventListener('load', onImage, true);
    document.addEventListener('error', onImage, true);
    window.addEventListener('pagehide', leaving, {once:true});
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', inspect, {once:true});
    } else inspect();
  }
  if (document.prerendering) document.addEventListener('prerenderingchange', observe, {once:true});
  else observe();
})();
