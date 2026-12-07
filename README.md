# ReLoop on Streamlit

Your ReLoop website, wrapped in a Streamlit app so it can be hosted on Streamlit Community Cloud.

## Run locally
```bash
pip install -r requirements.txt
streamlit run app.py      # not "python app.py"
```

## Deploy (Streamlit Community Cloud)
1. Push this folder to a GitHub repo (keep the structure as-is).
2. Go to https://share.streamlit.io -> **New app** -> pick the repo.
3. Main file path: `app.py` -> **Deploy**.

## Backend setup (Supabase) - about 10 minutes
Without this step the site still works, but stores everything in each visitor's browser.

1. Create a free project at https://supabase.com (note the region and the database password).
2. **SQL Editor -> New query**: paste `sql/schema.sql` -> Run. Then paste `sql/seed.sql` -> Run
   (adds the 8 demo listings). If either shows an error, copy the message to me.
3. **Authentication -> Providers -> Email**: for an easy start turn **"Confirm email" OFF**.
   (If you leave it ON, signups show "check your email" and people must click the link first;
   that works too, but set the Site URL under Authentication -> URL Configuration.)
4. **Project Settings -> API**: copy the Project URL, the **anon / publishable** key and the
   **service_role / secret** key.
5. Local: copy `.streamlit/secrets.toml.example` to `.streamlit/secrets.toml` and fill it in.
   Streamlit Cloud: App -> Settings -> **Secrets**, paste the same content.
6. Restart. The app shows the real marketplace; sign up, list an item, and open it from
   another browser to confirm data is shared.
7. Admin: open `/admin` on your app (e.g. `http://localhost:8501/admin`) and enter the admin
   password from your secrets to see waitlist signups, contact messages, users, listings, bookings.

**Keys:** the anon key is public by design (the SQL's row-level security protects the data).
The service_role key is a master key: only in secrets, never in `anon_key`, never in GitHub.
The app refuses to start if a secret key is pasted into `anon_key`.

## What the server enforces
Prices, 10% commission, owner earnings, rental counters, ratings, verified/featured flags and
plan are computed/changed only by database functions, so a visitor can't edit them from the
browser console. Waitlist/contact tables are write-only from the website.

## Before a real launch
- Payments are still simulated: `upgrade_plan`, `boost_product`, `verify_product` grant for free.
  Connect Razorpay/Stripe and call them only from a payment webhook.
- Add spam protection (CAPTCHA/rate limits) to the public waitlist and contact forms.
- Turn on email confirmation and password-reset emails (Supabase Auth) with your own domain.

## Blockchain trust layer
The site has a **Blockchain** page: a hash-chained ledger for every Digital Product Passport with a live
verifier and tamper test, an on-chain panel (connect a wallet, anchor a head hash, check it against the
chain), a ledger row in each passport, and two roadmap items. It uses real SHA-256 and works in both local
and Supabase modes. It is **off-chain until you deploy** `blockchain/ReLoopPassportRegistry.sol` and add a
`[blockchain]` section to your secrets; the contract has **not been compiled or deployed yet**, and the wallet
flow has only been tested against a simulated chain. See `blockchain/README.md`.

## Layout
```
app.py              Streamlit entry point (the website)
pages/admin.py      Password-protected admin dashboard (/admin)
sql/schema.sql      Database tables, security rules, server-side functions
sql/seed.sql        The 8 demo listings
blockchain/         Registry smart contract + deploy guide (not yet deployed)
.streamlit/secrets.toml.example
reloop_bundle.py    Bundles ./site into one document + in-frame page router
site/               Your original website (HTML / CSS / JS) - edit these as before
requirements.txt
.streamlit/config.toml
```
Edit anything in `site/` and the app picks it up on the next restart.

## Deep links
`https://<your-app>.streamlit.app/?page=pricing`
`https://<your-app>.streamlit.app/?page=marketplace&category=Cameras`
(pages: index, marketplace, how-it-works, pricing, roadmap, about)

## Things to know
- With no Supabase secrets configured, the site runs in local-only mode (data in each visitor's
  browser, demo accounts like riya@campus.edu / password123 work). With Supabase configured,
  demo accounts are gone and everything is shared and persistent.
- Navigation between pages happens inside the app without a full reload. The browser Back
  button works; the address bar URL doesn't change as you click around (Streamlit limitation).
- Site code changes are confined to `site/js/main.js`: a Supabase client (`Backend`) plus
  small `if (BACKEND)` branches at each place data is saved. Without config they never run.
