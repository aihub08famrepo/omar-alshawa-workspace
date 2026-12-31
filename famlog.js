/* fäm activity log: the same small file goes into every AI Hub app.
   Each app sets window.FAM_LOG_URL (its Apps Script web app link) and window.FAM_LOG_APP (its name),
   then calls famLog('Section', 'Action', 'Detail', 'Result').
   Entries are queued on the device and sent in small batches, so nothing is lost if the connection drops. */
(function () {
  const KEY = 'famLogQueue', SID = 'famLogSession';
  const url = () => (window.FAM_LOG_URL || '').trim();
  const app = () => window.FAM_LOG_APP || document.title;
  let session;
  try { session = sessionStorage.getItem(SID) || Math.random().toString(36).slice(2, 10); sessionStorage.setItem(SID, session); }
  catch (e) { session = Math.random().toString(36).slice(2, 10); }
  const ua = navigator.userAgent;
  const device = (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Other')
    + (/Edg\//.test(ua) ? ' · Edge' : /CriOS|Chrome\//.test(ua) ? ' · Chrome' : /Safari\//.test(ua) ? ' · Safari' : '')
    + (window.matchMedia && matchMedia('(display-mode: standalone)').matches ? ' · home-screen app' : '');
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const store = q => { try { localStorage.setItem(KEY, JSON.stringify(q.slice(-500))); } catch (e) {} };
  let queue = load(), timer = null, sending = false;
  const cut = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  window.famLog = function (section, action, detail, result) {
    queue.push({ t: Date.now(), session, device, app: app(), section: cut(section, 40), action: cut(action, 60), detail: cut(detail, 500), result: cut(result, 300), page: location.pathname });
    store(queue);
    clearTimeout(timer); timer = setTimeout(flush, 2500);
  };
  async function flush() {
    if (sending || !queue.length || !url()) return;
    sending = true;
    const batch = queue.slice(0, 50);
    try {
      const r = await fetch(url(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'log', events: batch }), keepalive: true });
      const j = await r.json();
      if (j.ok) { queue = load().slice(batch.length); store(queue); }
    } catch (e) { /* stays queued; tried again later */ }
    sending = false;
    if (queue.length) timer = setTimeout(flush, 15000);
  }
  // when the page is closed or hidden, send what is waiting
  let shown = Date.now();
  addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      window.famLog('Workspace', 'Left', '', 'after ' + Math.max(1, Math.round((Date.now() - shown) / 60000)) + ' min');
      if (url() && navigator.sendBeacon && queue.length) {
        const batch = queue.slice(0, 50);
        if (navigator.sendBeacon(url(), new Blob([JSON.stringify({ action: 'log', events: batch })], { type: 'text/plain;charset=utf-8' }))) { queue = queue.slice(batch.length); store(queue); }
      }
    } else { shown = Date.now(); window.famLog('Workspace', 'Came back', '', ''); }
  });
  addEventListener('online', flush);
  setTimeout(flush, 4000);
})();
