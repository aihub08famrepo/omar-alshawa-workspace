/* fäm assistant: Arabic. Understands Arabic for the main jobs (greeting, help, documents, programme delays,
   workflows, recent files, opening apps, time and date) and answers in Arabic. File names are usually English,
   so Arabic document words are turned into English search words. */
(function (root) {
  const isAr = t => /[\u0600-\u06FF]/.test(String(t || ''));
  const n = t => String(t).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة(?=\s|$|[؟?!.,،])/g, 'ه').replace(/ى(?=\s|$|[؟?!.,،])/g, 'ي').trim();
  const WORDS = [
    [/تسويق|ماركتنج/, 'marketing'], [/عقد|عقود|اتفاقي/, 'contract'], [/مخطط|مخططات|رسوم|رسومات|لوحات/, 'drawing'], [/تقرير|تقارير/, 'report'],
    [/فاتوره|فواتير/, 'invoice'], [/عرض سعر|عروض اسعار|تسعير/, 'quotation'], [/عرض تقديمي|بريزنتيشن/, 'presentation'], [/عرض|مقترح/, 'proposal'],
    [/كتيب|بروشور/, 'brochure'], [/برنامج زمني|البرنامج|جدول زمني/, 'programme'], [/جدول/, 'schedule'], [/موافقه|موافقات|اعتماد/, 'approval'],
    [/تصريح|رخصه|ترخيص/, 'permit'], [/عدم ممانعه/, 'NOC'], [/محضر|محاضر/, 'minutes'], [/صور|صوره/, 'photos'], [/شهاده|شهادات/, 'certificate'],
    [/ضمان|ضمانات/, 'warranty'], [/تسليم/, 'handover'], [/دليل تشغيل|صيانه/, 'O&M'], [/مواصفات/, 'specification'], [/مناقصه/, 'tender'],
    [/خطاب|رساله|مراسلات/, 'letter'], [/كميات/, 'BOQ'], [/فيلا/, 'villa'], [/كيتوره|كتوره/, 'Keturah'], [/فام/, 'fäm'], [/سيره ذاتيه/, 'CV'],
    [/تصميم|تصاميم/, 'design'], [/ديكور|داخلي/, 'interior'], [/اثاث/, 'furniture'], [/مالي|ماليه/, 'finance'], [/عرض فني/, 'technical proposal']
  ];
  const toEnglish = t => { const x = n(t); const out = []; for (const [re, w] of WORDS) if (re.test(x)) out.push(w); const num = x.match(/\d{2,4}/g); if (num) out.push(...num); return out.join(' '); };
  const hour = () => +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Dubai' }).format(new Date());
  function intent(t) {
    const x = n(t);
    if (/^(مرحبا|اهلا|هلا|السلام عليكم|سلام|صباح الخير|مساء الخير|هاي).{0,15}$/.test(x)) return 'greet';
    if (/كيف حالك|كيفك|شلونك|كيف الحال/.test(x)) return 'how';
    if (/^(شكرا|مشكور|يعطيك العافيه|تسلم|ممتاز)/.test(x)) return 'thanks';
    if (/مع السلامه|الى اللقاء|باي/.test(x)) return 'bye';
    if (/ماذا تستطيع|ماذا تفعل|شو تقدر|ساعدني|مين انت|من انت|كيف استخدم/.test(x)) return 'who';
    if (/كم الساعه|الوقت الان|تاريخ اليوم|ما هو اليوم|اي يوم/.test(x)) return 'time';
    if (/متاخر|تاخير|تاخر|البرنامج الزمني|الجدول الزمني|على المسار|في الموعد/.test(x)) return 'prog';
    if (/سير العمل|دوره الموافقه|دوره العمل|الاجراءات|خطوات الموافقه|مسار الموافقه/.test(x)) return 'workflow';
    if (/اخر الملفات|الملفات الاخيره|ماذا فتحت|افتحه مره|نفس الملف/.test(x)) return 'recent';
    if (/^(افتح|شغل|روح الى|اذهب الى)\s/.test(x) && !toEnglish(x)) return 'app';
    if (/بريد|ايميل|رساله من/.test(x)) return 'email';
    if (/ابحث|دور|ارسل|ابي|اريد|احتاج|وين|اين|هات|جيب|ملف|مستند|وثيقه/.test(x) || toEnglish(x)) return 'doc';
    return 'unknown';
  }
  const T = {
    greet: () => `${hour() < 12 ? 'صباح الخير' : 'مساء الخير'} يا عمر. كيف أقدر أساعدك اليوم؟\nأقدر أجيب لك أي ملف من مجلداتك، وأفحص البرنامج الزمني إذا كان المشروع متأخر، وأشرح سير العمل وأقترح طريقة أسرع، وأفتح لك تطبيقاتك.`,
    how: () => 'الحمد لله، بخير وجاهز للعمل. وأنت كيف حالك؟ قل لي ماذا تحتاج.',
    thanks: () => 'العفو يا عمر، في الخدمة دائماً.',
    bye: () => 'مع السلامة يا عمر. أنا هنا متى احتجتني.',
    who: () => 'أنا مساعد فام. أقدر:\n• أبحث عن أي ملف في مجلداتك وأعطيك الرابط أو الملف أو نسخة PDF\n• أفحص البرنامج الزمني (PDF من بريمافيرا أو إكسل) وأقول لك إذا كان المشروع متأخر وبكم يوم\n• أشرح سير العمل (الموافقات، التقديمات، طلبات المعلومات...) وأقترح طريقة أفضل وأسرع\n• أفتح تطبيقاتك وأقول لك ما بداخلها\n• أذكّرك بآخر الملفات التي فتحتها\nاكتب لي بالعربي أو بالإنجليزي.',
    time: () => { const d = new Date(); return 'الآن ' + new Intl.DateTimeFormat('ar-AE', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }).format(d) + ' بتوقيت دبي، ' + new Intl.DateTimeFormat('ar-AE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' }).format(d) + '.'; },
    prog: () => 'أرسل لي البرنامج الزمني بزر 📎 (ملف PDF من بريمافيرا أو إكسل) وسأقول لك إذا كان المشروع متأخر، وكم نشاط متأخر، وتاريخ الانتهاء المتوقع مقارنة بالمخطط.',
    workflowAsk: () => 'صف لي سير العمل خطوة بخطوة مع عدد الأيام، مثلاً:\n"المقاول يقدم إلى ميمار 7 أيام ثم ديوان 5 أيام ثم عمر عيتاني 2 يوم ثم السيد طلال 10 أيام"\nوسأحسب المدة الكلية وأحدد نقطة التأخير وأقترح طريقة أسرع. أو اسألني عن: الموافقات، التقديمات (Submittals)، طلبات المعلومات (RFI)، أوامر التغيير، الدفعات، التسليم.',
    app: () => 'أي تطبيق تريد أن أفتحه؟ اكتب اسمه كما يظهر في صفحتك.',
    email: () => 'للبحث في بريدك، اكتب اسم المرسل أو موضوع الرسالة، مثلاً: "بريد من طلال عن الموافقة". سأطلب منك تسجيل الدخول بحساب مايكروسوفت مرة واحدة.',
    unknown: () => 'عذراً يا عمر، لم أفهم تماماً. أقدر أبحث عن ملف، أفحص البرنامج الزمني، أشرح سير العمل، أو أفتح تطبيق. ماذا تحتاج؟',
    searching: w => `أبحث الآن عن: ${w}`,
    found: (k, w) => k ? `وجدت ${k} ملف لـ "${w}". الأحدث في الأعلى:` : `لم أجد ملفاً لـ "${w}". جرّب كلمات أخرى أو اسم المشروع.`,
    recentNone: () => 'لم تفتح أي ملفات بعد من مساحة العمل.',
    recent: () => 'آخر الملفات التي فتحتها:',
    english: () => '(التفاصيل بالإنجليزية أدناه)'
  };
  function progSummary(r, file) {
    if (!r || !r.ok) return 'لم أستطع قراءة جدول الأنشطة في هذا الملف. أرسل ملف PDF مطبوع من بريمافيرا يحتوي على: Activity ID و Activity Name و Start و Finish، أو ملف إكسل.';
    const d = t => t ? new Intl.DateTimeFormat('ar-AE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(t)) : '—';
    const behind = r.late.length > 0 || r.projDelay > 0 || (r.planned - r.actual) > 5;
    let s = behind ? `نعم، ${file || 'البرنامج'} يُظهر تأخيراً. ` : `لا، ${file || 'البرنامج'} يسير حسب الجدول. `;
    s += `${r.late.length} من أصل ${r.total} نشاط متأخر`;
    if (r.late.length) s += `، وأكثرها تأخيراً "${r.late[0].name}" بـ ${r.late[0].delay} يوم`;
    s += '.\n\n';
    if (r.finish) s += r.projDelay > 0 ? `الانتهاء المتوقع: ${d(r.finish)} مقابل ${d(r.planFinish)} حسب الخطة، أي متأخر ${r.projDelay} يوم.\n` : `الانتهاء المتوقع: ${d(r.finish)}.\n`;
    s += `نسبة الإنجاز: ${Math.round(r.actual)}%${r.planned ? ` مقابل ${Math.round(r.planned)}% مخطط` : ''}.\n`;
    if (r.minTF != null) s += r.minTF < 0 ? `المسار الحرج: الفائض الكلي ${r.minTF} يوم (الفائض السالب يعني أن تاريخ الانتهاء ينزلق).\n` : `أقل فائض كلي ${r.minTF} يوم، لا يوجد فائض سالب.\n`;
    s += `الأنشطة: ${r.done} مكتمل، ${r.inProg} قيد التنفيذ، ${r.notStarted} لم يبدأ.`;
    return s;
  }
  function wfReport(a) {
    let s = `سير العمل فيه ${a.steps.length} خطوات` + (a.known ? `، حوالي ${a.total} يوم إجمالاً` : '') + '.';
    if (a.slow && a.slow.days) s += ` نقطة التأخير الأكبر: ${a.slow.who} (${a.slow.days} يوم).`;
    if (a.known && a.newTotal < a.total) s += `\nمع التحسينات المقترحة يصبح حوالي ${a.newTotal} يوم بدلاً من ${a.total} (أسرع بـ ${a.total - a.newTotal} يوم).`;
    s += '\n\nأهم الاقتراحات:\n• مراجعة الاستشاريين في نفس الوقت بدلاً من واحد بعد الآخر\n• تحديد مدة قصوى لكل خطوة مع تذكير تلقائي\n• قائمة تحقق قبل التقديم لتقليل الرفض وإعادة التقديم\n• مصفوفة الصلاحيات: البنود الروتينية تتوقف عند المستوى الأول\n• سجل واحد لكل البنود مع تاريخ الاستحقاق والحالة';
    return s;
  }
  const api = { isAr, intent, toEnglish, T, progSummary, wfReport };
  if (typeof module !== 'undefined') module.exports = api; else root.FAM_AR = api;
})(typeof window !== 'undefined' ? window : globalThis);
