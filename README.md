# MTI Staff Dashboard

One installable app for training executives, marketing executives and directors.

| Section | What it does |
|---|---|
| Overview | Sales vs target, registered vs attended, live pax, open leads, reminders, pending receipts |
| Intakes & live pax | Every class with registered/attended counters (+/−), seats filled, status, payment, catering |
| Trainer schedule | Month calendar by trainer (replaces the Excel), flags double-booked trainers, export to CSV |
| Invoice & quotation | Create quotations/invoices from a class or CRM lead, auto numbering, print or save as PDF |
| Sales vs target | Monthly and per-course sales vs yearly target, 2024–2026 year-on-year achievement |
| CRM leads | Drag-and-drop board: New → Contacted → Quotation sent → Negotiation → Won / Lost |
| Reminders | Automatic: postpone decision 7 days before class, payment, catering, petty cash receipts. Manual: monthly slides, meetings |
| Petty cash | Pending receipts per staff with one-click WhatsApp reminder, export report |
| Settings & data | Company details, courses, trainers, staff, Excel (CSV) import, backup/restore |

Everything is free: the app is static files (host on GitHub Pages) and the data lives in a free Supabase database.

## One-time setup (about 20 minutes)

### 1. Create the database (Supabase, free)
1. Sign up at https://supabase.com and click **New project**. Pick region **Southeast Asia (Singapore)**. Save the database password somewhere safe.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, click **Run**.
3. Open **Authentication → Sign In / Providers**, keep **Email** on and turn **off** "Allow new users to sign up" (so only staff you add can get in).
4. Open **Authentication → Users → Add user → Create new user** for each staff member (email + temporary password, tick "Auto confirm").
5. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.

### 2. Connect the app
Open `config.js` and paste the two values:
```js
window.MTI_CONFIG = {
  SUPABASE_URL: 'https://xxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJ...',
};
```
The anon key is safe to put in the app: the database only lets signed-in staff read or write.

### 3. Put the app online (GitHub Pages, free)
1. Sign up at https://github.com and create a new **public** repository, e.g. `mti-dashboard` (only the app code goes here, no company data).
2. Upload all files in this folder (Add file → Upload files).
3. Go to **Settings → Pages**, Source: **Deploy from a branch**, Branch: **main / root**, Save.
4. After a minute the app is live at `https://<your-username>.github.io/mti-dashboard/`.

### 4. Install on phones and laptops
- **Android / Chrome / Edge:** open the link → menu ⋮ → **Install app** (or "Add to Home screen").
- **iPhone / iPad:** open in Safari → Share → **Add to Home Screen**.

## Bringing in your data
In Excel: **File → Save As → CSV**. Then in the app go to **Settings & data → Import from Excel**, pick what the file contains (sales, intakes, leads, targets, petty cash) and choose the file. Column names are matched automatically (e.g. Date, Course, Client, Pax, Amount). Dates can be DD/MM/YYYY.

Before importing real data, click **Clear sample records** (only shown while sample data is loaded).

## Backups
Settings & data → **Download full backup** saves everything as one file. Supabase free projects also keep the data; note a free project pauses after 7 days with no use at all, and is resumed with one click in the Supabase dashboard.
