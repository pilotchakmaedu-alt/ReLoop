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

## Layout
```
app.py              Streamlit entry point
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
- Accounts, bookings, listings, waitlist and theme are stored in each visitor's browser
  (`localStorage`), exactly like the original site. There is no shared backend, so data is
  per-browser and one visitor can't see another's signups. A real shared backend (database/API)
  would be a separate piece of work.
- Navigation between pages happens inside the app without a full reload. The browser Back
  button works; the address bar URL doesn't change as you click around (Streamlit limitation).
- Only change made to the site code: `site/js/main.js` line ~1622 now reads the category
  filter from `window.__RL_QS` if the host sets it, else falls back to `location.search`
  (so the site still works standalone).
