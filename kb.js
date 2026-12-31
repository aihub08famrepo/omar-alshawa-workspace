/* fäm assistant knowledge: about 200 questions it answers by itself, with no paid AI service.
   Each entry: [id, category, [ways people ask it], answer]. An answer is text, or a function that
   builds the text from the live page (apps, time). Edit the wording freely; keep the same shape. */
(function (root) {
const TZ = 'Asia/Dubai';
const fmt = (o, d) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o }).format(d || new Date());
const appsOf = c => (c && c.apps) || [];
const names = l => l.map(a => a.name).join(', ');
const pick = a => a[Math.floor(Math.random() * a.length)];
const hourNow = () => +fmt({ hour: 'numeric', hour12: false });

const KB = [
// ---------- 1. Greetings and small talk ----------
['hi','Small talk',['hi','hello','hey','hi there','hello there','salam','assalamu alaikum','marhaba','hey robot','yo'],()=>pick(['Hi Omar, how can I help you today?','Hello Omar. What can I do for you?','Hi Omar. Need a document, or something else?'])],
['gm','Small talk',['good morning','morning'],()=>hourNow()<12?'Good morning, Omar. I hope your day starts well. What do you need first?':'Good morning to you too, Omar, even though it is already '+fmt({hour:'2-digit',minute:'2-digit'})+' in Dubai. How can I help?'],
['ga','Small talk',['good afternoon'],'Good afternoon, Omar. What can I find for you?'],
['ge','Small talk',['good evening','evening'],'Good evening, Omar. Still working? Tell me what you need and I will be quick.'],
['gn','Small talk',['good night','night night'],'Good night, Omar. Rest well. Everything will be here in the morning.'],
['how','Small talk',['how are you','how are you doing','how is it going','how do you do','whats up','how are things','you ok'],()=>pick(["I'm doing well, thank you for asking. Ready when you are. What do you need today?","All good here, Omar, and fully charged. How about you?"])],
['fine','Small talk',['i am fine','im good','i am good','doing well','not bad','all good'],'Glad to hear it, Omar. What can I do for you?'],
['tired','Small talk',['i am tired','long day','so tired','exhausted','busy day'],'That sounds like a long day, Omar. Tell me what you need and I will do the searching, so you do not have to.'],
['thanks','Small talk',['thanks','thank you','thank you so much','appreciate it','thx','cheers','great thanks'],()=>pick(["You're welcome, Omar.","Anytime, Omar.","Happy to help. Anything else?"])],
['bye','Small talk',['bye','goodbye','see you','see you later','talk later','catch you later'],'Have a great day, Omar. I am right here whenever you need me.'],
['ok','Small talk',['ok','okay','alright','cool','nice','great','perfect','good','noted'],'Great. Anything else I can do for you?'],
['sorry','Small talk',['sorry','my bad','apologies'],'No problem at all, Omar. Shall we try again?'],
['joke','Small talk',['tell me a joke','say something funny','make me laugh','joke'],()=>pick(['Why did the architect bring a pencil to the meeting? In case he had to draw a conclusion.','I asked the contractor how the project was going. He said it is on schedule. Then we both laughed.','Why are BOQs so calm? They have everything itemised.','I tried to organise a site visit for robots. Nobody showed up. We all stayed in the cloud.'])],
['quote','Small talk',['motivate me','motivation','inspire me','give me a quote','quote of the day'],()=>pick(['Good design is quiet. It just works, and people feel it.','Every finished villa started as one decision someone was brave enough to make.','Small daily progress beats a perfect plan that waits.','Details are not details. They make the design.'])],
['bored','Small talk',['i am bored','entertain me','im bored'],'Shall I tell you a joke, or show you which documents changed in your Keturah folders? Ask me "tell me a joke" or "find the latest transmittal".'],
['happy','Small talk',['i am happy','great news','good news','we won'],'That is wonderful, Omar. Congratulations. Shall I pull any documents to celebrate properly, like the signed contract?'],
['stress','Small talk',['i am stressed','stressed','under pressure','too much work'],'I am sorry it is a heavy day, Omar. Tell me the one document or task you need most and we will take it step by step.'],
['newyear','Small talk',['happy new year','new year','happy 2027'],'Happy New Year, Omar. Wishing you and the fäm team a strong year with many beautiful handovers.'],
['eid','Small talk',['eid mubarak','ramadan kareem','ramadan mubarak'],'Thank you, Omar, and the same to you and your family.'],
['weekend','Small talk',['weekend','its friday','friday','plans for the weekend'],'Enjoy your weekend, Omar. If anything comes up, I can find files from your phone too.'],

// ---------- 2. About the assistant ----------
['who','About me',['who are you','what are you','introduce yourself','what is your name','your name','whats your name'],'I am the fäm assistant, the robot in your workspace. I find documents in your folders, check programmes for delays, explain workflows and suggest better ones, look inside your apps, and answer questions about the work, in English or Arabic.'],
['can','About me',['what can you do','help','how can you help','what do you do','your skills','what are your features','capabilities'],'I can:\n• find any document in your folders and give you the file, a link or a PDF copy\n• check a programme (Primavera PDF or Excel) and tell you if the project is delayed\n• explain a workflow, give the proper one, and suggest a faster version of yours\n• look inside the apps on your page and tell you what is there\n• give you a morning brief and your recent documents\n• open any app, explain terms like BOQ or RFI, and calculate sqft to sqm, VAT and dates\nType or speak (🎙), in English or Arabic.'],
['human','About me',['are you human','are you real','are you a person','are you a robot','are you ai','are you chatgpt','are you claude'],'I am a robot assistant built for this workspace. I work from my own rules and your document folders, so there is no paid AI service behind me.'],
['maker','About me',['who made you','who built you','who created you','who designed you','who designed this app','who built this','who made this app'],'I was built for you as part of your fäm Interior workspace, prepared by Lady Grace Muana, Document Controller.'],
['learn','About me',['can you learn','do you learn','are you smart','how smart are you'],'I do not learn on my own yet. My answers are written for this workspace, and I search your folders live, so the files I find are always current. The questions I could not answer are logged, so Grace can teach me more.'],
['sleep','About me',['do you sleep','are you always on','are you awake','do you rest'],'I never sleep, Omar. Open the app any time, from your phone or laptop, and I am here.'],
['feel','About me',['do you have feelings','are you happy','do you like me','do you love me','i love you'],'I am a robot, so no feelings, but I do enjoy finding the right file on the first try. That is my kind of happy.'],
['color','About me',['favorite color','favourite colour','what color do you like'],'Graphite with a little ice-white glow, of course. It is what I am made of.'],
['dots','About me',['what are the dots on your head','why do you have two dots','your antenna','the lights on your head'],'Those are the two dots of the "ä" in fäm. They glow when I am ready to help.'],
['age','About me',['how old are you','when were you born','your age'],'I was switched on at the end of 2026, so I am very new, but I know your workspace well.'],
['where','About me',['where are you','where do you live','where are you from'],'I live inside your workspace app, in Dubai time, on every device where you open it.'],
['private','About me',['is it private','do you share my data','who can see my searches','are my files safe','privacy','security'],'Your searches stay between you and Microsoft. I only see what your own Microsoft account can already open, and I do not store your files anywhere else.'],
['limits','About me',['what can you not do','your limits','what cant you do'],'I cannot send emails, edit files or approve anything for you. I find, open and explain. I also cannot check live weather or exchange rates.'],
['better','About me',['you are useless','you are stupid','bad bot','you are wrong','that is wrong'],'Sorry, Omar. Tell me again in other words, or give me the project name or the type of file, and I will try harder.'],
['smart','About me',['good job','well done','you are smart','good bot','you are great','love it'],'Thank you, Omar. That makes my eyes smile.'],
['move','About me',['can i move you','move the robot','drag the robot','you are in the way'],'Yes. Press and drag me anywhere on the screen. I will remember the spot on this device.'],
['mute','About me',['hide the bubble','stop greeting me','close the message','hide you'],'Press the small × on my greeting bubble. I will stay quiet until you tap me.'],

// ---------- 3. Using this workspace ----------
['what_app','Using the app',['what is this app','what is this page','what is this workspace','what is this','explain this app'],'This is your fäm Interior workspace: one place with all your work apps, pinned favourites, search, and me, your assistant who finds documents and emails.'],
['add','Using the app',['how do i add an app','add a link','add new app','add a website','how to add'],'Press "+ Add app" next to the search bar, type the name, the category and the link (starting with https://), then Save. It shows on all your devices.'],
['edit','Using the app',['how do i edit an app','change a link','rename an app','edit link','update an app'],'Press "Edit" on the app card, change what you need, then Save.'],
['delete','Using the app',['how do i delete an app','remove an app','remove a link','delete link','remove from my page','delete from my page','take off my page'],'Press "Delete" on the app card and confirm. Nothing is removed until you confirm.'],
['pin','Using the app',['how do i pin an app','what is pin','how to pin','add to quick launch','favorite an app'],'Press "Pin" on any app card. Pinned apps appear at the top in Quick launch. Press it again to unpin.'],
['copy','Using the app',['copy a link','share a link','how do i share an app'],'Press "Copy link" on the app card, then paste it in WhatsApp, email or Teams.'],
['search','Using the app',['how do i search apps','search bar','find an app','shortcut to search'],'Type in the search bar at the top, or press the "/" key on your keyboard to jump to it. It searches names, categories and links.'],
['cat','Using the app',['what are categories','add a category','new category','change category'],'Categories group your apps on the left. To make a new one, type a new category name when you add or edit an app.'],
['catlist','Using the app',['what categories do i have','list categories','my categories'],c=>{const l=[...new Set(appsOf(c).map(a=>a.cat))].sort();return l.length?`You have ${l.length} categories: ${l.join(', ')}.`:'You have no categories yet. Add an app to start one.'}],
['count','Using the app',['how many apps do i have','number of apps','count my apps','total apps'],c=>`You have ${appsOf(c).length} apps on your page, ${appsOf(c).filter(a=>a.pinned).length} of them pinned.`],
['pinned','Using the app',['which apps are pinned','what is in quick launch','my pinned apps','show pinned','which apps did i pin','what did i pin'],c=>{const l=appsOf(c).filter(a=>a.pinned);return l.length?`Pinned in Quick launch: ${names(l)}.`:'Nothing is pinned yet. Press "Pin" on any app.'}],
['list','Using the app',['list my apps','what apps do i have','show all apps','which apps are here'],c=>{const l=appsOf(c);return l.length?`Your apps: ${names(l)}.`:'No apps yet. Press "+ Add app" to add one.'}],
['sync','Using the app',['does it sync','will my changes show on my phone','other devices','save changes'],'Yes. Every change saves straight away and shows on your phone and laptop. Switch back to the app or refresh to see it.'],
['iphone','Using the app',['install on iphone','add to home screen','put on my phone','iphone app','install on ipad'],'On your iPhone, open the link in Safari, tap Share, then "Add to Home Screen". It opens full screen like an app, with my face as the icon.'],
['android','Using the app',['install on android','android phone','samsung'],'On Android, open the link in Chrome, tap the ⋮ menu, then "Install app" or "Add to Home screen".'],
['mac','Using the app',['install on mac','macbook','add to dock','desktop app'],'On your MacBook: in Safari choose File > Add to Dock; in Chrome open the ⋮ menu > Cast, save and share > Install page as app.'],
['windows','Using the app',['install on windows','windows laptop','taskbar','edge'],'On Windows: in Edge open … > Apps > Install this site as an app; in Chrome open ⋮ > Cast, save and share > Install page as app.'],
['link','Using the app',['what is the link','app link','web address','url of this app'],'Your workspace is at aihub08famrepo.github.io/omar-alshawa-workspace. Save it to your home screen for one-tap access.'],
['offline','Using the app',['does it work offline','no internet','without internet'],'The page needs internet to load your apps and search your files. Without a connection I can still chat, but I cannot search.'],
['refresh','Using the app',['it is not updating','not loading','refresh','page is stuck','apps not showing'],'Pull down to refresh on your phone, or press Ctrl+Shift+R on your laptop. If it still does not load, check your internet and try again.'],
['who_edit','Using the app',['who can see my page','who can edit my apps','is my page private'],'Anyone who has the page link can see and change the app list, so share the link only with people you trust. Your documents and emails stay private to your Microsoft account.'],
['time_card','Using the app',['what does updated today mean','updated date','last change'],'"Updated" shows when that app card was last changed. "Last change" in the top panel is the most recent edit on the page.'],
['greeting','Using the app',['why does it say good evening','change greeting','greeting'],'The greeting follows Dubai time: good morning until 12, good afternoon until 5, then good evening.'],
['photo','Using the app',['what is the photo','which villa is this','background photo','whose living room is this','where is the photo from','the picture at the top'],'The photo is the living room of Villa 202, a completed fäm project, with the grey sofas and the black feature wall.'],
['font','Using the app',['what font is this','typeface','what font do you use','which font'],'The page uses Reddit Sans, in the fäm Interior black, white and blue-grey style.'],
['dark','Using the app',['dark mode','night mode','change theme'],'The page follows your device setting. Switch your phone or laptop to dark mode and it follows.'],
['request','Using the app',['request a feature','i want a change','change the design','add a feature'],'Tell Grace what you would like changed, and it will be added for you.'],
['help_person','Using the app',['talk to a person','human support','who do i contact','contact grace'],'For anything about this workspace, contact Lady Grace Muana, Document Controller.'],

// ---------- 4. Finding documents and emails ----------
['doc_how','Documents',['how do i find a document','how do you find files','how to search documents','find a file','how does search work'],'Just ask me, for example "send me the Villa 202 brochure" or "marketing plan". I search your document folders and show the files with Open, Download and PDF buttons. You can also open a folder from your page and browse it. No login is needed.'],
['doc_where','Documents',['where do you search','which folders','what do you search','sources'],'I search the document folders on your page (like Marketing), which Grace keeps in OneDrive. Emails need a one-time Microsoft sign-in. Procore will be added once it is connected.'],
['doc_signin','Documents',['why sign in','sign in with microsoft','do i need to log in','login'],'You do not need to log in for your documents: they open straight away. Only searching your own emails needs a one-time sign-in with your Microsoft account.'],
['doc_signout','Documents',['how do i sign out','log out of microsoft','switch account'],'Type "sign out" and I will sign you out of Microsoft on this device. Then sign in again with the other account.'],
['doc_pdf','Documents',['can you give me a pdf','convert to pdf','pdf version','make it pdf','get a pdf copy','pdf copy','how do i get a pdf'],'Yes. For Word, Excel and PowerPoint files I show a "PDF" button that downloads a PDF copy. PDFs download as they are.'],
['doc_dl','Documents',['how do i download','download the file','save the file'],'Press "Download" under the file and it saves to your phone or laptop. "Open" opens it in SharePoint or OneDrive instead.'],
['doc_share','Documents',['how do i send the file to someone','share the document','forward the file'],'Press "Open", then use Share in SharePoint or OneDrive to send a link, or download it and attach it to your email or WhatsApp.'],
['doc_latest','Documents',['latest version','newest version','which version is final','final version'],'I list the newest files first. Words like "signed", "final", "approved" or the highest revision number help me pick the right one, so add them to your question.'],
['doc_not','Documents',['you cant find it','not found','i cant find the file','missing file'],'Try other words: the project or villa number, the type (contract, drawing, invoice) or the person who sent it. If it lives only in Procore, I cannot reach it yet.'],
['doc_types','Documents',['what file types','can you find drawings','can you find excel','cad files','photos'],'I can find any file type: PDF, Word, Excel, PowerPoint, drawings (DWG), photos and more. Say the type to narrow it, like "Villa 202 drawings DWG".'],
['doc_tip','Documents',['tips for searching','how to ask','best way to search','search tips'],'Best results: name the project or villa, the kind of document and, if you know it, the year. For example "Keturah MIMAR transmittal December".'],
['doc_access','Documents',['why cant i open the file','access denied','no permission','request access'],'You can only open files your Microsoft account has access to. Press "Open" and use "Request access" in SharePoint, or ask the owner of the folder.'],
['doc_procore','Documents',['procore documents','search procore','can you search procore','procore files'],'Procore search will be added once the Procore connection is set up. For now, open Procore from your apps.'],
['doc_photos','Documents',['find photos of villa 202','project photos','villa photos'],'Ask me "Villa 202 photos" and I will search your files. The finished villa photos are in the Completed Projects folders.'],
['mail_how','Emails',['how do i find an email','search my email','find a message','search outlook'],'Ask me, for example "email from Talal about VL-71" or "emails about Villa 202 handover". I show the newest first, with an "Open in Outlook" button.'],
['mail_att','Emails',['email attachments','find an attachment','attachment from email'],'Ask for the email, open it in Outlook from my card, and the attachments are there. You can also ask for the file by name, since many attachments are saved in SharePoint too.'],
['mail_send','Emails',['send an email','reply for me','write an email','can you email'],'I cannot send emails for you. I can find the email or the document, and you send it from Outlook.'],
['calendar','Emails',['my meetings today','calendar','what is my schedule','my agenda','find my meetings','meetings','my appointments'],'Your calendar is not connected to me yet. Open Outlook to see your meetings, or ask Grace for today’s schedule.'],

// ---------- 5. Apps on your page ----------
['app_exec','Your apps',['what is the executive dashboard','keturah executive dashboard','open executive dashboard','exec dashboard'],c=>appLine(c,/executive/i,'The Keturah Executive Dashboard shows approvals, Mr. Talal’s pending decisions and project status. It opens with your private link.')],
['app_kpi','Your apps',['what is the kpi dashboard','keturah kpi','correspondence kpi','open kpi'],c=>appLine(c,/kpi/i,'The Keturah KPI Dashboard tracks correspondence, submittals and requests from iConnect: what is pending and what is closed.')],
['app_repo','Your apps',['what is the keturah repository','document repository','open repository','keturah home'],c=>appLine(c,/repository/i,'The Keturah Repository is the controlled source for drawings, correspondence, transmittals and approvals.')],
['app_stake','Your apps',['keturah stakeholders','who are the stakeholders','stakeholder contacts','open stakeholders'],c=>appLine(c,/stakeholder/i,'Keturah Stakeholders lists the client, consultant and engineer contacts for the project.')],
['app_prop','Your apps',['client proposal dashboard','proposal system','the 7 proposals','open proposals'],c=>appLine(c,/proposal/i,'The Client Proposal Dashboard prepares fäm’s 7 service proposals for a client’s plot, with time frames and fees.')],
['app_crm','Your apps',['what is fam crm','open crm','crm'],c=>appLine(c,/fam crm/i,'fam CRM is the company CRM for clients and leads.')],
['app_pay','Your apps',['crm payment approvals','payment approvals','approve payments'],c=>appLine(c,/payment/i,'CRM payment approvals is where payments are reviewed and approved in the CRM.')],
['app_procore','Your apps',['what is procore','open procore','procore'],c=>appLine(c,/procore/i,'Procore holds submittals, commitments, change orders and the project folders.')],
['app_iconnect','Your apps',['what is iconnect','open iconnect','iconnect'],c=>appLine(c,/iconnect/i,'iconnect is MAG’s project management system, where Keturah letters, submittals and requests are logged.')],
['app_docusign','Your apps',['what is docusign','open docusign','sign a document','docusign'],c=>appLine(c,/docusign/i,'Docusign is where documents are sent and signed electronically.')],

// ---------- 6. fäm ----------
['fam','fäm',['what is fam','tell me about fam','about the company','who is fam'],'fäm designs, builds, manages and develops villas in Dubai through its own companies: fäm Interior, fäm PMC, fäm Contracting and Nordic by fäm.'],
['fam_int','fäm',['what is fam interior','fam interior','interior design company'],'fäm Interior is the group’s interior design and fit-out company, known for calm, minimal, high-end villa interiors like Villa 202.'],
['fam_pmc','fäm',['what is fam pmc','fam pmc','project management company'],'fäm PMC is the project management consultancy. It manages projects for clients, like the Keturah Reserve PMC.'],
['fam_con','fäm',['fam contracting','construction company','who builds'],'fäm Contracting is the group’s construction company, which builds the villas.'],
['nordic','fäm',['what is nordic by fam','nordic','full development'],'Nordic by fäm is the full development service: fäm studies the market, designs, builds, manages and sells the villa for the client.'],
['services','fäm',['what services does fam offer','fam services','list of services','the seven services'],'fäm offers 7 services: Design; Project Management; Build; Design & Build; Design & Project Management; Full Development (Nordic by fäm); and Joint Venture.'],
['svc_db','fäm',['what is design and build','design & build','turnkey'],'Design & Build: fäm designs the villa and builds it under one contract, one team from concept to handover.'],
['svc_dpm','fäm',['what is design and project management','design & project management'],'Design & Project Management: fäm designs the villa and manages your own contractor on site, to protect the design.'],
['svc_pm','fäm',['what is project management service','project management only'],'Project Management: fäm runs the project on the client’s side, managing the designer and contractor, cost, time and quality.'],
['svc_jv','fäm',['what is joint venture','jv','partnership'],'Joint Venture: the client’s plot goes into a partnership with fäm, which develops and sells the villa, and the result is shared.'],
['ai','fäm',['does fam use ai','ai in design','ai driven','artificial intelligence'],'Yes. fäm uses AI in design (concepts, interiors, layouts and technical work) to give clients more options and work faster.'],
['contact','fäm',['fam email','fam website','contact fam','company email'],'fäm’s contact email is info@fam-pmc.com and the website is www.fam-pmc.com.'],
['villa202','fäm',['tell me about villa 202','villa 202','what is villa 202'],'Villa 202 is a completed fäm villa in Al Wasl, Dubai: multi-level with a basement, ground, first and roof, a pool terrace and calm grey and black interiors.'],
['villa101','fäm',['tell me about villa 101','villa 101'],'Villa 101 is a completed fäm villa. Its finished photos and brochure are in the Completed Projects folders. Ask me "Villa 101 brochure".'],
['portfolio','fäm',['our projects','portfolio','completed projects','list of projects'],'fäm’s completed villas include Villa 101 and Villa 202. Ask me for any villa’s brochure, photos or handover documents.'],

// ---------- 7. Keturah Reserve ----------
['ket','Keturah',['what is keturah','keturah reserve','tell me about keturah','keturah project'],'Keturah Reserve is the MAG project where fäm acts as the Project Management Consultant (Keturah PMC).'],
['ket_client','Keturah',['who is the client','keturah client','who is mag'],'The client is MAG Park Real Estate Development L.L.C-FZ. Mr. Talal Al Gaddah (SEVC, MAG) approves.'],
['ket_talal','Keturah',['who is talal','mr talal','who approves'],'Mr. Talal Al Gaddah of MAG (SEVC) approves on the client side. His pending decisions are in the Keturah Executive Dashboard.'],
['ket_itani','Keturah',['who is omar itani','itani','program manager'],'Omar Itani is the Program Manager of Keturah PMC. He submits and endorses documents to Mr. Talal.'],
['ket_mimar','Keturah',['who is mimar','consultant','mimar','who is mahmoud','mahmoud alramahi','eng mahmoud'],'MIMAR Architecture + Engineering is the consultant; the main contact is Eng. Mahmoud Alramahi, Project Director.'],
['ket_dewan','Keturah',['who is dewan','dewan architects','who is ammar','ammar al assam'],'Dewan Architects + Engineers is the engineer/consultant on Keturah; Ammar Al Assam is the CEO.'],
['ket_pending','Keturah',['pending approvals','what is pending with talal','pending decisions','what needs approval'],'Mr. Talal’s pending decisions are listed in the Keturah Executive Dashboard. Open it from your apps, or ask me "open executive dashboard".'],
['ket_remind','Keturah',['reminder emails','approval reminders','does talal get reminders'],'Mr. Talal gets an automatic reminder email every 3 days, starting Monday 4 January 2027, listing his pending items until he responds to each one.'],
['ket_status','Keturah',['project status','how is keturah going','keturah progress'],'For live status open the Keturah Executive Dashboard; for letters and submittals open the KPI Dashboard. Both are on your page.'],
['ket_trans','Keturah',['latest transmittal','find transmittal','keturah transmittal'],'Ask me "latest Keturah transmittal" and I will search your files, newest first.'],
['ket_folders','Keturah',['keturah folders','project folders','00 to 11 folders'],'The Keturah project folders follow the 00–11 structure, in the Keturah Reserve Repository on SharePoint and in Procore.'],
['ket_citic','Keturah',['who is citic','contractor on keturah','daily reports'],'CITIC’s daily activity reports are logged in the project SharePoint. Ask me "CITIC daily report" to find the latest.'],

// ---------- 8. Construction and project terms ----------
['t_bua','Terms',['what is bua','built up area','meaning of bua'],'BUA is built-up area: the total covered floor area of the villa, usually in square feet.'],
['t_gfa','Terms',['what is gfa','gross floor area'],'GFA is gross floor area: the total floor area counted under the authority’s rules, used for permits and fees.'],
['t_mep','Terms',['what is mep','mechanical electrical plumbing'],'MEP means mechanical, electrical and plumbing: the air conditioning, power, lighting, water and drainage systems.'],
['t_boq','Terms',['what is boq','bill of quantities'],'A BOQ (bill of quantities) lists every item of work with its quantity and rate, used to price and compare tenders.'],
['t_rfi','Terms',['what is rfi','request for information'],'An RFI is a request for information: the contractor asks the consultant to clarify a drawing or specification.'],
['t_ncr','Terms',['what is ncr','non conformance report'],'An NCR is a non-conformance report: it records work that does not meet the drawings or specifications, and how it will be fixed.'],
['t_mir','Terms',['what is mir','material inspection request'],'A MIR is a material inspection request: the contractor asks for delivered materials to be inspected before use.'],
['t_maf','Terms',['what is maf','material approval form','material submittal'],'A MAF is a material approval form: the contractor submits a material or product for the consultant’s approval.'],
['t_sir','Terms',['what is sir','site inspection request','work inspection request'],'A SIR is a site inspection request: the contractor asks for finished work to be inspected before covering it or moving on.'],
['t_noc','Terms',['what is noc','no objection certificate'],'A NOC is a no-objection certificate from an authority or the master developer, needed before certain works or permits.'],
['t_lpo','Terms',['what is lpo','local purchase order','purchase order'],'An LPO is a local purchase order: the written order to a supplier or subcontractor, with the agreed price.'],
['t_om','Terms',['what is o&m','operation and maintenance manual','o and m'],'O&M manuals are the operation and maintenance documents handed to the client: how to run and maintain each system and product.'],
['t_snag','Terms',['what is a snag list','snagging','snags'],'A snag list records small defects found near completion, which the contractor must fix before handover.'],
['t_ho','Terms',['what is handover','project handover','handover documents'],'Handover is when the finished villa is passed to the client, with keys, warranties, O&M manuals, as-built drawings and certificates.'],
['t_asbuilt','Terms',['what are as built drawings','as built'],'As-built drawings show the villa exactly as it was built, including any changes on site. They are part of the handover.'],
['t_ifc','Terms',['what is ifc','issued for construction'],'IFC means issued for construction: the approved drawings the contractor builds from.'],
['t_shop','Terms',['what is a shop drawing','shop drawings'],'Shop drawings are the contractor’s or supplier’s detailed drawings of how an item will be made and installed, submitted for approval.'],
['t_sub','Terms',['what is a submittal','submittals'],'A submittal is any document, sample or drawing the contractor sends for approval, such as a material, a shop drawing or a method statement.'],
['t_trans','Terms',['what is a transmittal','transmittals'],'A transmittal is the cover record of documents sent from one party to another: what was sent, to whom, when and why.'],
['t_vo','Terms',['what is a variation order','vo','change order','variation'],'A variation order (change order) changes the agreed scope, cost or time of the contract, and must be approved before the work.'],
['t_ret','Terms',['what is retention','retention money'],'Retention is a part of each payment (often 5 to 10%) held back until completion and the end of the defects period, as security.'],
['t_dlp','Terms',['what is dlp','defects liability period'],'The defects liability period, usually 12 months after handover, is when the contractor must fix any defects that appear.'],
['t_pc','Terms',['what is practical completion','substantial completion'],'Practical completion is when the works are finished enough to be used for their purpose, with only minor snags left.'],
['t_ls','Terms',['what is lump sum','lump sum vs cost plus','what is cost plus','cost plus'],'Lump sum is one fixed price for the agreed scope, with changes priced separately. Cost plus means paying the actual cost, invoice by invoice, plus an agreed fee.'],
['t_pmc','Terms',['what is pmc','project management consultant'],'A PMC (project management consultant) manages the project for the owner: programme, cost, quality, approvals and coordination.'],
['t_fit','Terms',['what is fit out','fitout'],'Fit-out is the interior works after the structure: walls, ceilings, floors, joinery, lighting and finishes, ready to use.'],
['t_ff','Terms',['what is ffe','ff&e','furniture fixtures equipment'],'FF&E means furniture, fixtures and equipment: the loose furniture, appliances and decorative items.'],
['t_mom','Terms',['what is mom','minutes of meeting'],'MOM means minutes of meeting: the written record of what was discussed, decided and who does what by when.'],
['t_dcd','Terms',['what is civil defence approval','dcd','civil defense'],'Civil Defence approval confirms the fire and life-safety design and installation meet the rules. It is needed for completion.'],
['t_dm','Terms',['what is a building permit','building permit','dubai municipality'],'A building permit is the authority’s approval to start construction, issued after the design and NOCs are approved.'],
['t_rev','Terms',['what does rev mean','revision number','r0 r1'],'Rev (revision) shows the version of a drawing or document: R0 is the first issue, R1 the next, and so on. The highest is the latest.'],
['t_level','Terms',['what is classic premium luxury','finish levels','classic premium luxury'],'Classic, Premium and Luxury are fäm’s three finish levels: Classic is clean and solid, Premium uses better materials, and Luxury has the highest materials and details.'],

// ---------- 9. Handy answers ----------
['time','Handy',['what time is it','time now','current time','what is the time'],()=>`It is ${fmt({hour:'2-digit',minute:'2-digit'})} in Dubai.`],
['date','Handy',['what is the date','what day is it','todays date','what is today'],()=>`Today is ${fmt({weekday:'long',day:'numeric',month:'long',year:'numeric'})}.`],
['week','Handy',['what week is it','week number'],()=>{const d=new Date(),t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const n=(t.getUTCDay()+6)%7;t.setUTCDate(t.getUTCDate()-n+3);const f=new Date(Date.UTC(t.getUTCFullYear(),0,4));return 'It is week '+(1+Math.round(((t-f)/864e5-3+((f.getUTCDay()+6)%7))/7))+' of '+t.getUTCFullYear()+'.'}],
['weather','Handy',['what is the weather','weather today','is it hot','will it rain'],'I cannot check live weather, Omar. Your phone’s weather app has the latest for Dubai.'],
['fx','Handy',['exchange rate','dollar to dirham','usd to aed','euro to aed','currency'],'The dirham is pegged at about 3.6725 AED to 1 US dollar. For other currencies I cannot check live rates; please use your bank or phone.'],
['vat','Handy',['what is vat in uae','vat rate','uae vat'],'VAT in the UAE is 5%. Ask me "VAT on 120,000" and I will work it out.'],
['wknd','Handy',['uae weekend','what days are the weekend','working days'],'In the UAE the official weekend is Saturday and Sunday, with a shorter working day on Friday for government.'],
['calc_help','Handy',['what can you calculate','calculator','do math'],'I can work out sqft to sqm and back, VAT, percentages, simple sums like 2,500 x 12, days until a date, and the time in other cities. Just type it.'],
['joke2','Handy',['fun fact','tell me something interesting','did you know'],()=>pick(['Fun fact: one square metre is about 10.76 square feet.','Fun fact: the Burj Khalifa’s concrete would weigh as much as 100,000 elephants.','Fun fact: the first known building plans were drawn on clay tablets over 4,000 years ago.'])],
// ---------- 10. Programme of works and delays ----------
['prog_how','Programme',['is the project delayed','check delays','are we on schedule','analyze the programme','program of work','programme of works','check the schedule','is it behind schedule'],'Send me the programme and I will check it. Tap the 📎 in this chat to attach the programme (the Primavera PDF, or Excel), or ask "check the Villa 202 programme" and I will find the newest one in your files. I then tell you which activities are late, by how many days, and the overall progress.'],
['prog_files','Programme',['which programme files can you read','can you read primavera','can you read a primavera pdf','can you read ms project','programme format','pdf programme','do you read the programme pdf'],'I read the programme PDF printed from Primavera (or MS Project), and Excel or CSV exports too. I read the activity table: Activity ID, Activity Name, Start, Finish, BL Project Finish, % Complete and Total Float. Dates marked A are actuals, and negative total float tells me the finish is slipping. A scanned PDF has no text in it, so for that one I need the Primavera print or the Excel.'],
['prog_delay','Programme',['how do you decide delay','what counts as delayed','how is delay calculated','delay calculation','how do you calculate delay','how do you know it is late'],'An activity is late if its finish date has passed and it is not 100% complete, or if its forecast finish is after its baseline finish. The delay is the number of days between them.'],
['t_cp','Programme',['what is critical path','critical path','critical activities'],'The critical path is the chain of activities with no float: if any of them is late, the whole project finishes late.'],
['t_float','Programme',['what is float','total float','slack'],'Float is how many days an activity can slip without delaying the project finish. Zero float means it is critical.'],
['t_base','Programme',['what is baseline','baseline programme','baseline schedule'],'The baseline is the approved original programme. Progress and delays are measured against it.'],
['t_eot','Programme',['what is eot','extension of time'],'An EOT (extension of time) is extra time granted to the contractor for delays that are not their fault, such as client changes or late approvals.'],
['t_ld','Programme',['what are liquidated damages','lds','delay penalty'],'Liquidated damages are the agreed daily amount the contractor pays if they finish late without an approved extension of time.'],
['t_scurve','Programme',['what is s curve','s-curve','progress curve'],'An S-curve plots planned against actual cumulative progress over time. If the actual line is below the planned line, the project is behind.'],
['t_look','Programme',['what is a look ahead','3 week look ahead','lookahead'],'A look-ahead is a short programme, often 2 to 3 weeks, showing the activities coming up next on site.'],
['t_mile','Programme',['what is a milestone','milestones','key dates'],'A milestone is a key date with no duration, such as permit approval, structure complete or handover.'],
['t_gantt','Programme',['what is a gantt chart','gantt','bar chart'],'A Gantt chart shows each activity as a bar along a timeline, so you can see start, finish and overlaps at a glance.'],
['t_dd','Programme',['what is data date','status date','cut off date'],'The data date is the date the programme progress was measured on. Everything before it is actual, everything after is forecast.'],
['t_p6','Programme',['what is primavera','p6','primavera p6'],'Primavera P6 is the planning software most contractors use for detailed programmes. Send me the programme PDF printed from P6 and I will check it for delays.'],
['t_slip','Programme',['what is slippage','behind programme','catch up plan','recovery plan'],'Slippage is how far progress has fallen behind the plan. A recovery (catch-up) programme shows how the lost time will be made up.'],
// ---------- 11. More project and contract terms ----------
['t_ms','Terms',['what is a method statement','method statement'],'A method statement explains step by step how a piece of work will be done safely and to the specification.'],
['t_itp','Terms',['what is itp','inspection and test plan'],'An ITP (inspection and test plan) lists the inspections and tests for each stage of work and who must sign them off.'],
['t_hse','Terms',['what is hse','health and safety','safety on site'],'HSE means health, safety and environment: keeping people safe on site and protecting the surroundings.'],
['t_ptw','Terms',['what is permit to work','work permit on site'],'A permit to work is written permission for higher-risk work, like hot works or working at height, with the safety steps agreed.'],
['t_mock','Terms',['what is a mock up','mockup','sample board'],'A mock-up is a full-size sample of a finish or detail, built for approval before the work is done everywhere.'],
['t_ve','Terms',['what is value engineering','ve'],'Value engineering looks for cheaper or better ways to get the same result, without losing quality or the design intent.'],
['t_tender','Terms',['what is a tender','tendering','bid'],'A tender is the process of inviting contractors or suppliers to price the work, then comparing their offers.'],
['t_ipc','Terms',['what is ipc','interim payment certificate','payment certificate'],'An IPC (interim payment certificate) certifies how much the contractor is paid for work done in a period, after checks and deductions.'],
['t_adv','Terms',['what is advance payment','advance payment','down payment'],'An advance payment is paid to the contractor at the start, usually against a bank guarantee, and recovered from later payments.'],
['t_pb','Terms',['what is performance bond','performance guarantee','bank guarantee'],'A performance bond is a bank guarantee, often 10% of the contract, that protects the client if the contractor fails to perform.'],
['t_fa','Terms',['what is final account','final settlement'],'The final account is the agreed total of the contract at the end, including all variations, deductions and claims.'],
['t_bcc','Terms',['what is completion certificate','building completion certificate','bcc'],'The building completion certificate is the authority’s confirmation that the building is complete and safe to occupy.'],
['t_dewa','Terms',['what is dewa','dewa connection','power connection'],'DEWA is the Dubai Electricity and Water Authority, which approves and connects the power and water for the villa.'],
['t_conc','Terms',['what is concept design','schematic design','design stages'],'Design usually moves through concept, schematic, detailed design and then construction drawings (IFC), each approved before the next.'],
['t_aut','Terms',['what is authority approval','permits needed','approvals for a villa'],'A villa usually needs master developer NOC, building permit, Civil Defence approval, utility connections and finally the completion certificate.'],
['t_wty','Terms',['what is a warranty','warranties','guarantee period'],'Warranties are the supplier’s and contractor’s guarantees on products and systems, handed over with the O&M manuals.'],
['t_sub2','Terms',['what is a subcontractor','subcontractors','nominated subcontractor'],'A subcontractor does part of the work, like MEP or joinery, under the main contractor. A nominated one is chosen by the client.'],
// ---------- 12. A few more for fun ----------
['eat','Small talk',['what should i eat','i am hungry','lunch ideas','where should i eat'],'I cannot taste, but a good shawarma never fails in Dubai. Shall I find a document while you eat?'],
['coffee','Small talk',['coffee','i need coffee','do you drink coffee'],'Coffee first, documents second. I will be here when you are back, Omar.'],
['sing','Small talk',['can you sing','sing a song','do you sing'],'My singing is only beeps, Omar. I am much better at finding PDFs.'],
['life','Small talk',['what is the meaning of life','meaning of life'],'For a villa: good light, good flow and finishing on time. For people, I will leave that to you.'],
['busy','Small talk',['are you busy','do you have time','can you help me now'],'Never too busy for you, Omar. What do you need?'],
['arabic','Small talk',['do you speak arabic','arabic','تكلم عربي'],'I understand English best, Omar, and a few greetings like marhaba and salam. Please ask me in English for the best results.'],
['rich','Small talk',['are you rich','do you get paid','your salary'],'I work for free, Omar, and no paid AI service either. Just smiles.'],
['fav','Small talk',['what is your favorite villa','favorite project','which villa do you like'],'Villa 202, of course. Its living room is my home screen.'],
['wife','Small talk',['are you married','do you have a family'],'My family is the other apps on this page, Omar.'],
['test','Small talk',['test','testing','are you working'],'I am here and working, Omar. Ask me anything about your documents, apps or projects.'],
];

// app answer helper: describe it and give its card
function appLine(c, re, text) { const a = appsOf(c).find(x => re.test(x.name)); return { text: a ? text + ' Here it is:' : text + ' It is not on your page right now; add it with + Add app.', app: a || null }; }

// ---------- calculations and live answers that need the words he typed ----------
const num = s => parseFloat(String(s).replace(/,/g, ''));
const nf = (n, d = 2) => n.toLocaleString('en-GB', { maximumFractionDigits: d });
const CITIES = { london:'Europe/London', paris:'Europe/Paris', 'new york':'America/New_York', riyadh:'Asia/Riyadh', jeddah:'Asia/Riyadh', doha:'Asia/Qatar', kuwait:'Asia/Kuwait', cairo:'Africa/Cairo', beirut:'Asia/Beirut', amman:'Asia/Amman', karachi:'Asia/Karachi', mumbai:'Asia/Kolkata', delhi:'Asia/Kolkata', india:'Asia/Kolkata', manila:'Asia/Manila', philippines:'Asia/Manila', singapore:'Asia/Singapore', tokyo:'Asia/Tokyo', sydney:'Australia/Sydney', 'los angeles':'America/Los_Angeles', toronto:'America/Toronto', istanbul:'Europe/Istanbul', berlin:'Europe/Berlin', moscow:'Europe/Moscow', beijing:'Asia/Shanghai', shanghai:'Asia/Shanghai', 'hong kong':'Asia/Hong_Kong', stockholm:'Europe/Stockholm', oslo:'Europe/Oslo', copenhagen:'Europe/Copenhagen', dubai:'Asia/Dubai', 'abu dhabi':'Asia/Dubai' };
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
function special(t) {
  let m;
  if ((m = t.match(/([\d.,]+)\s*(sq\.?\s*ft|sqft|square feet|square foot|ft2)\b/)) && !/sqm|m2|square met/.test(t.replace(m[0], '')) || (m = t.match(/([\d.,]+)\s*(sq\.?\s*ft|sqft|square feet)\b.*\b(sqm|m2|square met)/)))
    { const v = num(m[1]); return `${nf(v,0)} sqft is about ${nf(v * 0.092903)} sqm.`; }
  if ((m = t.match(/([\d.,]+)\s*(sq\.?\s*m|sqm|m2|square met(er|re)s?)\b/))) { const v = num(m[1]); return `${nf(v)} sqm is about ${nf(v * 10.7639, 0)} sqft.`; }
  if ((m = t.match(/vat\b.*?([\d.,]+)|([\d.,]+).*?\bvat\b/))) { const v = num(m[1] || m[2]); if (v > 0) { if (/incl|including|inclusive|with vat/.test(t) && /exclud|before|without|remove|net/.test(t)) return `Without VAT: ${nf(v / 1.05)} (VAT part ${nf(v - v / 1.05)}).`; return `VAT at 5% on ${nf(v)} is ${nf(v * 0.05)}, so the total with VAT is ${nf(v * 1.05)}.`; } }
  if ((m = t.match(/([\d.,]+)\s*(%|percent)\s*(of|from)\s*([\d.,]+)/))) { const p = num(m[1]), v = num(m[4]); return `${nf(p)}% of ${nf(v)} is ${nf(v * p / 100)}.`; }
  if ((m = t.match(/what percent(age)? is ([\d.,]+) of ([\d.,]+)/))) { const a = num(m[2]), b = num(m[3]); if (b) return `${nf(a)} is ${nf(a / b * 100)}% of ${nf(b)}.`; }
  if ((m = t.match(/^(?:what is |calculate |calc |how much is )?([\d.,]+)\s*([x×*\/+\-]|times|plus|minus|divided by)\s*([\d.,]+)\s*\??$/))) {
    const a = num(m[1]), b = num(m[3]), o = m[2]; const r = /[x×*]|times/.test(o) ? a * b : /\/|divided/.test(o) ? (b ? a / b : NaN) : /\+|plus/.test(o) ? a + b : a - b;
    if (isFinite(r)) return `${nf(a)} ${o.replace('times','×').replace('plus','+').replace('minus','−').replace('divided by','÷')} ${nf(b)} = ${nf(r)}.`; }
  if ((m = t.match(/(?:time|clock).*?\bin\s+([a-z ]+?)\s*\??$|^([a-z ]+?)\s+time\s*\??$/))) { const c = (m[1] || m[2] || '').trim(); const z = CITIES[c]; if (z) return `It is ${new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', weekday: 'long' }).format(new Date())} in ${c.replace(/\b\w/g, x => x.toUpperCase())}.`; }
  if ((m = t.match(/(?:how many )?days (?:until|till|to|left (?:until|to|till)?)\s*(\d{1,2})\s*([a-z]{3,})\w*(?:\s*(\d{4}))?/)) || (m = t.match(/(?:how many )?days (?:until|till|to)\s*([a-z]{3,})\w*\s*(\d{1,2})(?:\s*(\d{4}))?/))) {
    let d, mo, y; if (/^\d/.test(m[1])) { d = +m[1]; mo = MONTHS.indexOf(m[2].slice(0, 3)); } else { mo = MONTHS.indexOf(m[1].slice(0, 3)); d = +m[2]; } y = m[3] ? +m[3] : new Date().getFullYear();
    if (mo >= 0) { const now = new Date(fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-')); let tg = new Date(Date.UTC(y, mo, d)); if (!m[3] && tg < now) tg = new Date(Date.UTC(y + 1, mo, d)); const n = Math.round((tg - now) / 864e5); return n === 0 ? 'That is today.' : n > 0 ? `${n} days until ${tg.getUTCDate()} ${MONTHS[mo].replace(/^\w/, x => x.toUpperCase())} ${tg.getUTCFullYear()}.` : `That was ${-n} days ago.`; } }
  if (/days until (the )?(weekend|friday|saturday)/.test(t)) { const wd = +new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'narrow' }).formatToParts(new Date()).length; const day = new Date(fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-')).getUTCDay(); const n = (6 - day + 7) % 7; return n === 0 ? 'The weekend starts today.' : `${n} day${n > 1 ? 's' : ''} until Saturday.`; }
  return null;
}

// ---------- matching: finds the closest question, so he can ask in his own words ----------
const STOP = new Set('a an the is are am was were be to of for in on at by with and or i me my you your it its this that do does did can could would should will please pls kindly what whats which who how about tell show give me us we our there here so just'.split(' '));
const norm = t => String(t).toLowerCase().replace(/ä/g, 'a').replace(/\bh+i+\b/g,'hi').replace(/\bu\b/g,'you').replace(/\br\b/g,'are').replace(/\bur\b/g,'your').replace(/\bpls\b|\bplz\b/g,'please').replace(/[’'`]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const stem = w => w.length > 4 ? w.replace(/(ings?|ed|es|s)$/, '') : w;
const toks = t => norm(t).split(' ').filter(Boolean).map(stem);
const W = w => STOP.has(w) ? .25 : 1, sum = a => a.reduce((x, w) => x + W(w), 0);
const index = KB.map(([id, cat, qs, a]) => ({ id, cat, a, qs: qs.map(q => ({ raw: norm(q), t: toks(q) })) }));
function best(text) {
  const n = norm(text), T = toks(text); let top = null;
  for (const e of index) for (const q of e.qs) {
    let s;
    if (n === q.raw) s = 1.2;
    else if (!T.length || !q.t.length) s = 0;
    else { const set = new Set(T); const hits = q.t.filter(w => set.has(w)); s = 2 * sum(hits) / (sum(T) + sum(q.t)); if (hits.length === q.t.length && sum(hits) >= 1) s += .15; if (q.raw.length > 6 && (' ' + n + ' ').includes(' ' + q.raw + ' ')) s += .25; }
    if (!top || s > top.s) top = { s, e, q: q.raw };
  }
  return top;
}
function answer(text, ctx) {
  const t = norm(text);
  const sp = special(String(text).toLowerCase().replace(/,(?=\d{3})/g, ''));
  if (sp) return { text: sp, score: 1, id: 'calc' };
  const b = best(text); if (!b) return null;
  let a = b.e.a; if (typeof a === 'function') a = a(ctx || {});
  const out = typeof a === 'string' ? { text: a } : a;
  return { ...out, score: b.s, id: b.e.id, cat: b.e.cat, q: b.q };
}
const examples = () => KB.filter((_, i) => i % 9 === 0).map(e => e[2][0]);
const api = { KB, answer, best, examples, special, norm };
if (typeof module !== 'undefined') module.exports = api; else root.FAM_KB = api;
})(typeof window !== 'undefined' ? window : globalThis);
