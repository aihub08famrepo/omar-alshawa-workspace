/* fäm assistant: makes the microphone understand fäm and project words.
   Chrome's speech service does not know names like Villa 202, Keturah or MIMAR, so every spoken sentence
   is corrected here before it is sent: fixed word list, spoken numbers, and the names of his apps and folders. */
(function (root) {
  const RULES = [
    [/\b(bella|bela|vela|vella|vila|viola|willa|billa|fella|villa's|villas|wheeler|viller|vera)\b(?=\s*(?:\d|one|two|three|four|five|six|seven|eight|nine|zero|oh|o\b|number|no\b))/gi, 'villa'],
    [/\b(bella|bela|vella|vila|billa|viller)\b/gi, 'villa'],
    [/\b(key ?tura|ke ?tura|kit ?ura|kitura|kitora|catura|cat ?ura|kay ?tura|ketora|keturah|qatura|key tour a)\b/gi, 'Keturah'],
    [/\b(fam|pham|fem|farm|firm|fab) interiors?\b/gi, 'fäm Interior'],
    // fäm company names misheard: "some interior logo", "logo of some interior", "farm holding", "firm PMC"
    [/\b(some|sum|fame|foam|form|fan|fun|phone)\s+interiors?\b(?=\s+(?:logos?|letterheads?|brand|branding|signature|templates?|profile|cards?|stationery|fonts?|colou?rs?))/gi, 'fäm Interior'],
    [/\b(logos?|letterheads?|brand|branding|signature|templates?|profile|stationery)\s+((?:of|for|from)\s+(?:the\s+)?)?(some|sum|fame|foam|form|fan|fun|phone)\s+interiors?\b/gi, '$1 $2fäm Interior'],
    [/\b(fam|pham|fem|farm|firm|fab|fame|foam|form|some|sum|fan|fun|phone)\s+(holdings?|pmc|p\s?m\s?c|contracting|developments?|mep|m\s?e\s?p|tech\s?lab)\b/gi, (m, a, b) => 'fäm ' + b.replace(/\s+/g, ' ').replace(/^p ?m ?c$/i, 'PMC').replace(/^m ?e ?p$/i, 'MEP')],
    [/\bpro ?core\b|\bpro call\b|\bprocure\b/gi, 'Procore'],
    [/\bprima ?vera\b|\bprimavera\b/gi, 'Primavera'],
    [/\bdocu ?sign\b|\bdoc you sign\b/gi, 'DocuSign'],
    [/\b(i|eye) ?connect\b/gi, 'iConnect'],
    [/\b(me ?mar|mi ?mar|mimar|meemar|mimer)\b/gi, 'MIMAR'],
    [/\b(dew ?an|diwan|deewan|de ?wan|divan)\b/gi, 'Dewan'],
    [/\b(tall ?al|ta ?lal|tala|talal)\b/gi, 'Talal'],
    [/\bal ?shawa\b|\bal ?sahwa\b|\bal shower\b/gi, 'AlShawa'],
    [/\bit ?any\b|\bitani\b|\beat any\b/gi, 'Itani'],
    [/\b(r|are|our) ?(f|ef) ?(i|eye)\b/gi, 'RFI'],
    [/\b(b|be|bee) ?(o|oh) ?(q|queue|cue)\b/gi, 'BOQ'],
    [/\b(n|en) ?(c|see|sea) ?(r|are)\b/gi, 'NCR'],
    [/\b(m|em) ?(e) ?(p|pee)\b/gi, 'MEP'],
    [/\b(m|em) ?(i|eye) ?(r|are)\b/gi, 'MIR'],
    [/\b(l|el) ?(p|pee) ?(o|oh)\b/gi, 'LPO'],
    [/\b(n|en) ?(o|oh) ?(c|see|sea)\b/gi, 'NOC'],
    [/\b(i|eye) ?(p|pee) ?(c|see|sea)\b/gi, 'IPC'],
    [/\bsub ?mittal(s)?\b/gi, 'submittal$1'],
    [/\bsnag(g)?ing\b/gi, 'snagging'],
    [/\bhand ?over\b/gi, 'handover'],
    [/\bbrushure|\bbroshure|\bbrochur\b/gi, 'brochure'],
    [/\bprogram of works?\b/gi, 'programme of works'],
    [/\bdubai hill(s)?\b/gi, 'Dubai Hills']
  ];
  const NUM = { zero: 0, oh: 0, o: 0, one: 1, two: 2, to: 2, too: 2, three: 3, four: 4, for: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
  const TEENS = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  // "villa two oh two" / "villa two hundred and two" / "villa 2 0 2" -> "villa 202"
  function numbersAfter(text) {
    return text.replace(/\b(villa|project|plot|unit|building|room|rev(?:ision)?|phase|block)\s+((?:(?:number|no\.?)\s+)?(?:\b(?:\d+|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|eleven|twelve|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|zero|three|seven|eight|four|five|nine|one|two|six|ten|and|oh|o)\b\s*)+)/gi, (all, word, nums) => {
      const toks = nums.toLowerCase().replace(/number|no\.?/g, ' ').replace(/-/g, ' ').split(/\s+/).filter(Boolean);
      if (!toks.length) return all;
      let tail = ''; while (toks.length && toks[toks.length - 1] === 'and') { toks.pop(); tail = 'and '; }
      let out = '', cur = null, total = 0, used = false;
      const flushDigits = () => {};
      // two ways people say numbers: digit by digit ("two oh two") or as a number ("two hundred two")
      if (toks.some(t => t === 'hundred' || t === 'thousand' || TENS[t] != null || TEENS[t] != null)) {
        let n = 0, part = 0;
        for (const t of toks) {
          if (/^\d+$/.test(t)) { part += +t; used = true; }
          else if (NUM[t] != null && t !== 'to' && t !== 'too' && t !== 'for') { part += NUM[t]; used = true; }
          else if (TEENS[t] != null) { part += TEENS[t]; used = true; }
          else if (TENS[t] != null) { part += TENS[t]; used = true; }
          else if (t === 'hundred') { part = (part || 1) * 100; used = true; }
          else if (t === 'thousand') { n += (part || 1) * 1000; part = 0; used = true; }
        }
        total = n + part;
        return used ? `${word} ${total} ${tail}` : all;
      }
      for (const t of toks) { if (/^\d+$/.test(t)) { out += t; used = true; } else if (NUM[t] != null) { out += NUM[t]; used = true; } else if (t === 'and') continue; else break; }
      return used && out.length <= 5 ? `${word} ${out} ${tail}` : all;
    });
  }
  // learned names: his apps, folder names from the register
  let vocab = [];
  const COMMON = new Set('the a an and or of for to in on at by with from is are was were be been it this that these those i you me my your our we he she they them his her its can could would should will shall may might must do does did have has had not no yes please send give show find get open need want look what where when which who why how all any some more most other into about than then there here just also only very photo photos picture pictures file files document documents folder latest new old last first next today tomorrow week month year good morning evening afternoon hello hi thanks thank email emails report reports drawing drawings plan plans'.split(' '));
  const sdx = w => { const s = w.toLowerCase().replace(/[^a-z]/g, ''); if (!s) return ''; const m = { b: 1, f: 1, p: 1, v: 1, c: 2, g: 2, j: 2, k: 2, q: 2, s: 2, x: 2, z: 2, d: 3, t: 3, l: 4, m: 5, n: 5, r: 6 }; let o = s[0], last = m[s[0]] || 0; for (const ch of s.slice(1)) { const c = m[ch] || 0; if (c && c !== last) o += c; if (ch !== 'h' && ch !== 'w') last = c; } return (o + '000').slice(0, 4); };
  const dist = (a, b) => { a = a.toLowerCase(); b = b.toLowerCase(); const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  let villas = [];
  function setVocab(words) {
    const seen = new Set(); vocab = [];
    villas = [...new Set((words || []).join(' ').match(/villa\s*\d{2,4}/gi) || [])].map(v => v.replace(/\D/g, ''));
    (words || []).forEach(w => String(w).split(/[\s/_\-().,&+]+/).forEach(t => { if (t.length >= 4 && /[a-z]/i.test(t) && !/^\d+$/.test(t) && !COMMON.has(t.toLowerCase()) && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); vocab.push({ w: t, s: sdx(t) }); } }));
  }
  function fuzzy(text) {
    if (!vocab.length) return text;
    return text.replace(/[A-Za-z][A-Za-z']{3,}/g, tok => {
      const low = tok.toLowerCase(); if (COMMON.has(low)) return tok;
      if (vocab.some(v => v.w.toLowerCase() === low)) return tok;
      const s = sdx(tok); let best = null, bd = 9;
      for (const v of vocab) { if (v.s !== s) continue; const d = dist(tok, v.w); const lim = v.w.length >= 7 ? 2 : 1; if (d <= lim && d < bd) { bd = d; best = v.w; } }
      return best || tok;
    });
  }
  const DW = 'oh|o|zero|one|two|to|too|three|four|for|five|six|seven|eight|nine|\\d';
  function fix(text) {
    let t = ' ' + String(text || '') + ' ';
    for (const [re, to] of RULES) t = t.replace(re, to);
    // the way the team says the villas: "triple one" = 111, "double oh two" = 002, "ten ten" = 1010
    t = t.replace(new RegExp('\\b(double|triple)\\s+(' + DW + ')\\b', 'gi'), (m, k, d) => (d + ' ').repeat(/triple/i.test(k) ? 3 : 2).trim());
    t = t.replace(/\bten[\s-]+ten\b/gi, '1010');
    // a villa number said digit by digit without "villa" in front ("six oh six photos"): make it the villa when it is one of his
    if (villas.length) t = t.replace(new RegExp('(^|[^a-z])((?:(?:' + DW + ')\\s+){2,3}(?:' + DW + '))(?=\\s|$)', 'gi'), (m, pre, run) => {
      const d = run.toLowerCase().split(/\s+/).map(x => /^\d$/.test(x) ? x : NUM[x]).join('');
      return /^\d{3,4}$/.test(d) && villas.includes(d) && !/villa\s*$/i.test(t.slice(0, t.indexOf(m) + pre.length)) ? pre + 'Villa ' + d : m;
    });
    t = t.replace(/\b(villa\s+(?:to|too|two|2)\s+)(?:auto|otto|oto)\b/gi, '$1oh two'); // "villa two-oh-two" heard as "villa to auto"
    t = t.replace(/\b(villa\s+)(?:to|too)\s+(?=(?:oh|o|zero|one|two|three|four|five|six|seven|eight|nine|\d)\b)/gi, '$1two '); // "villa to oh two"
    t = t.replace(/\b(villa\s+)(?:to|too|two)\s+(?=photos?\b|pictures?\b|renders?\b)/gi, '$12 '); // "villa to photo": the number got swallowed, matched to his villas below
    t = numbersAfter(t);
    t = t.replace(/\b(villa)\s+(\d{1,3})((?:\s+\d{1,2})+)\b/gi, (a, w, d, rest) => { const n = d + rest.replace(/\s+/g, ''); return n.length <= 4 ? w + ' ' + n : a; }); // "villa 20 2" -> "villa 202"
    t = t.replace(/\b(villa)\s+(\d{1,3})\b/gi, (a, w, d) => { if (!villas.length || villas.includes(d)) return a; const m = villas.filter(v => v.startsWith(d)); return m.length === 1 ? w + ' ' + m[0] : a; }); // "villa 20" -> the one villa number he has that starts with 20
    // one of his villa numbers said without a clear "villa" before it: "jealous 606", "Bella's 606", "I need 606 photos"
    if (villas.length) t = t.replace(/(\b[A-Za-z']+\s+)?\b(\d{3,4})\b/g, (m, w, d) => {
      if (!villas.includes(d)) return m;
      const wd = (w || '').trim().toLowerCase().replace(/'s$/, '');
      if (/^(villa|project|plot|unit|building|room|rev|phase|block|v)$/.test(wd)) return m;
      if (wd && !COMMON.has(wd) && !/^\d/.test(wd)) return 'Villa ' + d; // misheard word in place of "villa"
      return (w || '') + 'Villa ' + d;
    });
    t = fuzzy(t);
    t = t.replace(/\bvilla\b/g, 'Villa').replace(/\s+/g, ' ').trim();
    return t;
  }
  // choose the alternative that fits his words best
  function pick(alternatives) {
    const cands = (alternatives || []).filter(Boolean).map(a => { const f = fix(a); const low = f.toLowerCase(); let score = 0;
      if (/\bvilla \d{2,4}\b/i.test(f)) score += 3; RULES.forEach(([, to]) => { if (typeof to === 'string' && to.length > 2 && low.includes(to.toLowerCase())) score += 1; });
      vocab.forEach(v => { if (low.includes(v.w.toLowerCase())) score += 1; }); return { f, score }; });
    if (!cands.length) return '';
    let best = cands[0]; cands.forEach(c => { if (c.score > best.score) best = c; });
    return best.f;
  }
  // how the robot SAYS a villa number: 606 "six oh six", 111 "triple one", 002 "double oh two", 1010 "ten ten", 222 and 444 "Twin Villa"
  const WORD = ['oh', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  function sayNumber(d) {
    if (/^(\d)\1\1$/.test(d)) return 'triple ' + WORD[+d[0]];
    if (d.length === 4 && d.slice(0, 2) === d.slice(2) && d[0] !== '0') return d.slice(0, 2) === '10' ? 'ten ten' : (WORD[+d[0]] + ' ' + WORD[+d[1]] + ' ' + WORD[+d[0]] + ' ' + WORD[+d[1]]);
    let out = [], i = 0;
    while (i < d.length) { if (d[i] === d[i + 1] && d[i] !== d[i + 2]) { out.push('double ' + WORD[+d[i]]); i += 2; } else { out.push(WORD[+d[i]]); i++; } }
    return out.join(' ');
  }
  function forSpeech(text) {
    let t = String(text || '');
    t = t.replace(/\b(?:villas?\s*)?(?:222\s*(?:&|and|-|\/|,)\s*444|444\s*(?:&|and|-|\/|,)\s*222)\b/gi, 'Twin Villa');
    t = t.replace(/\b(villa|v)\s*(222|444)\b/gi, 'Twin Villa');
    t = t.replace(/\b(villa|v|project|plot|unit)\s*[-_]?\s*(\d{3,4})\b/gi, (m, w, d) => (/^v$/i.test(w) ? 'Villa' : w) + ' ' + sayNumber(d));
    if (villas.length) t = t.replace(/(^|[^\w.])(\d{3,4})(?=[^\w]|$)/g, (m, pre, d) => villas.includes(d) ? pre + (d === '222' || d === '444' ? 'Twin Villa' : sayNumber(d)) : m);
    return t;
  }
  const api = { fix, pick, setVocab, numbersAfter, forSpeech, sayNumber };
  if (typeof module !== 'undefined') module.exports = api; else root.FAM_SPEECH = api;
})(typeof window !== 'undefined' ? window : globalThis);
