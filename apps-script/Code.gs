/**
 * Omar AlShawa Workspace – back end (Google Sheet + Apps Script), fäm Interior
 *
 * What it does
 *  - Apps tab: the apps and document folders on his page.
 *  - Activity Log tab: one line for everything he does in the workspace.
 *  - Document folders: Grace's OneDrive/SharePoint folders, read through ONE Microsoft connection made here,
 *    so Mr. Omar opens folders and files with no login. Only folders added as apps can be read.
 *  - Look inside an app, morning brief, recent files, log viewer feed, Procore (switched on when approved).
 *
 * Set up
 *  1. Sheet "Omar AlShawa Workspace" (AI Hub Google account). Script: paste this file, set SHEET_FILE_ID, save.
 *  2. Run setup() once and approve.
 *  3. Deploy > Web app: Execute as "Me", access "Anyone". Put the /exec link in config.js.
 *  4. Project settings > Script properties:
 *       ADMIN_PIN        a PIN for Grace (log viewer, connecting Microsoft/Procore)
 *       MS_CLIENT_ID, MS_CLIENT_SECRET, MS_TENANT   from the Microsoft app registration (redirect URI = the /exec link)
 *       PROCORE_CLIENT_ID, PROCORE_CLIENT_SECRET, PROCORE_COMPANY_ID   (optional, when Procore is approved)
 *  5. Open  <exec link>?action=connect&pin=ADMIN_PIN  and sign in with the Microsoft account that owns the folders.
 */

const SHEET = 'Apps';
const SHEET_FILE_ID = ''; // ID of the 'Omar AlShawa Workspace' sheet; blank if the script is opened from the sheet itself
function book_() { return SHEET_FILE_ID ? SpreadsheetApp.openById(SHEET_FILE_ID) : SpreadsheetApp.getActive(); }
const HEAD = ['id', 'name', 'cat', 'url', 'desc', 'pinned', 'updated', 'data'];
const P = () => PropertiesService.getScriptProperties();
const prop = k => P().getProperty(k) || '';

function setup() {
  const ss = book_();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET);
  logSheet_(); inbox_();
  if (sh.getLastRow() > 1) return; // already set up – never overwrite
  const now = Date.now();
  const rows = [
    ['ketexec', 'Keturah Executive Dashboard', 'Keturah Reserve', 'https://keturah-executive-dashboard.onrender.com/', 'Approvals, decisions and project status. Opens with your private link.', true, now, ''],
    ['ketkpi', 'Keturah KPI Dashboard', 'Keturah Reserve', 'https://aihub08famrepo.github.io/keturah-kpi/', 'Correspondence and submittal KPIs from iConnect.', true, now, ''],
    ['ketrepo', 'Keturah Repository', 'Keturah Reserve', 'https://aihub08famrepo.github.io/keturah-home/', 'Drawings, correspondence, transmittals and approvals.', false, now, ''],
    ['ketstake', 'Keturah Stakeholders', 'Keturah Reserve', 'https://aihub08famrepo.github.io/keturah-stakeholders/', 'Client, consultant and engineer contacts.', false, now, ''],
    ['proposals', 'Client Proposal Dashboard', 'fäm Systems', 'https://claude.ai/artifact/38GNmFMFynjLJjL6Pyr9kn', 'The 7 service proposals with time frames and fees.', true, now, ''],
    ['famcrm', 'fam CRM', 'fäm Systems', 'https://fam-crm.com', '', false, now, ''],
    ['crmpay', 'CRM payment approvals', 'fäm Systems', 'https://fam-crm.com', '', false, now, ''],
    ['procore', 'Procore', 'Project Tools', 'https://app.procore.com', 'Submittals, commitments, change orders and project folders.', true, now, ''],
    ['iconnect', 'iconnect', 'Project Tools', 'https://iconnect.mag.ae', 'MAG project management system.', false, now, ''],
    ['docusign', 'Docusign', 'Project Tools', 'https://account.docusign.com', 'Documents for signature.', false, now, '']
  ];
  sh.clear();
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
  sh.getRange(2, 1, rows.length, HEAD.length).setValues(rows);
  sh.setFrozenRows(1);
}

// ---------------- activity log ----------------
const LOG = 'Activity Log';
const LOG_HEAD = ['Date & time (Dubai)', 'Section', 'Action', 'Detail', 'Result', 'Device', 'Session', 'App', 'Page', 'Received'];
function logSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(LOG);
  if (!sh) {
    sh = ss.insertSheet(LOG);
    sh.getRange(1, 1, 1, LOG_HEAD.length).setValues([LOG_HEAD]).setFontWeight('bold').setBackground('#f3f3f3');
    sh.setFrozenRows(1); sh.setColumnWidth(1, 150); sh.setColumnWidth(4, 360); sh.setColumnWidth(5, 260);
  }
  return sh;
}
const dubai_ = t => Utilities.formatDate(new Date(t), 'Asia/Dubai', 'yyyy-MM-dd HH:mm:ss');
function writeLog_(events) {
  const now = dubai_(Date.now());
  const rows = (events || []).slice(0, 100).map(e => [
    dubai_(Number(e.t) || Date.now()), String(e.section || '').slice(0, 40), String(e.action || '').slice(0, 60),
    String(e.detail || '').slice(0, 500), String(e.result || '').slice(0, 300), String(e.device || '').slice(0, 60),
    String(e.session || '').slice(0, 12), String(e.app || '').slice(0, 60), String(e.page || '').slice(0, 80), now
  ].map(v => /^[=+\-@]/.test(v) ? "'" + v : v)); // never let a logged text act as a formula
  if (!rows.length) return;
  const sh = logSheet_();
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, LOG_HEAD.length).setValues(rows);
}
function readLog_(max) {
  const sh = logSheet_(), n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const take = Math.min(n, max || 5000);
  return sh.getRange(sh.getLastRow() - take + 1, 1, take, LOG_HEAD.length).getDisplayValues();
}

// ---------------- apps ----------------
function sheet_() { const sh = book_().getSheetByName(SHEET); if (!sh) throw new Error('Run setup() first'); return sh; }
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function readAll_() {
  const v = sheet_().getDataRange().getValues();
  const head = v.shift();
  return v.filter(r => r[0] !== '').map(r => {
    const o = {};
    head.forEach((h, i) => o[h] = r[i]);
    o.pinned = o.pinned === true || String(o.pinned).toUpperCase() === 'TRUE';
    o.updated = Number(o.updated) || 0;
    o.data = String(o.data || '');
    return o;
  });
}
const isMsLink_ = u => /^https:\/\/([a-z0-9-]+\.)*(sharepoint\.com|onedrive\.live\.com|1drv\.ms)\//i.test(String(u || ''));
const isSheetLink_ = u => /^https:\/\/docs\.google\.com\/spreadsheets\//i.test(String(u || ''));
const folderApps_ = () => readAll_().filter(a => isMsLink_(a.data) || isMsLink_(a.url));
const appById_ = id => readAll_().find(a => a.id === id);
const checkPin_ = p => !!prop('ADMIN_PIN') && String(p || '') === prop('ADMIN_PIN');

// ---------------- Microsoft (Grace's OneDrive, connected once) ----------------
const MS_SCOPE = 'offline_access User.Read Files.Read.All Sites.Read.All';
const msTenant_ = () => prop('MS_TENANT') || 'organizations';
const execUrl_ = () => ScriptApp.getService().getUrl();
function msConnected_() { return !!prop('MS_REFRESH') && !!prop('MS_CLIENT_ID'); }
function msToken_() {
  const c = CacheService.getScriptCache(), hit = c.get('ms_at');
  if (hit) return hit;
  if (!msConnected_()) throw new Error('Microsoft is not connected yet');
  const r = UrlFetchApp.fetch('https://login.microsoftonline.com/' + msTenant_() + '/oauth2/v2.0/token', { method: 'post', muteHttpExceptions: true,
    payload: { client_id: prop('MS_CLIENT_ID'), client_secret: prop('MS_CLIENT_SECRET'), grant_type: 'refresh_token', refresh_token: prop('MS_REFRESH'), scope: MS_SCOPE } });
  const j = JSON.parse(r.getContentText());
  if (!j.access_token) throw new Error('Microsoft connection expired – reconnect with ?action=connect');
  if (j.refresh_token) P().setProperty('MS_REFRESH', j.refresh_token);
  c.put('ms_at', j.access_token, Math.min(3000, (j.expires_in || 3600) - 300));
  return j.access_token;
}
function graph_(path, opt) {
  const r = UrlFetchApp.fetch('https://graph.microsoft.com/v1.0' + path, Object.assign({ muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + msToken_() } }, opt || {}));
  const code = r.getResponseCode();
  if (code >= 400) throw new Error('Microsoft answered ' + code);
  return opt && opt.raw ? r : JSON.parse(r.getContentText() || '{}');
}
const shareId_ = u => 'u!' + Utilities.base64EncodeWebSafe(u).replace(/=+$/, '');
// a folder link -> {drive, id, name, path}; cached for 6 hours
function resolve_(url) {
  const c = CacheService.getScriptCache(), k = 'r_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, url));
  const hit = c.get(k); if (hit) return JSON.parse(hit);
  const it = graph_('/shares/' + shareId_(url) + '/driveItem?$select=id,name,parentReference,folder,webUrl');
  const o = { drive: it.parentReference.driveId, id: it.id, name: it.name, path: (it.parentReference.path || '') + '/' + it.name, web: it.webUrl, folder: !!it.folder };
  c.put(k, JSON.stringify(o), 21600);
  return o;
}
const rootOf_ = a => resolve_(isMsLink_(a.data) ? a.data : a.url);
// only items inside one of his folders can be read
function allowed_(drive, item) {
  const it = graph_('/drives/' + drive + '/items/' + item + '?$select=id,name,parentReference,file,folder,size,lastModifiedDateTime,webUrl');
  const p = (it.parentReference.path || '') + '/' + it.name;
  for (const a of folderApps_()) {
    let r; try { r = rootOf_(a); } catch (e) { continue; }
    if (r.drive === drive && (r.id === item || p.indexOf(r.path + '/') === 0)) return it;
  }
  throw new Error('That file is not in your folders');
}
const row_ = x => ({ id: x.id, drive: x.parentReference && x.parentReference.driveId, name: x.name, folder: !!x.folder, count: x.folder ? x.folder.childCount : null,
  size: x.size || 0, modified: x.lastModifiedDateTime || '', by: (x.lastModifiedBy && x.lastModifiedBy.user && x.lastModifiedBy.user.displayName) || '', ext: (x.name.match(/\.(\w+)$/) || [])[1] || '' });
function listFolder_(appId, drive, item) {
  const a = appById_(appId); if (!a) throw new Error('Folder not found');
  const r = rootOf_(a);
  const d = drive || r.drive, i = item || r.id;
  const here = item ? allowed_(d, i) : null;
  const kids = graph_('/drives/' + d + '/items/' + i + '/children?$top=500&$select=id,name,folder,file,size,lastModifiedDateTime,lastModifiedBy,parentReference').value || [];
  const crumbs = [{ name: a.name, drive: r.drive, id: r.id }];
  if (here) { // breadcrumb from the folder root down to here
    const rel = ((here.parentReference.path || '') + '/' + here.name).slice(r.path.length).split('/').filter(Boolean);
    rel.forEach((nm, k) => crumbs.push({ name: nm, drive: d, id: k === rel.length - 1 ? i : '' }));
  }
  return { folder: a.name, crumbs, items: kids.map(row_).sort((x, y) => (y.folder - x.folder) || x.name.localeCompare(y.name)) };
}
function search_(q, type) {
  const out = [];
  for (const a of folderApps_()) {
    let r; try { r = rootOf_(a); } catch (e) { continue; }
    let res = [];
    try { res = graph_('/drives/' + r.drive + '/items/' + r.id + "/search(q='" + encodeURIComponent(String(q).replace(/'/g, "''")) + "')?$top=25&$select=id,name,folder,file,size,lastModifiedDateTime,lastModifiedBy,parentReference").value || []; } catch (e) {}
    res.filter(x => !x.folder && (!type || new RegExp('\\.' + type + 'x?$', 'i').test(x.name))).forEach(x => { const o = row_(x); o.where = a.name; o.app = a.id; out.push(o); });
  }
  return out.sort((x, y) => String(y.modified).localeCompare(String(x.modified))).slice(0, 20);
}
// open (viewer link), download (direct link), pdf or raw (bytes as base64, up to ~20 MB)
function file_(drive, item, how) {
  const it = allowed_(drive, item);
  if (how === 'pdf' || how === 'raw') {
    if ((it.size || 0) > 20e6) throw new Error('The file is too big to send here – use Open');
    const r = graph_('/drives/' + drive + '/items/' + item + '/content' + (how === 'pdf' ? '?format=pdf' : ''), { raw: true });
    return { name: how === 'pdf' ? it.name.replace(/\.\w+$/, '') + '.pdf' : it.name, base64: Utilities.base64Encode(r.getBlob().getBytes()), type: how === 'pdf' ? 'application/pdf' : r.getBlob().getContentType() };
  }
  if (how === 'download') {
    const d = graph_('/drives/' + drive + '/items/' + item + '?$select=@microsoft.graph.downloadUrl,name');
    return { name: it.name, url: d['@microsoft.graph.downloadUrl'] };
  }
  try { // a viewer page that needs no login, valid for a while
    const p = graph_('/drives/' + drive + '/items/' + item + '/preview', { method: 'post', contentType: 'application/json', payload: '{}' });
    if (p.getUrl) return { name: it.name, url: p.getUrl };
  } catch (e) {}
  const d = graph_('/drives/' + drive + '/items/' + item + '?$select=@microsoft.graph.downloadUrl');
  return { name: it.name, url: d['@microsoft.graph.downloadUrl'] };
}
// files changed since a time, in his folders (top level and one level down)
function changes_(since) {
  const out = [];
  for (const a of folderApps_()) {
    let r; try { r = rootOf_(a); } catch (e) { continue; }
    let kids = []; try { kids = graph_('/drives/' + r.drive + '/items/' + r.id + '/children?$top=200&$select=id,name,folder,file,size,lastModifiedDateTime,lastModifiedBy,parentReference').value || []; } catch (e) {}
    const subs = kids.filter(k => k.folder && Date.parse(k.lastModifiedDateTime) > since).slice(0, 8);
    subs.forEach(s => { try { kids = kids.concat(graph_('/drives/' + r.drive + '/items/' + s.id + '/children?$top=100&$select=id,name,folder,file,size,lastModifiedDateTime,lastModifiedBy,parentReference').value || []); } catch (e) {} });
    kids.filter(k => !k.folder && Date.parse(k.lastModifiedDateTime) > since).forEach(k => { const o = row_(k); o.where = a.name; out.push(o); });
  }
  return out.sort((x, y) => String(y.modified).localeCompare(String(x.modified))).slice(0, 15);
}
function connectPage_(pin) {
  if (!checkPin_(pin)) return HtmlService.createHtmlOutput('<p style="font:15px system-ui">Wrong or missing PIN.</p>');
  if (!prop('MS_CLIENT_ID')) return HtmlService.createHtmlOutput('<p style="font:15px system-ui">Add MS_CLIENT_ID, MS_CLIENT_SECRET (and MS_TENANT) in Script properties first.</p>');
  const state = Utilities.getUuid(); CacheService.getScriptCache().put('ms_state', state, 900);
  const u = 'https://login.microsoftonline.com/' + msTenant_() + '/oauth2/v2.0/authorize?client_id=' + encodeURIComponent(prop('MS_CLIENT_ID')) + '&response_type=code&redirect_uri=' + encodeURIComponent(execUrl_()) + '&response_mode=query&prompt=select_account&scope=' + encodeURIComponent(MS_SCOPE) + '&state=ms.' + state;
  return HtmlService.createHtmlOutput('<div style="font:15px system-ui;padding:30px"><h2>Connect Mr. Omar\'s document folders</h2><p>Sign in with the Microsoft account that owns the OneDrive folders. Mr. Omar will then open them with no login.</p><p><a target="_top" href="' + u + '" style="background:#111;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">Sign in with Microsoft</a></p></div>');
}
function callback_(p) {
  const state = String(p.state || ''), cache = CacheService.getScriptCache();
  if (state.indexOf('ms.') === 0) {
    if (state.slice(3) !== cache.get('ms_state')) return HtmlService.createHtmlOutput('This sign-in link expired. Start again from ?action=connect.');
    const r = UrlFetchApp.fetch('https://login.microsoftonline.com/' + msTenant_() + '/oauth2/v2.0/token', { method: 'post', muteHttpExceptions: true,
      payload: { client_id: prop('MS_CLIENT_ID'), client_secret: prop('MS_CLIENT_SECRET'), grant_type: 'authorization_code', code: p.code, redirect_uri: execUrl_(), scope: MS_SCOPE } });
    const j = JSON.parse(r.getContentText());
    if (!j.refresh_token) return HtmlService.createHtmlOutput('Microsoft did not connect: ' + (j.error_description || j.error || 'unknown error'));
    P().setProperty('MS_REFRESH', j.refresh_token); cache.remove('ms_at');
    writeLog_([{ t: Date.now(), section: 'Setup', action: 'Microsoft connected', device: 'server' }]);
    return HtmlService.createHtmlOutput('<div style="font:15px system-ui;padding:30px"><h2>Connected ✓</h2><p>Mr. Omar\'s document folders now open with no login. You can close this page.</p></div>');
  }
  if (state.indexOf('pc.') === 0) return procoreCallback_(p, state.slice(3));
  return HtmlService.createHtmlOutput('Unknown sign-in.');
}


// ---------------- file index from Power Automate (no Microsoft sign-in needed) ----------------
// A Power Automate flow (under Grace's account) lists the files in her folders every hour and adds rows here:
// run | folder | part | data (JSON list of {n: name, p: folder path, l: link, m: modified, f: is folder})
const INBOX = 'Files Inbox', INBOX_HEAD = ['run', 'folder', 'part', 'data'];
function inbox_() { const ss = book_(); let sh = ss.getSheetByName(INBOX); if (!sh) { sh = ss.insertSheet(INBOX); sh.getRange(1, 1, 1, 4).setValues([INBOX_HEAD]).setFontWeight('bold'); sh.setFrozenRows(1); } return sh; }
function setupIndex() { inbox_(); }
const relOf_ = p => decodeURIComponent(String(p || '')).replace(/\\/g, '/').replace(/^.*?\/?Documents\//i, '').replace(/^\/+|\/+$/g, '');
function rootRel_(a) { const u = isMsLink_(a.data) ? a.data : a.url; let id = ''; try { id = (u.match(/[?&]id=([^&]+)/) || [])[1] || ''; } catch (e) {} const path = decodeURIComponent(id || u.replace(/^https:\/\/[^/]+/, '')); const who = ownerOf_(path); return (who ? '@' + who + '/' : '') + relOf_(path); }
// whose OneDrive a link is in: '' for Grace's, else the personal-site id (e.g. omar_x_faminteriors_ae)
function ownerOf_(s) { const m = String(s || '').match(/\/personal\/([^/?#]+)/i); return m && m[1].toLowerCase() !== OD_ME_ ? m[1].toLowerCase() : ''; }
function index_() {
  const sh = inbox_(), n = sh.getLastRow() - 1; if (n < 1) return [];
  const v = sh.getRange(2, 1, n, 4).getValues();
  const latest = {}; v.forEach(r => { const f = String(r[1]); if (!latest[f] || String(r[0]) > latest[f]) latest[f] = String(r[0]); });
  const out = [], seen = {}; let stale = 0;
  v.forEach((r, i) => {
    if (String(r[0]) !== latest[String(r[1])]) { if (i === stale) stale++; return; }
    let list = []; try { list = JSON.parse(r[3]); } catch (e) {}
    list.forEach(x => { const rel = relOf_(x.p), name = String(x.n || ''); const key = rel + '/' + name; if (!name || seen[key]) return; seen[key] = 1;
      out.push({ name, rel, url: String(x.l || ''), modified: x.m ? new Date(x.m).toISOString() : '', folder: x.f === true || String(x.f).toLowerCase() === 'true' }); });
  });
  if (stale > 0) { try { sh.deleteRows(2, stale); } catch (e) {} } // old runs at the top are cleared
  return out;
}
// the list inside one flow email: in the text between IDXSTART/IDXEND (base64), or as an attached .json file (big folders)
function mailList_(m) {
  const rx = /IDXSTART([A-Za-z0-9+\/=]+?)(?:IDXEND|$)/;
  const mm = m.getPlainBody().replace(/\s+/g, '').match(rx) || htmlText_(m.getBody()).match(rx);
  if (mm) return JSON.parse(Utilities.newBlob(Utilities.base64Decode(mm[1])).getDataAsString('UTF-8'));
  const att = m.getAttachments({ includeInlineImages: false }).filter(a => /\.(json|txt)$/i.test(a.getName()))[0];
  if (att) { let t = att.getDataAsString('UTF-8').trim(); if (!/^[\[{]/.test(t)) t = Utilities.newBlob(Utilities.base64Decode(t)).getDataAsString('UTF-8'); return JSON.parse(t); }
  throw new Error('no list');
}
// The flow emails the list (base64 JSON between IDXSTART and IDXEND) to this account; this reads it into Files Inbox.
function pullIndexMail() {
  const threads = GmailApp.search('subject:"OMAR-WS-INDEX" newer_than:7d', 0, 50);
  const latest = {}, site = {}, name = {}, tests = [];
  threads.forEach(t => t.getMessages().forEach(m => {
    // Grace's flow: 'OMAR-WS-INDEX|/Marketing'. Mr. Omar's own flow adds his site: 'OMAR-WS-INDEX|/Projects|https://…/personal/omar_…'
    const parts = m.getSubject().split('|'), fname = (parts[1] || '').trim().replace(/^\/+/, ''); if (!fname) return;
    const st = (parts[2] || '').trim().replace(/\/+$/, ''), who = ownerOf_(st), folder = (who ? '@' + who + '/' : '') + fname;
    if (fname === 'Forms') return;
    if (st && !who) { tests.push([fname, m]); return; } // Mr. Omar's flow run from Grace's own account = a test: count it, don't add her other folders
    if (!latest[folder] || m.getDate() > latest[folder].getDate()) { latest[folder] = m; site[folder] = who ? st + '/' : ''; name[folder] = fname; }
  }));
  const sh = inbox_(), rows = [];
  Object.keys(latest).forEach(folder => {
    let list = []; try { list = mailList_(latest[folder]); } catch (e) { return; }
    if (list && !Array.isArray(list)) list = flatTree_(list, name[folder], site[folder]); // the full folder tree (every level) from the SharePoint request
    const run = latest[folder].getDate().toISOString();
    let part = [], size = 2, n = 1; // keep each cell under the 50,000-character limit
    list.forEach(x => { const j = JSON.stringify(x); if (size + j.length + 1 > 45000 && part.length) { rows.push([run, folder, n++, '[' + part.join(',') + ']']); part = []; size = 2; } part.push(j); size += j.length + 1; });
    if (part.length) rows.push([run, folder, n, '[' + part.join(',') + ']']);
  });
  if (tests.length) { const seen = {}; const info = tests.filter(t => !seen[t[0]] && (seen[t[0]] = 1)).map(([f, m]) => {
      try { return f + ': ' + flatTree_(mailList_(m), f, '').length + ' items'; } catch (e) { return f + ': ' + e.message; } });
    writeLog_([{ t: Date.now(), section: 'Register', action: 'Test run of Mr. Omar flow (from Grace account, not added)', detail: info.join(' · ').slice(0, 45000), device: 'server' }]); }
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, 4).setValues(rows);
  threads.forEach(t => t.moveToTrash()); // keep the mailbox clean
  if (rows.length) index_(); // clears older runs
  const counts = Object.keys(latest).map(f => { const r = rows.filter(x => x[1] === f); const n = r.reduce((a, x) => a + JSON.parse(x[3]).length, 0); return f + ': ' + n + ' items'; });
  writeLog_([{ t: Date.now(), section: 'Register', action: rows.length ? 'Files register refreshed' : 'Register checked, no new list', detail: counts.join(' · '), device: 'server' }]);
  return rows.length;
}
// the email's HTML as plain text: no tags, entities decoded, no spaces or line breaks
function htmlText_(h) {
  return String(h || '').replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/[\s\u200b\u00ad]+/g, '');
}
// the flow sends one folder as a tree (Files + Folders, up to 12 levels); turn it into the register's list
const OD_SITE_ = 'https://famdevelopmentscom-my.sharepoint.com/personal/ladygrace_m_faminteriors_ae/', OD_ME_ = 'ladygrace_m_faminteriors_ae';
function flatTree_(tree, folder, siteUrl) {
  const base = siteUrl || OD_SITE_, who = ownerOf_(base), pre = who ? '@' + who + '/' : '';
  const out = [], enc = p => p.split('/').map(encodeURIComponent).join('/');
  const arr = v => !v ? [] : Array.isArray(v) ? v : (v.results || []); // plain or 'verbose' SharePoint JSON
  if (tree && tree.d) tree = tree.d;
  const walk = (node, rel) => {
    arr(node.Files).forEach(f => out.push({ n: f.Name, p: 'Documents/' + pre + rel + '/', l: base + enc('Documents/' + rel + '/' + f.Name), m: f.TimeLastModified || '', f: false }));
    arr(node.Folders).forEach(d => { if (d.Name === 'Forms') return; out.push({ n: d.Name, p: 'Documents/' + pre + rel + '/', l: base + enc('Documents/' + rel + '/' + d.Name), m: '', f: true }); walk(d, rel + '/' + d.Name); });
  };
  walk(tree, folder);
  return out;
}
function setupMailTrigger() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'pullIndexMail').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('pullIndexMail').timeBased().everyHours(1).create();
  return pullIndexMail();
}
const indexOn_ = () => { const sh = book_().getSheetByName(INBOX); return !!sh && sh.getLastRow() > 1; };
function idxRow_(x, app) { return { id: x.folder ? (x.rel ? x.rel + '/' : '') + x.name : x.url, drive: 'idx', name: x.name, folder: x.folder, count: null, size: 0, modified: x.modified, by: '', ext: (x.name.match(/\.(\w+)$/) || [])[1] || '', url: x.folder ? '' : x.url, where: app ? app.name : '', app: app ? app.id : '' }; }
function idxApps_() { return folderApps_().map(a => ({ a, root: rootRel_(a) })).filter(x => x.root); }
const under_ = (rel, root) => rel === root || rel.indexOf(root + '/') === 0;
function idxList_(appId, relPath) {
  const a = appById_(appId); if (!a) throw new Error('Folder not found');
  const root = rootRel_(a), here = relPath ? relOf_(relPath) : root;
  if (!under_(here, root)) throw new Error('That folder is not in your folders');
  const all = index_().filter(x => under_(x.rel, root));
  const items = all.filter(x => x.rel === here).map(x => idxRow_(x, a));
  // folders implied by deeper paths
  const have = {}; items.filter(i => i.folder).forEach(i => have[i.name] = 1);
  all.forEach(x => { if (x.rel.indexOf(here + '/') === 0) { const nm = x.rel.slice(here.length + 1).split('/')[0]; if (nm && !have[nm]) { have[nm] = 1; items.push({ id: here + '/' + nm, drive: 'idx', name: nm, folder: true, count: null, size: 0, modified: '', by: '', ext: '', url: '', where: a.name, app: a.id }); } } });
  items.forEach(i => { if (i.folder) { const p = here + '/' + i.name; i.count = all.filter(x => x.rel === p).length; i.id = p; } });
  const crumbs = [{ name: a.name, drive: 'idx', id: '' }];
  here.slice(root.length).split('/').filter(Boolean).forEach((nm, k, arr) => crumbs.push({ name: nm, drive: 'idx', id: root + '/' + arr.slice(0, k + 1).join('/') }));
  return { folder: a.name, crumbs, items: items.sort((x, y) => (y.folder - x.folder) || x.name.localeCompare(y.name)) };
}
function idxSearch_(q, type, limit) {
  q = String(q).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\bfarm (holding|interior|pmc|contracting|development)/gi, 'fam $1');
  // "in the marketing folder", "from projects": search only that folder card
  let only = null; const fm = q.match(/\b(?:in|from|inside|under)\s+(?:the\s+|my\s+)?(marketing|projects?)(?:\s+folder)?\b|\b(marketing|projects?)\s+folder\b/i);
  if (fm) { only = (fm[1] || fm[2]).toLowerCase().replace(/s$/, ''); q = q.replace(fm[0], ' '); }
  let r0 = idxSearchMain_(q, type, only ? 300 : limit);
  if (only) r0 = r0.filter(x => String(x.where || '').toLowerCase().indexOf(only) >= 0);
  return brandFilter_(q, r0).slice(0, limit || 20);
}
// words he says that are, in order, part of a file name ("visual direction", "investment teaser")
function exactName_(q, type, limit) {
  const words = String(q).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)
    .filter(w => w && !/^(i|need|want|the|a|an|of|for|me|give|send|show|find|get|please|can|you|my|our|file|files|document|documents|pdf|word|png|jpg|in|from|check|open|hello|hi)$/.test(w));
  if (words.length < 2) return [];
  const phrase = words.join(' '), roots = idxApps_(), out = [];
  index_().forEach(x => {
    if (x.folder) return; const r = roots.find(o => under_(x.rel, o.root)); if (!r) return;
    const nm = x.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ');
    if (type && !new RegExp('\\.' + type + 'x?$', 'i').test(x.name)) return;
    if ((' ' + nm + ' ').indexOf(' ' + phrase + ' ') >= 0) { const row = idxRow_(x, r.a); row.score = 9; out.push(row); }
  });
  return out.sort((a, b) => String(b.modified).localeCompare(String(a.modified))).slice(0, limit || 20);
}
// the fäm companies: asking for one company's logo/letterhead must not bring the others (Nordic, Holding, PMC...)
const BRANDS_ = { interior: /interior/, holding: /holding/, pmc: /\bpmc\b/, contracting: /contracting/, development: /development/, mep: /\bmep\b/, nordic: /nordic/, techlab: /tech ?lab/ };
function brandFilter_(q, rows) {
  const t = String(q).toLowerCase();
  if (!/\b(logos?|letter ?heads?|signatures?|brand\w*|templates?|stationery|profiles?|fonts?|cards?|guidelines?|colou?rs?|fam)\b/.test(t)) return rows;
  const asked = Object.keys(BRANDS_).filter(k => BRANDS_[k].test(t.replace(/tech lab/, 'techlab')) || (k === 'techlab' && /tech ?lab/.test(t)));
  if (!asked.length) return rows;
  const text = x => { let p = ''; try { p = decodeURIComponent(String(x.url || x.id || '')).replace(/^.*?\/Documents\//, '').split('/').slice(-3).join(' '); } catch (e) {} return (x.name + ' ' + p).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  const others = Object.keys(BRANDS_).filter(k => asked.indexOf(k) < 0 && k !== 'interior');
  const keep = rows.filter(x => { const s = text(x); return asked.every(k => BRANDS_[k].test(s)) && !others.some(k => BRANDS_[k].test(s)); });
  return keep.length ? keep : rows;
}
function idxSearchMain_(q, type, limit) {
  const exact = exactName_(q, type, limit); if (exact.length) return exact;
  q = String(q).replace(/\b(villa|v)\s*(\d{1,3})((?:\s+\d{1,2})+)\b/gi, (m, w, d, r) => w + ' ' + d + r.replace(/\s+/g, ''));
  let r = idxSearch1_(q, type, limit, false);
  if (!r.length) r = idxSearch1_(q, type, limit, true); // nothing with every word: keep only the villa/project number and the kind of file
  if (!r.length && /\b(ground|gf|first|ff|upper|basement|bf|lower|roof|rooftop|terrace)\b/i.test(q)) r = idxSearch1_(q.replace(/\b(ground|gf|first|ff|upper|basement|bf|lower|roof|rooftop|terrace)( floor)?\b/gi, ' '), type, limit, true); // no file for that one floor: the plan that covers all floors
  return r;
}
// everyday words -> the words used in the folder and file names (Interior Renders, Architectural Renders, Floor Plan, GF/FF/BF...)
const CONCEPTS_ = [
  [/^(interior|interiors|inside|indoor|internal|inner)$/, ['interior']],
  [/^(architect|architectural|architecture|archi|arch|exterior|external|outside|outdoor|facade|elevation|elevations|massing|landscape)$/, ['architect', 'exterior', 'external', 'facade', 'elevation', 'landscape']],
  [/^(plan|layout|drawing|dwg|floorplan|blueprint|furniture)$/, ['plan', 'layout', 'drawing', 'dwg']],
  [/^(ground|gf)$/, ['ground floor', 'gf']], [/^(first|ff|upper)$/, ['first floor', 'ff']], [/^(basement|bf|lower)$/, ['basement', 'bf']], [/^(roof|rooftop|terrace)$/, ['roof']],
  [/^(material|finish|finishe|moodboard|mood|sample|legend|spec|specification|marmarino|plaster|fabric|tile|stone|marble)$/, ['material', 'finish', 'legend', 'moodboard', 'marmarino']],
  [/^(brochure|presentation|booklet|portfolio|combined|compiled|full|teaser|deck|profile)$/, ['combined', 'brochure', 'presentation', 'teaser', 'portfolio', 'profile']],
  [/^(marketing|advert|advertising)$/, ['marketing']],
  // Marketing folder (Diana, Skye): logos, letterheads, email signature, brand guideline, fonts, social media, websites, printed, fences
  [/^(logo|logos|emblem|icon|icons)$/, ['logo', 'icon']],
  [/^(letterhead|letterheads|letter|stationery|stationary|template|templates)$/, ['letterhead', 'letter head', 'template', 'stationery']],
  [/^(signature|signatures)$/, ['signature']],
  [/^(brand|branding|guideline|guidelines|identity)$/, ['brand', 'guideline', 'visual direction']],
  [/^(font|fonts|typeface|typography)$/, ['font']],
  [/^(social|instagram|insta|post|posts|story|stories|facebook|tiktok)$/, ['social media', 'instagram', 'post']],
  [/^(linkedin)$/, ['linkedin']],
  [/^(website|websites|web|webpage)$/, ['website']],
  [/^(signage|signboard|sign|signs|hoarding)$/, ['signage', 'sign', 'hoarding']],
  [/^(banner|banners)$/, ['banner', 'printed', 'hoarding']],
  [/^(printed|print|printing|prints)$/, ['printed', 'print']],
  [/^(fence|fences|fencing)$/, ['fence', 'fencing']],
  [/^(card|cards|businesscard)$/, ['business card', 'card']],
  [/^(crane|cranes)$/, ['crane']],
  [/^(linktree|link tree)$/, ['linktree']],
  [/^(snag|snagging|defect|punch|issue)$/, ['snag', 'defect', 'punch']],
  [/^(model|maquette|mockup)$/, ['model']],
  [/^(twin|twins)$/, ['twin', '222', '444']], // the Twin Villas are villas 222 and 444
  [/^(3d|cgi|visual|visualisation|visualization|rendering|rendered|perspective|view)$/, ['render']]
];
const ROOMS_ = /^(living|bedroom|master|kitchen|majlis|lobby|bathroom|toilet|dining|pool|gym|cinema|stair|staircase|entrance|hall|office|kid|guest|dressing|laundry|maid|garden)$/;
const concept_ = w => { for (const [re, alts] of CONCEPTS_) if (re.test(w)) return alts; return null; };
const hasAlt_ = (hay, a) => new RegExp('(^|[^a-z0-9])' + a.replace(/ /g, '\\W*')).test(hay);
function idxSearch1_(q, type, limit, relaxed) {
  let img = false, vid = false;
  const words = String(q).toLowerCase().replace(/floor ?plans?/g, 'plan').replace(/\b(living|dining) rooms?\b/g, '$1').split(/\s+/).filter(w => w.length > 1 || /^\d$/.test(w)).map(w => w.replace(/s$/, ''))
    .filter(w => { if (/^(photo|picture|pic|image|img|render|snap|shot|jpg|jpeg)$/.test(w)) { img = true; return false; } if (/^(video|clip|movie|footage|walkthrough|mp4)$/.test(w)) { vid = true; return false; } return !/^(of|the|me|give|send|all|every|everything|my|our|some|for|and|any|latest|new|file|document|please|hello|hi|hey|need|want|can|could|you|we|us|i|a|an|to|is|are|show|get|find|share|giving|gave|us|that|this|from|in|folder|only|just|kindly|omar|mr|nos|no|check|look|open|see|there|it|of|the|what|which)$/.test(w); })
    .filter((w, i, a) => a.indexOf(w) === i)
    .filter(w => !relaxed || /^\d+$/.test(w) || concept_(w) || ROOMS_.test(w));
  const alts = w => concept_(w) || (relaxed && ROOMS_.test(w) ? ['interior'] : null); // a room not in any name: fall back to the interior photos
  const roots = idxApps_(), out = [];
  index_().forEach(x => {
    if (x.folder) return; const r = roots.find(o => under_(x.rel, o.root)); if (!r) return;
    const hay = (x.name + ' ' + x.rel + ' ' + r.a.name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b([a-d]) ?, ?([a-d]) ?, ?([a-d]) ?, ?([a-d])\b/g, '$1$2$3$4 $1 $2 $3 $4').replace(/[_\-.]/g, ' ');
    if (type && !new RegExp('\\.' + type + 'x?$', 'i').test(x.name)) return;
    if (img && !/\.(jpe?g|png|heic|webp|gif|tiff?)$/i.test(x.name)) return;
    if (vid && !/\.(mp4|mov|m4v|avi|wmv|webm)$/i.test(x.name)) return;
    // a number must match as a whole number: 202 is not 2026, 111 or 1202
    const own = (x.name + ' ' + x.rel).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_\-.]/g, ' '); // the folder card's own name ("Projects Marketing Materials") must not count as "materials"
    const hasIn = (h, w) => (w === '222' || w === '444') ? (new RegExp('(^|\\D)' + w + '(\\D|$)').test(h) || /twin/.test(h)) : /^\d+$/.test(w) ? new RegExp('(^|\\D)' + w + '(\\D|$)').test(h) : alts(w) ? alts(w).some(a => hasAlt_(h === hay ? own : h, a)) : h.indexOf(w) >= 0;
    const has = w => hasIn(hay, w);
    if (words.length && !words.every(has)) return;
    const row = idxRow_(x, r.a), nm = x.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_\-.]/g, ' ');
    const num = words.filter(w => /^\d+$/.test(w)); row.score = (num.length && num.every(d => new RegExp('(villa|v|project|plot|unit)\\W*' + d + '(\\D|$)').test(hay)) ? 3 : 0) + (words.every(w => hasIn(nm, w)) ? 2 : 0);
    out.push(row);
  });
  if (relaxed && !words.some(w => /^\d+$/.test(w)) && !img && !vid && !words.some(w => concept_(w))) return []; // never guess without a number or a kind of file
  return out.sort((x, y) => (y.score - x.score) || String(y.modified).localeCompare(String(x.modified))).slice(0, limit || 20);
}
function idxChanges_(since) { const roots = idxApps_(); return index_().filter(x => !x.folder && Date.parse(x.modified) > since).map(x => { const r = roots.find(o => under_(x.rel, o.root)); return r ? idxRow_(x, r.a) : null; }).filter(Boolean).sort((x, y) => String(y.modified).localeCompare(String(x.modified))).slice(0, 15); }

// ---------------- look inside an app ----------------
function peek_(id) {
  const a = appById_(id); if (!a) throw new Error('App not found');
  const target = a.data || a.url;
  if (isMsLink_(target)) { const f = msConnected_() ? listFolder_(id) : idxList_(id, ''); return { kind: 'folder', name: a.name, items: f.items.slice(0, 200) }; }
  if (isSheetLink_(target)) {
    const ss = SpreadsheetApp.openByUrl(target);
    return { kind: 'sheet', name: a.name, title: ss.getName(), tabs: ss.getSheets().slice(0, 10).map(s => { const v = s.getRange(1, 1, Math.min(6, Math.max(1, s.getLastRow())), Math.min(12, Math.max(1, s.getLastColumn()))).getDisplayValues(); return { name: s.getName(), rows: Math.max(0, s.getLastRow() - 1), head: v[0], sample: v.slice(1, 6) }; }) };
  }
  if (/\.json(\?|$)/i.test(target)) { const r = UrlFetchApp.fetch(target, { muteHttpExceptions: true }); return { kind: 'json', name: a.name, data: String(r.getContentText()).slice(0, 20000) }; }
  const r = UrlFetchApp.fetch(a.url, { muteHttpExceptions: true, followRedirects: true });
  const html = String(r.getContentText()).slice(0, 400000);
  const strip = s => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const title = strip((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const heads = (html.match(/<h[1-3][^>]*>[\s\S]*?<\/h[1-3]>/gi) || []).map(strip).filter(Boolean).slice(0, 25);
  const text = strip(html).slice(0, 1500);
  const login = /sign in|log in|login|password|authenticate/i.test(title + ' ' + text.slice(0, 400)) && heads.length < 4;
  const meta = (html.match(/<meta[^>]+name=["']fam-data["'][^>]*content=["']([^"']+)/i) || [])[1] || '';
  return { kind: 'page', name: a.name, code: r.getResponseCode(), title, heads, text, login, tables: (html.match(/<table/gi) || []).length, data: meta };
}

// ---------------- recent documents and morning brief ----------------
function recent_() {
  const rows = readLog_(3000).reverse(), seen = {}, out = [];
  for (const r of rows) {
    if (!/Opened document|Downloaded/.test(r[2])) continue;
    const k = r[3]; if (!k || seen[k]) continue; seen[k] = 1;
    out.push({ name: r[3], ref: r[4], when: r[0] });
    if (out.length >= 10) break;
  }
  return out;
}
function brief_(since) {
  const log = readLog_(3000).reverse();
  const prog = log.find(r => r[2] === 'Programme checked');
  const unanswered = log.filter(r => r[2] === 'Not understood').length;
  let files = [], ms = msConnected_() || indexOn_();
  if (msConnected_()) { try { files = changes_(since || Date.now() - 864e5 * 3); } catch (e) { ms = false; } }
  else if (ms) files = idxChanges_(since || Date.now() - 864e5 * 3);
  const apps = readAll_().filter(a => a.updated > (since || 0));
  return { files, ms, prog: prog ? { name: prog[3], result: prog[4], when: prog[0] } : null, newApps: apps.map(a => a.name), unanswered };
}

// ---------------- Procore (switched on when the account owner approves) ----------------
const procoreOn_ = () => !!prop('PROCORE_REFRESH') && !!prop('PROCORE_CLIENT_ID');
function procoreToken_() {
  const c = CacheService.getScriptCache(), hit = c.get('pc_at'); if (hit) return hit;
  const r = UrlFetchApp.fetch('https://login.procore.com/oauth/token', { method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'refresh_token', client_id: prop('PROCORE_CLIENT_ID'), client_secret: prop('PROCORE_CLIENT_SECRET'), refresh_token: prop('PROCORE_REFRESH'), redirect_uri: execUrl_() } });
  const j = JSON.parse(r.getContentText());
  if (!j.access_token) throw new Error('Procore connection expired');
  if (j.refresh_token) P().setProperty('PROCORE_REFRESH', j.refresh_token);
  c.put('pc_at', j.access_token, 5000); return j.access_token;
}
function procore_(what, project) {
  if (!procoreOn_()) return { ok: true, connected: false };
  const get = p => JSON.parse(UrlFetchApp.fetch('https://api.procore.com/rest/v1.0' + p, { headers: { Authorization: 'Bearer ' + procoreToken_(), 'Procore-Company-Id': prop('PROCORE_COMPANY_ID') } }).getContentText());
  const projects = get('/projects?company_id=' + prop('PROCORE_COMPANY_ID'));
  if (what === 'projects') return { ok: true, connected: true, projects: projects.map(p => ({ id: p.id, name: p.name })) };
  const p = projects.find(x => String(x.name).toLowerCase().indexOf(String(project || '').toLowerCase()) >= 0) || projects[0];
  if (!p) return { ok: true, connected: true, items: [] };
  const list = what === 'submittals' ? get('/projects/' + p.id + '/submittals?per_page=50') : get('/projects/' + p.id + '/rfis?per_page=50');
  return { ok: true, connected: true, project: { id: p.id, name: p.name }, items: list.map(x => ({ id: x.id, number: x.number || x.formatted_number || '', title: x.title || x.subject || '', status: (x.status && (x.status.name || x.status)) || '', due: x.due_date || '' })) };
}
function procoreConnect_(pin) {
  if (!checkPin_(pin) || !prop('PROCORE_CLIENT_ID')) return HtmlService.createHtmlOutput('PIN or Procore keys missing.');
  const state = Utilities.getUuid(); CacheService.getScriptCache().put('pc_state', state, 900);
  const u = 'https://login.procore.com/oauth/authorize?response_type=code&client_id=' + encodeURIComponent(prop('PROCORE_CLIENT_ID')) + '&redirect_uri=' + encodeURIComponent(execUrl_()) + '&state=pc.' + state;
  return HtmlService.createHtmlOutput('<p style="font:15px system-ui;padding:30px"><a target="_top" href="' + u + '">Sign in with Procore</a></p>');
}
function procoreCallback_(p, state) {
  if (state !== CacheService.getScriptCache().get('pc_state')) return HtmlService.createHtmlOutput('Link expired.');
  const r = UrlFetchApp.fetch('https://login.procore.com/oauth/token', { method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'authorization_code', code: p.code, client_id: prop('PROCORE_CLIENT_ID'), client_secret: prop('PROCORE_CLIENT_SECRET'), redirect_uri: execUrl_() } });
  const j = JSON.parse(r.getContentText());
  if (!j.refresh_token) return HtmlService.createHtmlOutput('Procore did not connect.');
  P().setProperty('PROCORE_REFRESH', j.refresh_token);
  return HtmlService.createHtmlOutput('<p style="font:15px system-ui;padding:30px">Procore connected ✓</p>');
}

// ---------------- web app ----------------
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.code && p.state) return callback_(p);
    switch (p.action || '') {
      case '': return out_({ ok: true, apps: readAll_(), ms: msConnected_() || indexOn_(), docs: msConnected_() ? 'microsoft' : indexOn_() ? 'index' : '', procore: procoreOn_() });
      case 'connect': return connectPage_(p.pin);
      case 'procoreconnect': return procoreConnect_(p.pin);
      case 'folder': return out_(Object.assign({ ok: true }, msConnected_() ? listFolder_(p.app, p.drive, p.item) : idxList_(p.app, p.item)));
      case 'search': { const q = String(p.q || '').slice(0, 120), ty = String(p.type || '').replace(/\W/g, ''); return out_({ ok: true, items: msConnected_() ? search_(q, ty) : idxSearch_(q, ty, Math.min(+p.limit || 20, 300)) }); }
      case 'file': return out_(Object.assign({ ok: true }, file_(p.drive, p.item, p.how)));
      case 'peek': return out_(Object.assign({ ok: true }, peek_(p.app)));
      case 'recent': return out_({ ok: true, items: recent_() });
      case 'brief': return out_(Object.assign({ ok: true }, brief_(Number(p.since) || 0)));
      case 'procore': return out_(procore_(p.what, p.project));
      case 'log': return out_({ ok: true, head: LOG_HEAD, rows: readLog_(Number(p.max) || 5000) });
    }
    throw new Error('Unknown action');
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.action === 'log') { writeLog_(body.events); return out_({ ok: true }); }
    const sh = sheet_();
    const ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => String(r[0]));
    if (body.action === 'save') {
      const a = body.app || {};
      const url = String(a.url || ''), data = String(a.data || '');
      if (!a.id || !a.name || !a.cat || !/^https:\/\//i.test(url)) throw new Error('Missing name, category or https link');
      if (data && !/^https:\/\//i.test(data)) throw new Error('The data link must start with https://');
      const row = [String(a.id), String(a.name).slice(0, 80), String(a.cat).slice(0, 60), url, String(a.desc || '').slice(0, 160), !!a.pinned, Date.now(), data];
      const i = ids.indexOf(String(a.id));
      if (i > 0) sh.getRange(i + 1, 1, 1, row.length).setValues([row]);
      else sh.appendRow(row);
      writeLog_([{ t: Date.now(), section: 'Apps (saved on server)', action: i > 0 ? 'App changed' : 'App added', detail: row[1] + ' · ' + row[2] + ' · ' + url, device: 'server' }]);
      return out_({ ok: true });
    }
    if (body.action === 'delete') {
      const i = ids.indexOf(String(body.id));
      if (i > 0) { const nm = sh.getRange(i + 1, 2).getValue(); sh.deleteRow(i + 1); writeLog_([{ t: Date.now(), section: 'Apps (saved on server)', action: 'App removed', detail: nm, device: 'server' }]); }
      return out_({ ok: true });
    }
    throw new Error('Unknown action');
  } catch (err) {
    return out_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}
