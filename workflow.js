/* fäm assistant: understands workflows, explains the usual ones, and suggests a better version of any workflow he describes.
   Describe one like: "Contractor submits to MIMAR 7 days, then Dewan 5 days, then Omar Itani 2 days, then Mr. Talal 10 days, if rejected back to contractor". */
(function (root) {
  const LIB = {
    keturah: { name: 'Keturah development approval', aliases: /keturah|development approval|authori[sz]ation matrix|approval matrix|our approval/,
      steps: [['Consultant / contractor', 'submits the package to the PMC'], ['Keturah PMC (document control)', 'logs it, checks it is complete, sends for review'], ['MIMAR / Dewan', 'technical review and comments'], ['Omar Itani, Program Manager', 'endorses and submits'], ['Mr. Talal Al Gaddah, MAG (SEVC)', 'approves, per the authorization matrix']],
      note: 'Approval goes by the authorization matrix. Pending items get a reminder every 3 days, and the Executive Dashboard shows what is waiting for Mr. Talal.' },
    submittal: { name: 'Submittal (shop drawings, materials)', aliases: /submittal|shop drawing|material approval|\bmaf\b|material submission/,
      steps: [['Contractor', 'prepares the submittal with a transmittal', 2], ['PMC / document control', 'logs and forwards', 1], ['Consultant', 'reviews and codes it A, B, C or D', 14], ['PMC', 'returns the code to the contractor', 1], ['Contractor', 'resubmits if coded C or D', 7]],
      note: 'Codes: A approved, B approved with comments, C revise and resubmit, D rejected. Most delay comes from C/D resubmissions.' },
    rfi: { name: 'RFI (request for information)', aliases: /\brfi\b|request for information/,
      steps: [['Contractor', 'raises the RFI with the question and drawings', 1], ['PMC', 'logs and forwards', 1], ['Consultant / designer', 'answers', 7], ['PMC', 'issues the answer to the contractor', 1]],
      note: 'If the answer changes cost or time, it becomes a variation.' },
    ncr: { name: 'NCR (non-conformance report)', aliases: /\bncr\b|non.?conformance/,
      steps: [['Consultant / PMC', 'finds the defect and issues the NCR', 1], ['Contractor', 'proposes the corrective action', 3], ['Consultant', 'accepts the action', 2], ['Contractor', 'fixes the work', 7], ['Consultant', 'inspects and closes the NCR', 2]] },
    vo: { name: 'Variation order', aliases: /variation|\bvo\b|change order/,
      steps: [['Client / consultant / contractor', 'identifies the change', 1], ['Contractor', 'prices it (cost and time)', 7], ['Consultant / QS', 'evaluates and negotiates', 7], ['PMC', 'recommends', 2], ['Client', 'approves and the VO is issued', 7]],
      note: 'No work on a change before the VO is approved, unless the client instructs in writing.' },
    ipc: { name: 'Interim payment (IPC)', aliases: /\bipc\b|interim payment|payment application|payment certificate|invoice approval|payment approval/,
      steps: [['Contractor', 'submits the payment application with measurements', 2], ['QS / consultant', 'checks quantities on site', 7], ['PMC', 'reviews and recommends', 3], ['Client finance', 'approves', 7], ['Client', 'pays', 14]] },
    mir: { name: 'Material inspection (MIR)', aliases: /\bmir\b|material inspection/,
      steps: [['Contractor', 'requests inspection when material arrives', 1], ['Consultant', 'inspects against the approved submittal', 2], ['Consultant', 'accepts or rejects', 1]] },
    wir: { name: 'Work inspection (WIR / SIR)', aliases: /\bwir\b|\bsir\b|work inspection|site inspection/,
      steps: [['Contractor', 'requests inspection before covering up work', 1], ['Consultant', 'inspects on site', 1], ['Consultant', 'approves or lists comments', 1]] },
    transmittal: { name: 'Document transmittal', aliases: /transmittal|document control|document submission/,
      steps: [['Sender', 'prepares documents and the transmittal', 1], ['Document control', 'numbers, logs and sends', 1], ['Receiver', 'acknowledges', 1], ['Document control', 'tracks the response date', 0]] },
    handover: { name: 'Handover and snagging', aliases: /handover|snag|practical completion|o&m/,
      steps: [['Contractor', 'declares the work ready', 1], ['Consultant / PMC', 'joint inspection and snag list', 3], ['Contractor', 'clears snags', 14], ['Consultant', 're-inspects', 2], ['Contractor', 'submits O&M manuals, as-builts and warranties', 7], ['Client', 'accepts handover; DLP starts', 2]] },
    design: { name: 'Design approval', aliases: /design (approval|review|stages?)|concept|schematic|detailed design/,
      steps: [['Designer', 'issues the design stage package', 0], ['PMC', 'coordinates the review', 2], ['Client', 'comments', 10], ['Designer', 'updates', 7], ['Client', 'signs off the stage', 3]] },
    permit: { name: 'Permits and NOCs', aliases: /permit|\bnoc\b|authority approval|civil defen[cs]e|dewa|municipality/,
      steps: [['Consultant', 'prepares the application and drawings', 5], ['Authority', 'reviews', 14], ['Consultant', 'answers comments', 5], ['Authority', 'issues the permit or NOC', 5]] },
    procurement: { name: 'Procurement (LPO)', aliases: /procurement|\blpo\b|purchase order|quotation approval/,
      steps: [['Requester', 'raises the request', 1], ['Procurement', 'gets 3 quotations', 5], ['PMC / manager', 'compares and recommends', 2], ['Approver', 'approves within their limit', 2], ['Procurement', 'issues the LPO', 1]] }
  };
  // the proper (recommended) way to run each workflow, with time limits
  const PROPER = {
    keturah: [['Consultant / contractor', 'submits one complete package through the Keturah repository, with the checklist filled', 0], ['Keturah PMC (document control)', 'checks it is complete, logs it with a due date, sends it to MIMAR and Dewan together', 1], ['MIMAR + Dewan (at the same time)', 'review and return one combined comment sheet', 7], ['Omar Itani, Program Manager', 'endorses, or returns it with clear reasons', 2], ['Mr. Talal Al Gaddah, MAG (SEVC)', 'approves in the Executive Dashboard box, within his matrix limit; routine items stop at the PMC level', 3], ['Keturah PMC (document control)', 'issues the approval and closes the item; reminders every 3 days while open', 1]],
    submittal: [['Contractor', 'submits through one portal (Procore or the repository) with a pre-submission checklist', 0], ['PMC / document control', 'checks completeness, logs with a due date', 1], ['Consultant disciplines (in parallel)', 'review together, one consolidated code A/B/C/D', 7], ['PMC', 'returns the code the same day', 1], ['Contractor', 'if C/D, a short review meeting, then resubmits within 5 days', 5]],
    rfi: [['Contractor', 'raises the RFI in the log with a proposed answer', 0], ['PMC', 'checks and forwards the same day', 1], ['Consultant / designer', 'answers within 5 days, flags any cost or time impact', 5], ['PMC', 'issues the answer and closes; impact goes to the variation log', 1]],
    ncr: [['Consultant / PMC', 'issues the NCR with photos and the clause breached', 1], ['Contractor', 'root cause and corrective action within 2 days', 2], ['Consultant', 'accepts the action', 1], ['Contractor', 'fixes the work', 5], ['Consultant', 'inspects and closes; repeat NCRs reviewed weekly', 1]],
    vo: [['Client / consultant / contractor', 'raises the change request in the log', 1], ['Contractor', 'prices cost and time within 5 days', 5], ['Consultant / QS', 'evaluates against the BOQ rates', 5], ['PMC', 'recommends with the budget position', 1], ['Client', 'approves within the authorization matrix; VO issued before work starts', 3]],
    ipc: [['Contractor', 'submits the payment application by the agreed cut-off date', 0], ['QS + consultant (in parallel)', 'measure on site and check', 5], ['PMC', 'certifies', 2], ['Client finance', 'approves within the matrix', 3], ['Client', 'pays within the contract period', 14]],
    mir: [['Contractor', 'requests inspection 24 hours before delivery is used', 1], ['Consultant', 'inspects against the approved submittal', 1], ['Consultant', 'signs the MIR the same day', 0]],
    wir: [['Contractor', 'requests inspection 24 hours ahead', 1], ['Consultant', 'inspects', 1], ['Consultant', 'approves or comments on the spot, in writing', 0]],
    transmittal: [['Sender', 'sends through the repository, never by plain email', 0], ['Document control', 'numbers, logs and sends the same day with a due date', 1], ['Receiver', 'acknowledges within 1 day', 1], ['Document control', 'chases on the due date; reminders every 3 days', 0]],
    handover: [['Contractor', 'self-snags and declares ready, with O&M and as-builts already submitted', 0], ['Consultant / PMC / client', 'one joint inspection and snag list', 2], ['Contractor', 'clears snags', 10], ['Consultant', 're-inspects once', 1], ['Client', 'accepts handover; DLP starts; warranties filed in the repository', 1]],
    design: [['Designer', 'issues the stage package with a comment sheet template', 0], ['PMC', 'collects all client comments in one sheet', 2], ['Client', 'one review workshop instead of rounds of emails', 5], ['Designer', 'updates', 5], ['Client', 'signs off the stage (DocuSign)', 2]],
    permit: [['Consultant', 'checks the authority checklist and prepares the application', 3], ['Authority', 'reviews', 14], ['Consultant', 'answers all comments in one go', 3], ['Authority', 'issues the permit or NOC; the date goes in the programme', 3]],
    procurement: [['Requester', 'raises the request with specification and budget code', 0], ['Procurement', 'gets 3 quotations', 4], ['PMC / manager', 'compares on one comparison sheet', 1], ['Approver', 'approves within their matrix limit', 1], ['Procurement', 'issues the LPO the same day', 0]]
  };
  const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fourteen: 14, fifteen: 15, twenty: 20, thirty: 30 };
  const REVIEW = /review|check|comment|evaluat|inspect|verif/i, APPROVE = /approv|endorse|sign/i;
  const LOOPW = /\b(back to|returns? to|rejected|resubmit\w*|revise|if not approved|if rejected|send back|sent back)\b/i;
  const days = s => { const m = String(s).match(/(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|fourteen|fifteen|twenty|thirty)\s*(working\s*)?(days|day|weeks|week|wks|wk|hours|hour|hrs?|d\b)/i); if (!m) return null; let n = parseFloat(m[1]) || NUMW[m[1].toLowerCase()]; const u = m[3].toLowerCase(); if (/^w/.test(u)) n *= 7; if (/^h/.test(u)) n = Math.max(0.5, n / 8); return n; };
  const tidy = s => s.replace(/\(?\s*(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|fourteen|fifteen|twenty|thirty)\s*(working\s*)?(days|day|weeks|week|wks|wk|hours|hour|hrs?|d\b)\s*\)?/ig, ' ')
    .replace(/^\s*(\d+[.)]|[-•*])\s*/, '').replace(/^(then|and then|after that|next|finally|first|and)\s+/i, '').replace(/\b(takes?|within|in|for|about|around)\s*$/i, '').replace(/[,;:.]+$/, '').replace(/\s+/g, ' ').trim();
  function parse(text) {
    let t = String(text).replace(/^(please\s+)?(can you\s+)?(check|improve|analy[sz]e|review|look at|optimi[sz]e|suggest a better( version of)?|make better)\s+(this|my|our|the)?\s*(workflow|process|flow)\s*[:\-]?\s*/i, '').replace(/^(our|my|the) (workflow|process) is\s*:?\s*/i, '');
    let loop = null; const lm = t.match(/[,;.]?\s*(if (?:it is |it's )?(?:rejected|not approved)[^.;\n]*|(?:rejected|resubmit\w*)[^.;\n]*back to[^.;\n]*)$/i);
    if (lm) { loop = lm[1].trim(); t = t.slice(0, lm.index); }
    const parts = t.split(/\s*(?:→|->|=>|>|\n|;|\bthen\b|\bafter that\b|\bnext\b|,\s*(?=[A-Za-z]))\s*/i).map(s => s.trim()).filter(Boolean);
    const steps = [];
    for (let p of parts) {
      const d = days(p); let s = tidy(p);
      // "X submits to Y" makes two people: X does it, Y receives
      const m = s.match(/^(.+?)\s+(submits?|sends?|forwards?|passes|issues?|gives?|transfers?)\s+(?:it\s+)?to\s+(.+)$/i);
      if (m) { steps.push({ who: m[1].trim(), what: m[2].toLowerCase().replace(/s$/, '') + 's', days: null }); steps.push({ who: m[3].trim(), what: 'reviews', days: d }); continue; }
      const n = s.match(/^(?:to\s+)?(.+?)(?:\s+(?:to|for)\s+(review|approval|approve|check|comments?|sign\w*|endorse\w*)|\s+(review\w*|approv\w*|check\w*|comment\w*|sign\w*|endorse\w*|inspect\w*|recommend\w*)\b(.*))?$/i);
      if (!s) continue;
      const who = n ? n[1].trim() : s, what = n && (n[2] || n[3]) ? ((n[2] || n[3]) + (n[4] || '')).trim() : '';
      steps.push({ who: who.replace(/^(the|to)\s+/i, ''), what, days: d });
    }
    return { steps: steps.filter(s => s.who && s.who.length < 80), loop };
  }
  const sum = steps => steps.reduce((a, s) => a + (s.days || 0), 0);
  const norm = w => w.toLowerCase().replace(/^(mr\.?|eng\.?|ms\.?|the)\s+/, '').trim();
  function analyse(wf) {
    const steps = wf.steps, notes = [], better = steps.map(s => ({ ...s }));
    const known = steps.filter(s => s.days != null), total = sum(steps);
    const slow = known.slice().sort((a, b) => b.days - a.days)[0];
    // 1. reviewers one after another who could review at the same time
    const groups = []; let run = [];
    steps.forEach((s, i) => { const rev = !APPROVE.test(s.what) && (REVIEW.test(s.what) || /consultant|engineer|mimar|dewan|\bqs\b|designer|reviewer/i.test(s.who)) && !/talal|ceo|director|client/i.test(s.who); if (rev && i > 0 && i < steps.length - 1) run.push(i); else { if (run.length > 1) groups.push(run); run = []; } });
    if (run.length > 1) groups.push(run);
    let saved = 0;
    for (const g of groups) {
      const ds = g.map(i => steps[i].days || 0), was = ds.reduce((a, b) => a + b, 0), now = Math.max(...ds);
      saved += was - now;
      notes.push(`Let ${g.map(i => steps[i].who).join(' and ')} review at the same time instead of one after the other${was > now ? `: saves about ${was - now} days` : ''}. Combine their comments into one sheet before it moves on.`);
      g.slice(1).forEach(i => better[i].parallel = g[0]);
    }
    // 2. the same person twice
    const seen = {}; steps.forEach((s, i) => { const k = norm(s.who); if (seen[k] != null && i - seen[k] > 1 && !/document control|pmc/i.test(k) && !/resubmit|revise/i.test(s.what)) notes.push(`${s.who} handles it twice. One pass with a checklist usually covers both.`); seen[k] = i; });
    // 3. slow steps and steps with no time limit
    if (slow && slow.days >= 7) notes.push(`The slowest step is ${slow.who} (${slow.days} days). Agree a time limit for it (for example ${Math.max(3, Math.round(slow.days / 2))} days) and send an automatic reminder halfway.`);
    const noTime = steps.filter(s => s.days == null && !/submits|sends|forwards|issues/.test(s.what));
    if (noTime.length) notes.push(`No time limit is set for ${noTime.map(s => s.who).slice(0, 4).join(', ')}. Every step needs one, or nobody can tell it is late.`);
    // 4. many approvers
    const approvers = steps.filter(s => /approv|sign|endorse/i.test(s.what) || /talal|director|ceo|client|manager/i.test(s.who));
    if (approvers.length >= 3) notes.push(`${approvers.length} people approve it. Use the authorization matrix so routine or low-value items stop at the first level, and only big items go to the top.`);
    // 5. rejections loop back
    if (wf.loop || steps.some(s => LOOPW.test(s.what))) notes.push('Rejections send it back to the start. A short checklist before submission, or a 15-minute review meeting for big packages, cuts most resubmissions.');
    // 6. long chains
    if (steps.length >= 6) notes.push(`It has ${steps.length} hand-offs. Each hand-off adds waiting time; one submission point (the Keturah repository or Procore) with everyone notified at once removes several.`);
    notes.push('Track every item in one log with its due date and status, so delays show on the dashboard straight away. Signatures can go through DocuSign instead of printing and scanning.');
    // the suggested version: parallel reviews, slow steps capped
    better.forEach(s => { if (s.days != null && slow && s === better[steps.indexOf(slow)] && s.days >= 7) { s.was = s.days; s.days = Math.max(3, Math.round(s.days / 2)); } });
    let newTotal = 0; const groupMax = {};
    better.forEach((s, i) => { const g = s.parallel != null ? s.parallel : i; groupMax[g] = Math.max(groupMax[g] || 0, s.days || 0); });
    newTotal = Object.values(groupMax).reduce((a, b) => a + b, 0);
    return { steps, better, notes, total, newTotal, slow, known: known.length };
  }
  function explain(key) {
    const w = LIB[key]; if (!w) return null;
    const steps = w.steps.map(s => ({ who: s[0], what: s[1], days: s[2] == null ? null : s[2] }));
    const total = sum(steps);
    return { name: w.name, steps, note: w.note || '', total, text: `${w.name}, step by step:\n` + steps.map((s, i) => `${i + 1}. ${s.who}: ${s.what}${s.days ? ` (${s.days} day${s.days > 1 ? 's' : ''})` : ''}`).join('\n') + (total ? `\n\nTypical total: about ${total} days.` : '') + (w.note ? '\n' + w.note : '') };
  }
  function proper(key) {
    const st = PROPER[key]; if (!st) return null;
    const steps = st.map(x => ({ who: x[0], what: x[1], days: x[2] }));
    const total = sum(steps), was = LIB[key].steps.reduce((a, x) => a + (x[2] || 0), 0);
    return { name: LIB[key].name, steps, total, was, text: `The proper workflow for ${LIB[key].name}:\n` + steps.map((x, i) => `${i + 1}. ${x.who}: ${x.what}${x.days ? ` (${x.days} day${x.days > 1 ? 's' : ''} max)` : ''}`).join('\n') + `\n\nTotal: about ${total} days${was && was > total ? ` (the usual way takes about ${was})` : ''}.\nRules that make it work: one submission point, one log with due dates, reviews in parallel, a time limit on every step with automatic reminders, and the authorization matrix deciding who approves.` };
  }
  function find(text) { const t = String(text).toLowerCase(); for (const k in LIB) if (LIB[k].aliases.test(t)) return k; return null; }
  // is this message about a workflow, and which kind of answer?
  function detect(text) {
    const t = String(text).toLowerCase();
    const looksLikeFlow = (t.match(/→|->|=>|\bthen\b|\n/g) || []).length >= 2 || (/\b(submits?|sends?|forwards?)\s+(it\s+)?to\b/.test(t) && /\bthen\b|,/.test(t));
    const wfWord = /workflow|work flow|process|approval (cycle|route|chain|path)|flow of|sequence|سير العمل|دورة/.test(t);
    const improve = /improv|better|faster|speed up|optimi[sz]|shorten|reduce|suggest|fix|quicker|bottleneck|streamline|أفضل|تحسين|أسرع/.test(t);
    if (looksLikeFlow) return { kind: 'analyse', key: null };
    const key = find(t);
    const properW = /proper|correct|right|best|ideal|recommended|standard|should be|how should/.test(t);
    if ((wfWord || improve || properW) && key) return { kind: properW ? 'proper' : improve ? 'improve' : 'explain', key };
    if ((wfWord || /approvals?\b|hand.?offs?|sign.?offs?/.test(t)) && improve) return { kind: 'ask', key: null };
    if (wfWord && /what|explain|how|show|list|which|tell/.test(t)) return { kind: key ? 'explain' : 'list', key };
    return null;
  }
  function analyseText(text) { const wf = parse(text); if (wf.steps.length < 2) return null; return analyse(wf); }
  function improveKnown(key) { const w = LIB[key]; if (!w) return null; return analyse({ steps: w.steps.map(s => ({ who: s[0], what: s[1], days: s[2] == null ? null : s[2] })), loop: /resubmit|rejected/.test(w.steps.map(s => s[1]).join(' ')) ? 'resubmit' : null }); }
  function report(a, title) {
    let s = `${title || 'Your workflow'} has ${a.steps.length} steps` + (a.known ? `, about ${a.total} days in total` : '') + '.';
    if (a.slow && a.slow.days) s += ` The bottleneck is ${a.slow.who} (${a.slow.days} days).`;
    s += '\n\nHow to make it better:\n' + a.notes.map((n, i) => `${i + 1}. ${n}`).join('\n');
    if (a.known && a.newTotal < a.total) s += `\n\nWith these changes it takes about ${a.newTotal} days instead of ${a.total} (${a.total - a.newTotal} days faster).`;
    const grp = []; a.better.forEach((x, i) => { if (x.parallel != null) { const g = grp.find(g => g.k === x.parallel); if (g) { g.s.push(x); return; } } grp.push({ k: i, s: [x] }); });
    s += '\n\nThe proper workflow:\n' + grp.map((g, i) => `${i + 1}. ${g.s.map(x => x.who).join(' + ')}${g.s.length > 1 ? ' (at the same time)' : ''}: ${g.s.length > 1 ? 'review together and return one combined comment sheet' : (g.s[0].what || 'acts')}${Math.max(...g.s.map(x => x.days || 0)) ? ` (${Math.max(...g.s.map(x => x.days || 0))} days max)` : ''}`).join('\n');
    return s;
  }
  const list = () => Object.values(LIB).map(w => w.name);
  const api = { parse, analyse, analyseText, explain, improve: improveKnown, improveKnown, proper, detect, find, report, list, LIB };
  if (typeof module !== 'undefined') module.exports = api; else root.FAM_WF = api;
})(typeof window !== 'undefined' ? window : globalThis);
