/* fäm assistant: reads a programme of works (rows from Excel or CSV) and says whether it is delayed.
   Works with exports from Primavera P6, MS Project or a simple Excel programme. */
(function (root) {
const DAY = 864e5;
const lc = v => String(v ?? '').toLowerCase().trim();
const MON = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,sept:8,oct:9,nov:10,dec:11 };
function toDate(v) {
  if (v == null || v === '') return null;
  if (v instanceof Date) return isNaN(v) ? null : Date.UTC(v.getFullYear(), v.getMonth(), v.getDate());
  if (typeof v === 'number') { if (v > 20000 && v < 80000) return Math.round((v - 25569) * DAY); return null; }
  let s = String(v).trim().replace(/\s*[A*]$/, '').replace(/^[A-Za-z]{3},?\s+/, '');
  let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  if ((m = s.match(/^(\d{1,2})[-/. ]([A-Za-z]{3,})[-/. ,]*(\d{2,4})/))) { const mo = MON[m[2].slice(0, 4).toLowerCase()] ?? MON[m[2].slice(0, 3).toLowerCase()]; if (mo != null) return Date.UTC(+m[3] < 100 ? 2000 + +m[3] : +m[3], mo, +m[1]); }
  if ((m = s.match(/^([A-Za-z]{3,})[ -](\d{1,2}),?[ -](\d{2,4})/))) { const mo = MON[m[1].slice(0, 3).toLowerCase()]; if (mo != null) return Date.UTC(+m[3] < 100 ? 2000 + +m[3] : +m[3], mo, +m[2]); }
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) return Date.UTC(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]); // dd/mm/yyyy (UAE)
  return null;
}
const pctOf = v => { if (v == null || v === '') return null; let n = typeof v === 'number' ? v : parseFloat(String(v).replace('%', '')); if (isNaN(n)) return null; if (typeof v === 'number' && n <= 1 && !/%/.test(String(v))) n *= 100; return Math.max(0, Math.min(100, n)); };
const COLS = {
  id: /^(activity )?id$|^(task )?id$|^code$|^wbs|^ref|^no\.?$|^s\.? ?no/,
  name: /activity name|task name|^name$|description|^activity$|^task$|^item$|^works?$/,
  bs: /(baseline|planned|plan|bl\d?|original|target)[ _-]*(project )?start/,
  bf: /(baseline|planned|plan|bl\d?|original|target)[ _-]*(project )?(finish|end|completion)/,
  as: /actual[ _-]*start/, af: /actual[ _-]*(finish|end|completion)/,
  s: /^(start|early start|forecast start|start date|current start)$/,
  f: /^(finish|end|early finish|forecast finish|finish date|end date|current finish|completion)$/,
  tf: /total float|^tf$|^float$/,
  pct: /%|percent|complete|progress/,
  dur: /duration|^dur/
};
function header(rows) {
  let best = null;
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
    const r = rows[i] || []; const map = {}; let hits = 0;
    r.forEach((c, j) => { const t = lc(c); if (!t) return; for (const k in COLS) if (map[k] == null && COLS[k].test(t)) { map[k] = j; hits++; break; } });
    if ((map.name != null || map.id != null) && (map.f != null || map.bf != null || map.af != null) && (!best || hits > best.hits)) best = { i, map, hits };
  }
  return best;
}
function dataDate(rows) {
  for (const r of rows.slice(0, 40)) for (let j = 0; j < (r || []).length; j++) { if (/data date|status date|cut.?off|progress date|update date/.test(lc(r[j]))) { for (let k = j + 1; k < r.length; k++) { const d = toDate(r[k]); if (d) return d; } const m = String(r[j]).match(/(\d.*)$/); if (m && toDate(m[1])) return toDate(m[1]); } }
  return null;
}
function analyse(rows, todayUtc) {
  const h = header(rows); if (!h) return { ok: false, why: 'I could not find the programme columns (activity name and finish dates). Please send an Excel export with headings like Activity, Start, Finish, Baseline Finish and % Complete.' };
  const M = h.map, today = dataDate(rows) || todayUtc, usedDataDate = !!dataDate(rows);
  const acts = [];
  for (const r of rows.slice(h.i + 1)) {
    if (!r) continue; const name = String(r[M.name] ?? r[M.id] ?? '').trim(); if (!name) continue;
    const a = { id: M.id != null ? String(r[M.id] ?? '').trim() : '', name, bs: toDate(r[M.bs]), bf: toDate(r[M.bf]), as: toDate(r[M.as]), af: toDate(r[M.af]), s: toDate(r[M.s]), f: toDate(r[M.f]), pct: pctOf(r[M.pct]), tf: M.tf != null && String(r[M.tf]).trim() !== '' && !isNaN(parseFloat(r[M.tf])) ? parseFloat(String(r[M.tf]).replace(/[^\d.-]/g, '')) : null };
    a.actualStart = /\sA$/.test(String(r[M.s] ?? '').trim()); a.actualFinish = /\sA$/.test(String(r[M.f] ?? '').trim());
    if (a.actualFinish && !a.af) a.af = a.f; if (a.actualStart && !a.as) a.as = a.s;
    a.start = a.as || a.s || a.bs; a.finish = a.af || a.f || a.bf; a.planF = a.bf || a.f; a.planS = a.bs || a.s;
    if (!a.finish && !a.planF) continue;
    if (a.pct == null) a.pct = a.af ? 100 : (a.finish && a.finish < today && !M.pct ? 100 : 0);
    a.done = a.pct >= 100 || !!a.af;
    // delay: forecast after baseline, or overdue and not finished, or should have started and has not
    let d = 0, why = '';
    if (a.bf && a.finish && a.finish > a.bf) { d = Math.round((a.finish - a.bf) / DAY); why = 'finishes after its baseline'; }
    if (!a.done && a.finish && a.finish < today) { const o = Math.round((today - a.finish) / DAY); if (o > d) { d = o; why = 'overdue and not complete'; } }
    if (!a.done && a.pct === 0 && a.planS && a.planS < today && !a.as) { const o = Math.round((today - a.planS) / DAY); if (o > d && !(a.finish && a.finish < today)) { d = o; why = 'should have started'; } }
    if (a.tf != null && a.tf < 0 && !a.done && -a.tf > d) { d = Math.round(-a.tf); why = 'negative total float'; }
    a.delay = d; a.why = why; acts.push(a);
  }
  if (!acts.length) return { ok: false, why: 'I found the headings but no activities with dates under them.' };
  const withId = acts.filter(a => a.id).length;
  const leaf = M.id != null && withId > acts.length / 2 ? acts.filter(a => a.id) : acts;
  const late = leaf.filter(a => a.delay > 0).sort((x, y) => y.delay - x.delay);
  const dur = a => Math.max(1, ((a.planF || a.finish) - (a.planS || a.start || a.planF || a.finish)) / DAY);
  let wP = 0, wA = 0, wT = 0;
  for (const a of leaf) { const w = dur(a); wT += w; wA += w * a.pct / 100; if (a.planS && a.planF) { wP += w * Math.max(0, Math.min(1, (today - a.planS) / Math.max(DAY, a.planF - a.planS))); } else if (a.planF) wP += w * (a.planF <= today ? 1 : 0); }
  const actual = wT ? wA / wT * 100 : 0, planned = wT ? wP / wT * 100 : 0;
  const maxF = Math.max(...leaf.map(a => a.finish || 0)), maxB = Math.max(...leaf.map(a => a.bf || a.planF || 0));
  const tfs = leaf.filter(a => a.tf != null && !a.done).map(a => a.tf), minTF = tfs.length ? Math.min(...tfs) : null;
  let projDelay = maxB && maxF > maxB ? Math.round((maxF - maxB) / DAY) : 0;
  if (minTF != null && minTF < 0) projDelay = Math.max(projDelay, Math.round(-minTF));
  return { ok: true, today, usedDataDate, total: leaf.length, done: leaf.filter(a => a.done).length, inProg: leaf.filter(a => !a.done && a.pct > 0).length, notStarted: leaf.filter(a => !a.done && a.pct === 0).length, late, actual, planned, finish: maxF || null, planFinish: maxB || null, projDelay, minTF, hasBaseline: M.bf != null };
}
const dstr = t => t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—';
function summary(r, file) {
  if (!r.ok) return r.why;
  const gap = r.planned - r.actual, behind = r.late.length > 0 || r.projDelay > 0 || gap > 5;
  let s = behind ? `Yes, ${file ? file + ' shows' : 'the programme shows'} a delay. ` : `No, ${file ? file + ' looks' : 'the programme looks'} on schedule. `;
  s += `${r.late.length} of ${r.total} activities are late`;
  if (r.late.length) s += `; the most delayed is "${r.late[0].name}" by ${r.late[0].delay} days (${r.late[0].why})`;
  s += '.\n\n';
  if (r.finish) s += r.projDelay > 0 ? `Forecast finish: ${dstr(r.finish)}, against a planned ${dstr(r.planFinish)}: ${r.projDelay} days late.\n` : `Forecast finish: ${dstr(r.finish)}${r.planFinish && r.planFinish !== r.finish ? ` (planned ${dstr(r.planFinish)})` : ''}.\n`;
  s += `Progress: ${Math.round(r.actual)}% done${r.planned ? ` against ${Math.round(r.planned)}% planned by ${dstr(r.today)}` : ''}${Math.abs(gap) >= 1 ? ` (${gap > 0 ? Math.round(gap) + ' points behind' : Math.round(-gap) + ' points ahead'})` : ''}.\n`;
  if (r.minTF != null) s += r.minTF < 0 ? `Critical path: total float is ${r.minTF} days (negative float means the finish is slipping).\n` : `Critical path: lowest total float is ${r.minTF} days, so no negative float.\n`;
  s += `Activities: ${r.done} complete, ${r.inProg} in progress, ${r.notStarted} not started.`;
  if (r.usedDataDate) s += `\nMeasured at the programme's data date, ${dstr(r.today)}.`;
  if (!r.hasBaseline && r.minTF == null) s += '\nThere is no baseline or float column, so I measured against the dates shown and today.';
  return s;
}
function followUp(q, r) {
  if (!r || !r.ok) return null; const t = lc(q);
  if (/which|list|what.*(late|delay)|delayed activit|late activit|show.*(late|delay)/.test(t)) return r.late.length ? 'Late activities, most delayed first:\n' + r.late.slice(0, 10).map((a, i) => `${i + 1}. ${a.name}: ${a.delay} days (${a.why})`).join('\n') + (r.late.length > 10 ? `\n…and ${r.late.length - 10} more.` : '') : 'No activities are late.';
  if (/when.*(finish|complete|end|handover)|finish date|completion date/.test(t)) return r.finish ? `Forecast finish is ${dstr(r.finish)}${r.planFinish ? `, planned ${dstr(r.planFinish)}` : ''}${r.projDelay ? `, ${r.projDelay} days late` : ''}.` : 'The programme has no finish dates I can read.';
  if (/progress|percent|%|how far|how much.*(done|complete)/.test(t)) return `Overall progress is ${Math.round(r.actual)}%${r.planned ? `, against ${Math.round(r.planned)}% planned` : ''}.`;
  if (/how many.*(late|delay)/.test(t)) return `${r.late.length} of ${r.total} activities are late.`;
  if (/not started|haven.?t started/.test(t)) return `${r.notStarted} activities have not started.`;
  return null;
}
/* Primavera / MS Project PDF: pages of text items {str,x,y,w} -> rows (header first), read column by column */
function fromPdf(pages) {
  const KEY = /activity id|activity name|task name|^start|^finish|baseline|bl project|total float|% ?complete|original duration|remaining/i;
  let cols = null; const out = [];
  for (const items of pages) {
    const lines = [];
    for (const it of items.filter(i => i.str && i.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) {
      const L = lines.find(l => Math.abs(l.y - it.y) < 3); if (L) L.items.push(it); else lines.push({ y: it.y, items: [it] });
    }
    lines.forEach(l => l.items.sort((a, b) => a.x - b.x));
    // header: the line with most programme keywords, plus the lines just above/below it (two-line headings)
    let hi = -1, hits = 0;
    lines.forEach((l, i) => { const n = l.items.filter(t => KEY.test(t.str.trim())).length + (l.items.some(t => /activity|task/i.test(t.str)) ? 1 : 0); if (n > hits) { hits = n; hi = i; } });
    if (hi >= 0 && hits >= 2) {
      const band = lines.filter(l => Math.abs(l.y - lines[hi].y) <= 14);
      const heads = lines[hi].items.map(t => ({ name: t.str.trim(), x0: t.x, x1: t.x + (t.w || t.str.length * 4) }));
      for (const l of band) if (l !== lines[hi]) for (const t of l.items) {
        const c = (t.x + (t.w || 0) / 2); let h = heads.find(h => c >= h.x0 - 6 && c <= h.x1 + 6);
        if (h) h.name = l.y > lines[hi].y ? t.str.trim() + ' ' + h.name : h.name + ' ' + t.str.trim(); else heads.push({ name: t.str.trim(), x0: t.x, x1: t.x + (t.w || 0) });
      }
      heads.sort((a, b) => a.x0 - b.x0);
      cols = heads.map(h => ({ name: h.name.replace(/\s+/g, ' '), c: (h.x0 + h.x1) / 2, x0: h.x0 }));
      if (!out.length) out.push(cols.map(c => c.name));
      var startY = Math.min(...band.map(l => l.y));
    } else var startY = Infinity;
    if (!cols) continue;
    const cut = cols.slice(1).map((c, i) => (cols[i].c + c.c) / 2), right = cols[cols.length - 1].c + 80;
    for (const l of lines) {
      if (l.y >= startY) continue;
      const row = new Array(cols.length).fill('');
      for (const t of l.items) {
        if (t.x > right) continue; // the Gantt bars area
        const ctr = t.x + (t.w || 0) / 2; let k = cut.findIndex(b => ctr < b); if (k < 0) k = cols.length - 1;
        if (k > 0 && t.x <= cols[k].x0 - 2 && t.x < cut[k - 1] && (t.w || 0) > (cols[k].c - cols[k - 1].c)) k = k - 1; // long names stay in their own column
        row[k] = row[k] ? row[k] + ' ' + t.str.trim() : t.str.trim();
      }
      if (row.filter(Boolean).length >= 2) out.push(row);
    }
  }
  return out;
}
// the data date printed in a P6 header or footer
function pdfDataDate(pages) { for (const items of pages) { const txt = items.map(i => i.str).join(' '); const m = txt.match(/data date[:\s]*([0-9]{1,2}[-\s][A-Za-z]{3}[-\s][0-9]{2,4}|[0-9]{1,2}\/[0-9]{1,2}\/[0-9]{2,4})/i); if (m) return m[1]; } return null; }
const api = { analyse, summary, followUp, toDate, fromPdf, pdfDataDate };
if (typeof module !== 'undefined') module.exports = api; else root.FAM_PROG = api;
})(typeof window !== 'undefined' ? window : globalThis);
