# Omar AlShawa Workspace (fäm Interior)

Live app for Mr. Omar AlShawa, published from AI Hub (aihub08famrepo) on GitHub Pages. Opens with no login.

## Files
- `index.html` – the workspace (apps, document folders, the fäm assistant robot)
- `folders.js` – document folders and files (open, download, PDF) with no login
- `kb.js` – the robot's 200+ prepared questions and answers
- `prog.js` – programme check (Primavera PDF, Excel, CSV): delayed or not
- `workflow.js` – workflows: explain, the proper workflow, and a better version of any workflow
- `ar.js` – Arabic understanding and replies
- `famlog.js` – activity log (the same file goes into every AI Hub app)
- `log.html` – activity log viewer for Grace (PIN)
- `config.js` – the back-end link
- `apps-script/Code.gs` – back end (Google Sheet + Apps Script, AI Hub Google account)

## Back end, once
1. Google Sheet "Omar AlShawa Workspace" under the AI Hub Google account; Apps Script = `apps-script/Code.gs`; run `setup()`.
2. Deploy as web app (Execute as Me, access Anyone); put the /exec link in `config.js`.
3. Script properties: `ADMIN_PIN`; `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT` from a Microsoft app registration (Web platform, redirect URI = the /exec link, delegated Files.Read.All, Sites.Read.All, User.Read, offline_access).
4. Open `<exec link>?action=connect&pin=ADMIN_PIN` and sign in with the Microsoft account that owns the folders.
5. Add each OneDrive/SharePoint folder to the workspace with + Add app (paste the folder link).
6. Procore (optional): `PROCORE_CLIENT_ID`, `PROCORE_CLIENT_SECRET`, `PROCORE_COMPANY_ID`, then `?action=procoreconnect&pin=ADMIN_PIN`.

Anyone with the workspace link can open it and its folders, by design (no login).
