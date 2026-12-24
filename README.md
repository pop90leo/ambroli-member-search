# Ambroli Marathi Church – Family Registration

Phone-friendly family registration website hosted on GitHub Pages, with a separate Google Sheets database.

## How storage works

1. Volunteers open the website on their phones and submit family registrations.
2. The website sends the submission to a separate Google Apps Script backend.
3. The backend writes the family and member rows into a **new spreadsheet** called **Ambroli Church – Family Registration**.
4. Every new family and member row is marked **PENDING** automatically.
5. The church administrator opens that separate spreadsheet in the Google Sheets mobile app, checks the details, and changes the Verification Status to **APPROVED** or **REJECTED**. The administrator can fill in Verified By and Verified At as well.
6. The administrator can export the sheet to Excel/CSV when needed.

The GitHub repository contains website code only. **No member names, phone numbers, addresses, or registration records are stored in GitHub.**

## Data separation

- The existing membership spreadsheet is used only to check approved member names.
- The existing membership spreadsheet is never edited.
- New submissions go only into the new registration spreadsheet.
- Keep the new registration spreadsheet private and share it only with authorised church administrators.

## One-time setup

1. Open [Google Apps Script](https://script.google.com/) and create a **new standalone project** called "Ambroli Family Registration".
2. Copy `AppsScript/Code.gs` from this repository into the new project's `Code.gs`. Do not use the existing church Apps Script project.
3. Run `setupRegistrationDatabase()` once and approve the Google permissions. It creates the new registration spreadsheet and logs its URL. Save that URL.
4. Deploy → New deployment → **Web app**. Choose **Execute as: Me** and **Who has access: Anyone** so volunteers can submit without signing in.
5. Copy the deployed Web App URL ending in `/exec`.
6. Replace `PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE` in `index.html` with the deployed URL and commit the change.
7. In GitHub repository Settings → Pages, set the source to **GitHub Actions**. The included workflow publishes the site.

The one-time backend deployment needs to be completed by the Google account owner. After that, volunteers and administrators can use the website and Google Sheets app from their phones.

## Security note

The public form endpoint is open to submissions. This initial version validates living member names against the existing approved membership list, but it does not yet include CAPTCHA, volunteer sign-in, or identity verification. Do not expose the registration spreadsheet publicly. Before wide distribution, consider adding an access code or CAPTCHA and stronger abuse controls.
