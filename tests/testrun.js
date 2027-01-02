// runs window.__TESTS through the live robot chat and checks every answer against the real register
(function () {
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const pathOf = it => { let p = ''; try { p = decodeURIComponent(String(it.url || it.id || '')).replace(/^.*?\/Documents\//, ''); } catch (e) {} return norm(it.name + ' ' + p); };
  const orig = window.FAM_WS.get;
  window.__last = null;
  window.FAM_WS.get = async p => { const j = await orig(p); if (p && p.action === 'search') window.__last = { q: p.q, type: p.type, items: j.items || [] }; return j; };
  const log = document.getElementById('log');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function ask(q) {
    const n0 = log.children.length; window.__last = null;
    window.FAM_ASK(q);
    let t = 0, stable = 0, lastLen = -1;
    while (t < 14000) { await wait(300); t += 300;
      const kids = [...log.children].slice(n0), busy = kids.some(e => e.querySelector('.tyd2'));
      const len = kids.map(e => e.innerText).join('|').length;
      if (!busy && kids.some(e => e.className === 'ai' && e.innerText.trim()) ) { if (len === lastLen) stable += 300; else stable = 0; if (stable >= 900) break; }
      lastLen = len;
    }
    const ai = [...log.children].slice(n0).filter(e => e.className === 'ai');
    const text = ai.map(e => e.innerText.split('\n')[0]).join(' / ');
    const fileCards = ai.reduce((a, e) => a + [...e.querySelectorAll('div')].filter(d => /\.\w{2,5}$/.test(d.innerText.split('\n')[0].trim())).length, 0);
    return { text, fileCards, res: window.__last };
  }
  window.__results = []; window.__done = false;
  (async () => {
    for (const [i, tc] of window.__TESTS.entries()) {
      let [q, kind, must, not, ext, voice] = tc;
      const sent = voice && window.FAM_SPEECH ? window.FAM_SPEECH.fix(q) : q;
      const r = await ask(sent);
      const items = (r.res && r.res.items) || [], top = items.slice(0, 3), txt = norm(r.text);
      let ok = false, why = '';
      const mre = must ? new RegExp(must, 'i') : null, nre = not ? new RegExp(not, 'i') : null;
      if (kind === 'F' || kind === 'T' || kind === 'C') {
        if (!items.length || !r.fileCards) why = 'no files: ' + r.text.slice(0, 90);
        else if (mre && !top.every(it => mre.test(pathOf(it)))) why = 'wrong file: ' + top.map(it => it.name).join(', ').slice(0, 120);
        else if (nre && items.slice(0, 5).some(it => nre.test(pathOf(it)))) why = 'unwanted: ' + items.slice(0, 5).filter(it => nre.test(pathOf(it))).map(it => it.name).join(', ').slice(0, 120);
        else if (ext && !top.every(it => new RegExp('\\.' + ext + 'x?$', 'i').test(it.name))) why = 'wrong type: ' + top.map(it => it.name).join(', ').slice(0, 120);
        else ok = true;
      } else if (kind === 'K') { ok = !r.fileCards && r.text.length > 25 && !/couldn'?t find|not sure what you meant/i.test(r.text); why = ok ? '' : 'answer: ' + r.text.slice(0, 110); }
      else if (kind === 'A') { ok = /here is|opening|here it is/i.test(r.text); why = ok ? '' : 'answer: ' + r.text.slice(0, 110); }
      else if (kind === 'W') { ok = /step|workflow|bottleneck|→|->/i.test(r.text) && !r.fileCards; why = ok ? '' : 'answer: ' + r.text.slice(0, 110); }
      else if (kind === 'P') { ok = /programme|program|send it to me|primavera/i.test(r.text) && !(items.some(it => !/program|schedule|baseline|look.?ahead|gantt|primavera/i.test(it.name)) && r.fileCards); why = ok ? '' : 'answer: ' + r.text.slice(0, 110); }
      else if (kind === 'N') { ok = /newest files|no new/i.test(r.text); why = ok ? '' : 'answer: ' + r.text.slice(0, 110); }
      else { ok = r.text.length > 0; why = ok ? '' : 'no answer'; }
      window.__results.push({ i: i + 1, q, sent: sent !== q ? sent : '', kind, ok, why, n: items.length });
    }
    window.__done = true;
  })();
})();
