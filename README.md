# Ambroli Marathi Church – Family Registration

A standalone GitHub Pages form with a separate Google Apps Script backend.

## Data separation and permissions

- Existing membership spreadsheet ID is configured in `AppsScript/Code.gs`.
- The backend only reads `MemberDirectory` column B and approved `Members` rows (name in column B, status in column D).
- New registrations are written to a separate spreadsheet created by `setupRegistrationDatabase()`.
- The existing membership spreadsheet is never edited by this project.

## One-time administrator setup

1. Open [Google Apps Script](https://script.google.com/) and create a **new standalone project** named "Ambroli Family Registration".
2. Copy the contents of `AppsScript/Code.gs` into the project's `Code.gs`. Do not paste it into the existing church Apps Script project.
3. Run `setupRegistrationDatabase()` once and approve the requested Google permissions. This creates a new spreadsheet and logs its URL. Keep that URL for the registration administrator.
4. Deploy → New deployment → Select type **Web app**.
5. Execute as: **Me**. Who has access: **Anyone** (the public form needs to submit without Google sign-in). Copy the deployed Web App URL ending in `/exec`.
6. In `index.html`, replace `PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE` with that URL and commit the change.
7. Open the GitHub repository Settings → Pages. Set Build and deployment source to **GitHub Actions**. The included workflow then deploys the site.

## Important security note

The web app is publicly reachable to allow church members to submit. It validates living names on the server against the existing register, but this initial version does not implement identity verification or CAPTCHA. Do not publish the new registration spreadsheet. Restrict spreadsheet sharing to church administrators. For a public launch, consider adding an access code or CAPTCHA and abuse controls.

## Sheets created

- `FamilyGroups`: one row per submitted family.
- `FamilyMembers`: one row per person in a family.

The Apps Script backend never writes to the existing membership spreadsheet.
