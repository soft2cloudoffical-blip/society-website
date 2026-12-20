# Propzoria API — quick reference

**Requests and logins**
- All endpoints live under `/api/`.
- Requests and responses are JSON.
- Logged-in requests send the `ps_token` cookie automatically (`credentials: "include"`).

**Error codes**
- `401`: not logged in
- `403`: not allowed
- `402`: plan limit reached; the response includes `upgrade: true`
- `409`: duplicate
- `429`: too many requests

**Who can call**
- *public*: anyone
- *user*: logged in
- *owner*: the user who created the item
- *admin*: an email listed in `ADMIN_EMAILS`

## auth

| Call | Who | Notes |
|---|---|---|
| `GET auth?action=me` | public | Current user, or `null` |
| `GET auth?action=profile&id=N` | public | Public profile of an agent, dealer or developer, with live ad count |
| `POST auth?action=register` | public | `{name, email, password, phone, role: buyer\|agent\|dealer\|developer, agency, city, country}` |
| `POST auth?action=login` | public | `{email, password}`. Blocked accounts are refused. |
| `POST auth?action=update` | user | Profile fields. To change the password, send `{password, old_password}`. |
| `POST auth?action=logout` | user | — |

## listings (property ads)

**`GET listings`** (public)
- `?id=N`: one ad
- `?mine=1`: own ads with lead counts (user)
- `?pending=1`: review queue (admin)
- Filters: `city`, `country`, `min`, `max`, `user`, `q`, `limit`

**`POST listings`** (user) creates an ad. It checks:
- the plan ad limit
- 25 ads per day
- duplicates: returns `409` unless `confirm_duplicate: true` is sent

Verified users and admins go live at once; everyone else goes to review.

**`PATCH listings`**
- Owner: `{id, edit:{...}}`, `{id, sold:true}` or `{id, use_credit:true}` (features the ad for 7 days)
- Admin: `{id, status}` or `{id, featured_days}`

**`DELETE listings?id=N`** (owner or admin)

## img (ad photos)

- `GET img?id=N`: the image bytes (public)
- `POST img` (owner): `{listing_id, data: "data:image/jpeg;base64,..."}`

## classifieds

Same pattern as listings.
- `GET`: public list or one ad; `mine` and `pending` work as above
- `POST`: create
- `PATCH`: `{id, status}` (admin); `{id, sold}` or `{id, renew}` (owner)
- `DELETE`: remove

## projects (developer projects)

**`GET projects`**
- Public list. Filters: `city`, `country`, `user`, `q`
- `?id=N`: one project (counts a view)
- `?mine=1`: own projects
- `?pending=1`: review queue (admin)
- `?image=N`: image bytes

**`POST projects`** creates a project. Only developer, dealer or admin accounts can post.
- Fields: `{name, kind, stage, country, city, location, authority, approval_ref, units:[{type,size,price,note}], plan:{down_pct, months, every, balloon_pct, possession_pct, note}, amenities, description, website, video, lat, lng, currency}`
- Project caps: Free 1, Developer Premium 50, other paid plans 10.

**`POST projects?img=1`** (owner): `{project_id, data, tag: photo|plan}`. Up to 16 images.

**`PATCH projects`**
- Owner: `{id, ...fields}` or `{id, archive:true}`
- Admin: `{id, status}`

**`DELETE projects?id=N`**: removes the project or one of its images.

## leads (enquiries and reports)

**`POST leads`** (public)
- Body: `{kind, ref_id, ref_title, name, phone, email, message}`
- Spam guards: a honeypot field `website_url`, and at most 8 per hour per IP or phone.
- Routing:
  - `listing` → the ad owner
  - `classified` → the seller
  - `devproject` → the developer
  - `contact` with `ref_id` set to `user:N` → that profile owner
  - anything else → the admin desk

**`GET leads`**
- Own inbox (user)
- `?sent=1`: enquiries I sent
- `?all=1`: all leads (admin); add `&desk=1` for the desk only

**`PATCH leads`**: `{id, status: new|contacted|closed|spam, note}`

## me

- `GET me?what=favs`: list favourites
- `POST me?what=favs`: `{ref, title, url}` or `{items:[...]}` (merge)
- `DELETE me?what=favs&ref=...`
- `GET / POST / DELETE me?what=searches`: saved searches `{name, url}`, up to 50

## orders (packages and payments)

**`GET orders`**
- `?plans=1` (public): active plans, tax, and payment details. Payment details are only returned once the admin has turned payments on.
- `?billing=1`: current plan, usage and credits
- `?id=N`: an invoice
- `?all=1`: all orders (admin)
- no parameter: own orders

**`POST orders`** places an order: `{plan, method, txn_ref, listing_id?}`. A banner order also needs a society and `banner_title` (`banner_text` is optional). A transaction ID can only be used once.

**`PATCH orders`** (admin):
- `{id, status: approved}` starts or extends the subscription, or features the ad
- `{id, status: rejected, notes}` rejects with a reason

## admin (admin only)

**`GET admin?what=`**
- `overview`
- `users` (with `&q=`)
- `listings` (with `&status=`)
- `duplicates`
- `plans`
- `settings`
- `subscriptions`
- `revenue`
- `orders_csv`
- `audit`
- `backup_tables`
- `backup&table=T&offset=N`: one page of a table. Pages are 1,000 rows, or 20 for photo tables.

**`PATCH admin?what=`**
- `user`: `{id, role | verified | block | unblock}`
- `plan`: upsert a package
- `settings`: `{payment:{...}}` or `{business:{...}}`
- `subscription`: `{user_id, grant | cancel | extend_days | add_credits}`

`POST admin?what=plan` creates a new package.

## chat (Zoria AI)

`POST chat`: `{messages:[{role, content}]}`. Answers from the site's knowledge file (`_kb.json`) using the AI model set in the env vars.
