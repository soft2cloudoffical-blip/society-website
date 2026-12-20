# Propzoria — technical handover

This file is for whoever runs or buys the site. It covers how the site is built, how to deploy it, how to back it up and restore it, and how to move it to your own accounts and domain.

---

## 1. How it fits together

```
Browser ──► Vercel (static pages + /api functions) ──► Neon Postgres (all user data, photos)
                                   └──► Vercel AI Gateway (Zoria AI chat)
GitHub repo ──push──► Vercel builds and deploys automatically (about a minute)
```

**Pages**
- Plain HTML, CSS and JavaScript with no framework and no build step.
- Every page loads `app.js` (header, footer, cards, favourites, compare, PWA) and `portal.js` (account, leads, plans, save-search).

**API**
- Each file in `api/` is one Vercel serverless function. `_lib.js` and `_kb.json` are shared helpers, not functions.
- There are 10 functions today. The Vercel Hobby plan allows 12.

| Function | Job |
|---|---|
| `auth` | Sign up, log in, profile, password change. Login is a 30-day HttpOnly cookie. |
| `listings` | Property ads. Also handles plan quotas, duplicate check, review queue, featuring and sold. |
| `img` | Ad photos, stored in the database. |
| `classifieds` | Classified ads and their photos. |
| `projects` | Developer projects, payment plans and their images. |
| `leads` | Enquiries and reports. Each one is routed to the ad owner, seller or developer, or to the desk. |
| `me` | Favourites and saved searches. |
| `orders` | Packages, payments, invoices and banners. |
| `admin` | Admin panel data: users, reviews, revenue, plans, settings, backup. |
| `chat` | Zoria AI. |

**Database**
- Neon Postgres. The 15 tables are listed in `scripts/schema.sql`.
- Photos are stored inside the database as `bytea`.

**Directory data**
- The directory is static JavaScript in `data.js` and `data/*.js`. It is not in the database.
- Changing it means editing the files and pushing.

## 2. Accounts you need

| Service | What for | Free tier notes |
|---|---|---|
| GitHub | The code. The repo is **public** today; make it private if you don't want the code visible. | — |
| Vercel | Hosting and functions | **The Hobby (free) plan is for personal, non-commercial use.** Once you charge money, move to Vercel Pro. Check Vercel's current terms. |
| Neon | Database | The free plan has small storage limits, and photos fill it fastest. Upgrade or move photos to object storage as ads grow. |

## 3. Settings (Vercel → Project → Settings → Environment Variables)

| Name | Needed | What it does |
|---|---|---|
| `DATABASE_URL` | yes | Neon connection string. Keep it secret. |
| `JWT_SECRET` | yes | Long random text that signs logins. Changing it logs everyone out. |
| `ADMIN_EMAILS` | yes | Comma-separated emails that become **admin** when they sign up or log in, e.g. `owner@example.com`. Redeploy after changing it. |
| `AI_GATEWAY_API_KEY` | for Zoria AI | Vercel AI Gateway key. On Vercel the built-in OIDC token is also used. |
| `AI_MODEL`, `AI_BASE_URL`, `AI_API_KEY` | optional | Switch Zoria AI to any OpenAI-compatible provider. |

**How to become admin:**
1. Add your email to `ADMIN_EMAILS` and redeploy.
2. Sign up, or log in, with that email.
3. The header button changes to **Admin Panel**.

## 4. Running the business from the Admin Panel

- **Ads / Classifieds / Projects to Review:** new accounts' posts wait here. Verified users and admins go live straight away. Use *Users & Agents → Verify* for trusted dealers.
- **Billing Settings:** enter your real JazzCash, Easypaisa and bank account details and turn payments on.
  - Until you do, nobody can buy a package. That is deliberate, so no money goes to a wrong account.
  - Also fill in your business name and address, NTN and tax %. These appear on invoices.
- **Packages & Pricing:** change prices, ad limits, credits and durations. The Free plan always stays free.
- **Payments:** buyers pay you directly, then submit the transaction ID.
  - Check the money arrived in your account first, then press Approve.
  - Approving starts their package and creates the invoice.
- **Revenue / Subscriptions:** income by month and by plan. You can grant, extend or cancel subscriptions and add credits.
- **Leads & Reports:** enquiries that had no owner, plus reports of wrong information.
- **Backup:** see section 6.
- **Audit Log:** every approval, block, price change and payment decision, with who did it.
- **Password resets:** a user who forgets a password uses *Forgot password?* on the login page. The request lands in **Leads & Reports** (kind `password_reset`). Press **🔑 Make reset link** there, or on the user's row in *Users & Agents*, and send the link by WhatsApp or email. A link works once and expires after 24 hours. Only its SHA-256 hash is stored.
- **New-lead alerts:** sellers turn them on in *Dashboard → Leads*. Each new enquiry then pops up as a notification on their phone or computer (web push; on iPhone the site must first be added to the Home Screen). Desk leads alert the admins. The server makes its own key pair the first time and keeps it in `settings` (key `push`), or uses `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` if set. Because the backup contains that key and the password hashes, keep backup files private.

## 5. Deploying changes

1. Edit files and commit to the `main` branch on GitHub.
2. Vercel deploys automatically, in about a minute.
3. Check the site afterwards.

**Pages made by generators**

These pages come from scripts in `build/pages/`:

| Generator | Page(s) |
|---|---|
| `agent.py` | `agent.html` |
| `cl.py` | `classifieds.html`, `ad.html`, `post-ad.html` |
| `compare.py` | `compare.html` |
| `devproj.py` | `devproject.html`, `devprojects.html`, `devcommon.js` |
| `invoice.py` | `invoice.html` |
| `pricing.py` | `pricing.html` |

To change one of these:
1. Edit the script.
2. Run `python3 build/pages/<name>.py`.
3. Then always run `python3 build/pages/seo.py`. It re-adds the SEO, app and analytics tags, removes the big directory scripts from pages that don't need them, rebuilds `data/home.js` (the small summary the homepage draws first) and rebuilds the sitemaps.

**City pages** (`city/*.html` and `cities.html`) come from `build/pages/cities.py`, one page per Pakistani city with 5 or more schemes. Run it, then `seo.py`, whenever `data/directory.js` changes.

All other pages are edited directly as HTML. After adding a new page, run `seo.py` too.

**Trying changes safely before going live:**
1. In Neon, create a **branch** of the database. It is a free copy.
2. Run:
   ```
   DATABASE_URL="<branch connection string>" node scripts/dev-server.js
   ```
3. Open http://localhost:8790. A test admin is `admin@test.local` (sign up with that email on the branch).

## 6. Backups and restore

There are three layers of backup.

**1. Admin Panel → Backup → "Download backup now"**
- Downloads one `.json` file with every table, including photos.
- It also contains password hashes. These are scrambled, not the actual passwords, and they let logins keep working after a restore. **Keep the file private.**
- Do this **at least weekly**. Store it in two places, e.g. Google Drive and a USB drive.

**2. Neon's own history**
- Neon can restore the database to an earlier moment within its restore window. The window's length depends on your Neon plan.
- A manual snapshot named `handover-2026-12-19` was taken on 19 Dec 2026.
- Scheduled automatic snapshots are not available on the current Neon plan. Paid plans offer them.

**3. The code**
- The code is in GitHub. Every version is kept.

**Restoring a backup file into a new or empty database:**
```
npm install
DATABASE_URL="<new database connection string>" node scripts/restore.js propzoria-backup-YYYY-MM-DD.json
```

What the script does:
- It creates the tables from `scripts/schema.sql` if they are missing.
- It inserts every row.
- It skips rows that already exist, so running it twice is safe.
- It resets the id counters.

When it finishes, point `DATABASE_URL` in Vercel at the new database and redeploy.

This was tested: a backup was restored into an empty database, all rows came back, and photos were byte-for-byte identical.

## 7. Moving to your own accounts and domain

**Own domain** (e.g. `propzoria.com`):
1. Buy it from any registrar.
2. In Vercel → Project → Domains, add it and set the DNS records Vercel shows.
3. Then replace `https://propzoria.vercel.app` with the new address in these places:
   - `build/pages/seo.py` (`SITE`)
   - `build/pages/shell.py` and `index.html` (the `og:image` tag)
   - the canonical line in `app.js`
4. Run `seo.py` and push.
5. In Google Search Console, add the domain and submit `/sitemap.xml`.

**Transfer to a buyer:**
1. **GitHub:** Settings → Transfer ownership. Alternatively, the buyer forks the repo and you archive yours.
2. **Vercel:** move the project to the buyer's team (Project → Settings → Transfer), or the buyer imports the GitHub repo into their own Vercel.
3. **Database:** the buyer creates their own Neon project, then:
   - runs `scripts/restore.js` with your latest backup
   - sets `DATABASE_URL`, a **new** `JWT_SECRET` and their own `ADMIN_EMAILS` in Vercel.
4. Remove your email from `ADMIN_EMAILS`, and rotate any keys you shared.

## 8. SEO, app install and analytics

- **SEO:**
  - `robots.txt` and `sitemap.xml`, an index of two sitemaps: `sitemap-static.xml` (pages, city pages, societies, official-list projects, countries) and `sitemap-live.xml` (made live by `api/listings?sitemap=1` through `vercel.json`: every live ad, classified, developer project and seller profile)
  - canonical links
  - JSON-LD structured data on the home page, property pages and developer project pages
  - Private pages are marked `noindex`.
- **App install (PWA):**
  - `manifest.webmanifest` and `sw.js`
  - Pages are cached so ones already opened work offline. API data is never cached.
  - To push an update to everyone's cache, change `V` in `sw.js`.
- **Analytics:**
  - Vercel Web Analytics is on. See Vercel → Project → Analytics.
  - Every sent enquiry is also counted as a `Lead` event.

## 9. Known limits and next steps

These are honest gaps, useful to know before selling or scaling:

**Accounts and notifications**
- Password resets go through the admin (a one-time link sent by WhatsApp or email). Fully automatic reset emails need an email service such as Resend or SendGrid.
- New-lead alerts are browser notifications. There are no email or SMS alerts yet.

**Payments and data**
- Payments are verified by hand, with no payment gateway. JazzCash, Easypaisa and card gateway APIs could be added.
- Photos live in the database. For thousands of ads, move them to object storage, e.g. Vercel Blob or Cloudflare R2.

**Content**
- Classifieds include 285 clearly tagged **Example** ads (no contact details) to show how the section works. They hide themselves automatically in each category once real ads are live there. They are kept in `data/classifieds.js`.
- Official-list data is a copy from the dates shown on each source. Refresh it from the authorities periodically (`build/data/`). The original downloads are not stored in the repo.
