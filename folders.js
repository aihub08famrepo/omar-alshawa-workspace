/* fäm workspace: document folders and files with no login.
   Files come from the back end, which reads Grace's OneDrive folders through one Microsoft connection.
   window.FAM_FILES opens, downloads and converts files; window.FAM_FOLDER shows a folder panel. */
(function () {
  const $ = id => document.getElementById(id);
  const ws = p => window.FAM_WS.get(p);
  const tz = 'Asia/Dubai';
  const day = d => d ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: tz }).format(new Date(d)) : '';
  const size = b => !b ? '' : b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
  const kind = n => { const e = (String(n).match(/\.(\w+)$/) || [])[1] || ''; const x = e.toLowerCase();
    return /pdf/.test(x) ? 'PDF' : /docx?|rtf|odt/.test(x) ? 'DOC' : /xlsx?|csv|xlsm/.test(x) ? 'XLS' : /pptx?/.test(x) ? 'PPT' : /jpe?g|png|gif|heic|webp/.test(x) ? 'IMG' : /dwg|dxf/.test(x) ? 'DWG' : /mp4|mov/.test(x) ? 'VID' : /zip|rar/.test(x) ? 'ZIP' : (x.slice(0, 3).toUpperCase() || 'FILE'); };
  const office = n => /\.(docx?|xlsx?|pptx?|rtf|odt)$/i.test(n);
  // ---------- files ----------
  function saveB64(name, b64, type) {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: type || 'application/octet-stream' }));
    a.download = String(name).replace(/[\\/:*?"<>|]/g, ' '); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  const linkOf = f => f.url || (f.drive === 'idx' ? f.id : '');
  const FILES = {
    kind, office, day, size, linkOf,
    async open(f, btn) {
      if (linkOf(f)) { famLog('Documents', 'Opened document', f.name, 'idx|' + linkOf(f)); window.open(linkOf(f), '_blank', 'noopener'); return; }
      famLog('Documents', 'Opened document', f.name, f.drive + '|' + f.id);
      const w = window.open('', '_blank'); // opened now so the phone does not block it
      const t = btn && btn.textContent; if (btn) { btn.textContent = 'Opening…'; btn.disabled = true; }
      try { const j = await ws({ action: 'file', drive: f.drive, item: f.id, how: 'open' }); if (w) w.location = j.url; else location.href = j.url; }
      catch (e) { if (w) w.close(); alert('That file could not be opened: ' + e.message); }
      if (btn) { btn.textContent = t; btn.disabled = false; }
    },
    async download(f, how, btn) {
      if (linkOf(f)) { const u = linkOf(f); famLog('Documents', 'Downloaded', f.name, 'idx|' + u); window.open(u + (u.includes('?') ? '&' : '?') + 'download=1', '_blank', 'noopener'); return; }
      famLog('Documents', how === 'pdf' ? 'Downloaded as PDF' : 'Downloaded', f.name, f.drive + '|' + f.id);
      const t = btn && btn.textContent; if (btn) { btn.textContent = 'Getting file…'; btn.disabled = true; }
      try {
        if (how === 'pdf') { const j = await ws({ action: 'file', drive: f.drive, item: f.id, how: 'pdf' }); saveB64(j.name, j.base64, j.type); }
        else { const j = await ws({ action: 'file', drive: f.drive, item: f.id, how: 'download' }); const a = document.createElement('a'); a.href = j.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }
        if (btn) btn.textContent = 'Done ✓';
      } catch (e) { if (btn) { btn.textContent = t; btn.disabled = false; } alert('That file could not be downloaded: ' + e.message); return; }
      setTimeout(() => { if (btn) { btn.textContent = t; btn.disabled = false; } }, 2500);
    },
    async bytes(f) { if (linkOf(f)) throw new Error('I can only read a programme you send me with the 📎 button for now'); const j = await ws({ action: 'file', drive: f.drive, item: f.id, how: 'raw' }); const bin = atob(j.base64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; },
    // buttons for one file, used by the panel and by the assistant
    actions(f) {
      const box = document.createElement('div'); box.className = 'fa';
      const mk = (label, fn, pri) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (pri) b.className = 'pri'; b.onclick = e => { e.stopPropagation(); fn(b); }; box.appendChild(b); };
      mk('Open', b => FILES.open(f, b), true); mk('Download', b => FILES.download(f, 'file', b)); if (office(f.name) && !linkOf(f)) mk('PDF', b => FILES.download(f, 'pdf', b));
      return box;
    }
  };
  window.FAM_FILES = FILES;
  // ---------- folder panel ----------
  const css = document.createElement('style');
  css.textContent = `
#fp{position:fixed;inset:0;z-index:40;display:flex;justify-content:flex-end;background:rgba(10,12,14,.45)}#fp[hidden]{display:none}
#fp .pn{width:min(760px,100vw);height:100%;background:var(--card);color:var(--ink);display:grid;grid-template-rows:auto auto 1fr;box-shadow:-30px 0 60px -30px rgba(0,0,0,.5)}
#fp header{display:flex;align-items:center;gap:14px;padding:18px 18px 12px 22px;border-bottom:1px solid var(--line)}
#fp header .ic{width:46px;height:46px}#fp header .ic svg{width:24px;height:24px}#fp header h2{flex:1;margin:0;font:600 20px/1.25 "Reddit Sans",sans-serif}#fp header h2 small{display:block;font:400 13px "Reddit Sans",sans-serif;color:var(--mute);margin-top:3px}
#fp header button{border:0;background:none;width:44px;height:44px;font-size:26px;color:var(--mute);cursor:pointer}
#fp .tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 22px;border-bottom:1px solid var(--line)}
#fp .crumbs{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:4px;font-size:13px;color:var(--mute)}#fp .crumbs button{border:0;background:none;padding:2px 4px;font:inherit;color:var(--gold);cursor:pointer}#fp .crumbs span{padding:2px 0}
#fp .tools input{flex:1;min-width:200px;height:42px;border:1px solid var(--line);border-radius:10px;padding:0 12px;font-size:15px;background:var(--bg);color:var(--ink)}
#fp .tools .askb{height:42px;border:1px solid var(--ink);background:var(--ink);color:var(--bg);border-radius:10px;padding:0 14px;font:600 13px "Reddit Sans",sans-serif;cursor:pointer}
#fp .rows{overflow:auto;padding:8px 14px 30px}#fp .tools .od{display:inline-flex;align-items:center;text-decoration:none;background:var(--card);color:var(--ink);border-color:var(--line)}
#fp .row{display:flex;align-items:center;gap:12px;padding:10px 8px;border-bottom:1px solid var(--line);border-radius:8px}
#fp .row.dir{cursor:pointer}#fp .row.dir:hover{background:var(--bg)}
#fp .row .t{flex:none;width:38px;height:38px;border-radius:9px;display:grid;place-items:center;background:var(--ink);color:var(--bg);font:600 10px "Reddit Sans",sans-serif;letter-spacing:.04em}
#fp .row .t svg{width:20px;height:20px}#fp .row .n{flex:1;min-width:0}#fp .row b{display:block;font:500 14px/1.35 "Reddit Sans",sans-serif;overflow-wrap:anywhere}#fp .row small{display:block;color:var(--mute);font-size:12px;margin-top:2px}
#fp .row .fa{display:flex;gap:6px;flex:none}#fp .row .fa button{height:34px;padding:0 11px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font:600 12px "Reddit Sans",sans-serif;cursor:pointer}#fp .row .fa .pri{background:var(--ink);color:var(--bg);border-color:var(--ink)}
#fp .msg{padding:40px 20px;text-align:center;color:var(--mute)}
@media(max-width:640px){#fp .row{flex-wrap:wrap}#fp .row .fa{width:100%;padding-left:50px}#fp header{padding:14px 10px 10px 14px}#fp .tools{padding:10px 14px}}`;
  document.head.appendChild(css);
  const pane = document.createElement('div'); pane.id = 'fp'; pane.hidden = true;
  pane.innerHTML = `<div class="pn" role="dialog" aria-modal="true" aria-labelledby="fpT"><header><span class="ic" aria-hidden="true"></span><h2 id="fpT">Folder<small id="fpS"></small></h2><button type="button" id="fpX" aria-label="Close folder">×</button></header>
  <div class="tools"><div class="crumbs" id="fpC"></div><input id="fpQ" type="search" placeholder="Search in this folder" aria-label="Search in this folder"><a class="askb od" id="fpO" target="_blank" rel="noopener">Open in OneDrive ↗</a><button type="button" class="askb" id="fpA">Ask the assistant</button></div><div class="rows" id="fpR"></div></div>`;
  document.body.appendChild(pane);
  const FOLD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7.5a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
  pane.querySelector('.ic').innerHTML = FOLD;
  let cur = null, items = [], lastFocus = null;
  const close = () => { pane.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
  $('fpX').onclick = close; pane.addEventListener('click', e => { if (e.target === pane) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !pane.hidden) close(); });
  function draw(list, note) {
    const R = $('fpR'); R.innerHTML = '';
    if (note) { R.innerHTML = `<div class="msg">${note}</div>`; return; }
    if (!list.length) { R.innerHTML = '<div class="msg">This folder is empty.</div>'; return; }
    for (const f of list) {
      const r = document.createElement('div'); r.className = 'row' + (f.folder ? ' dir' : '');
      const t = document.createElement('span'); t.className = 't'; if (f.folder) t.innerHTML = FOLD; else t.textContent = kind(f.name);
      const n = document.createElement('div'); n.className = 'n'; const b = document.createElement('b'); b.textContent = f.name; const sm = document.createElement('small');
      sm.textContent = f.folder ? `${f.count != null ? f.count + ' items · ' : ''}${day(f.modified)}` : [day(f.modified), size(f.size), f.by, f.where && f.where !== cur?.name ? f.where : ''].filter(Boolean).join(' · ');
      n.append(b, sm); r.append(t, n);
      if (f.folder) { r.tabIndex = 0; r.setAttribute('role', 'button'); r.onclick = () => go(f.drive, f.id); r.onkeydown = e => { if (e.key === 'Enter') go(f.drive, f.id); }; }
      else r.appendChild(FILES.actions(f));
      R.appendChild(r);
    }
  }
  async function go(drive, item) {
    $('fpR').innerHTML = '<div class="msg">Opening…</div>'; $('fpQ').value = '';
    try {
      const j = await ws({ action: 'folder', app: cur.id, drive: drive || '', item: item || '' });
      items = j.items; cur.drive = drive; cur.item = item;
      const C = $('fpC'); C.innerHTML = '';
      j.crumbs.forEach((c, i) => { if (i) { const s = document.createElement('span'); s.textContent = '›'; C.appendChild(s); }
        if (i < j.crumbs.length - 1 && c.id !== '') { const b = document.createElement('button'); b.type = 'button'; b.textContent = c.name; b.onclick = () => go(i ? c.drive : '', i ? c.id : ''); C.appendChild(b); }
        else { const s = document.createElement('span'); s.textContent = c.name; C.appendChild(s); } });
      $('fpS').textContent = `${items.filter(x => x.folder).length} folders · ${items.filter(x => !x.folder).length} files`;
      draw(items);
      famLog('Documents', 'Opened folder', j.crumbs.map(c => c.name).join(' / '));
    } catch (e) { draw([], /not connected/i.test(e.message) ? 'The document folders are not connected yet. Grace connects them once from the back end; after that they open here with no login.' : 'This folder could not be opened: ' + e.message); }
  }
  let qt;
  $('fpQ').addEventListener('input', e => {
    const v = e.target.value.trim().toLowerCase(); clearTimeout(qt);
    if (!v) { draw(items); return; }
    draw(items.filter(f => f.name.toLowerCase().includes(v)));
    if (v.length > 2) qt = setTimeout(async () => { try { const j = await ws({ action: 'search', q: v }); const deep = j.items.filter(f => f.app === cur.id); famLog('Documents', 'Searched folder', v, deep.length + ' found'); if (deep.length) draw(deep); } catch (e) {} }, 700);
  });
  $('fpA').onclick = () => { close(); window.FAM_ASK && window.FAM_ASK(`What's inside ${cur.name}?`); };
  window.FAM_FOLDER = {
    open(appId) {
      const a = (window.FAM_APPS || []).find(x => x.id === appId); if (!a) return;
      lastFocus = document.activeElement; cur = { id: a.id, name: a.name }; $('fpO').href = /^https:\/\//i.test(a.url) ? a.url : '#';
      $('fpT').firstChild.textContent = a.name; pane.hidden = false; document.body.style.overflow = 'hidden'; $('fpX').focus(); go('', '');
    }
  };
})();
