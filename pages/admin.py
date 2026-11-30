"""ReLoop admin dashboard — open at  /admin  on your deployed app.

Reads the tables that the public website cannot read (waitlist, contacts, all profiles
and bookings) using the Supabase *service-role* key. That key lives only in Streamlit
secrets and is used here, on the server. It is never sent to a visitor's browser.
"""
import hmac

import pandas as pd
import requests
import streamlit as st

st.set_page_config(page_title="ReLoop Admin", page_icon="🛠️", layout="wide")
st.title("🛠️ ReLoop Admin")


def _secret(section: str, key: str):
    try:
        return st.secrets[section][key]
    except Exception:
        return None


url = _secret("supabase", "url")
service_key = _secret("supabase", "service_role_key")
admin_password = _secret("admin", "password")

if not (url and service_key and admin_password):
    st.warning(
        "Admin isn't configured yet. Add these to `.streamlit/secrets.toml` "
        "(or the Secrets box on Streamlit Cloud):"
    )
    st.code(
        '[supabase]\nurl = "https://YOUR-PROJECT.supabase.co"\n'
        'service_role_key = "YOUR-SECRET-SERVICE-ROLE-KEY"\n\n'
        '[admin]\npassword = "a-long-passphrase-only-you-know"',
        language="toml",
    )
    st.stop()

# ---- password gate -----------------------------------------------------------
if not st.session_state.get("admin_ok"):
    with st.form("login"):
        pw = st.text_input("Admin password", type="password")
        if st.form_submit_button("Unlock"):
            if hmac.compare_digest(pw.encode(), str(admin_password).encode()):
                st.session_state["admin_ok"] = True
                st.rerun()
            else:
                st.error("Wrong password.")
    st.stop()

if st.sidebar.button("Lock"):
    st.session_state["admin_ok"] = False
    st.rerun()


# ---- data --------------------------------------------------------------------
@st.cache_data(ttl=30, show_spinner="Loading…")
def fetch(table: str, order: str = "created_at.desc") -> pd.DataFrame:
    resp = requests.get(
        f"{str(url).rstrip('/')}/rest/v1/{table}",
        params={"select": "*", "order": order, "limit": 5000},
        headers={"apikey": service_key, "Authorization": f"Bearer {service_key}"},
        timeout=20,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"{table}: {resp.status_code} {resp.text[:200]}")
    return pd.DataFrame(resp.json())


def show(title: str, table: str, order: str = "created_at.desc"):
    try:
        df = fetch(table, order)
    except Exception as exc:  # show a readable error instead of a stack trace
        st.error(str(exc))
        return None
    st.caption(f"{len(df)} rows")
    st.dataframe(df, hide_index=True)
    st.download_button(
        f"Download {title} CSV", df.to_csv(index=False).encode(), f"reloop_{table}.csv", "text/csv",
        key=f"dl_{table}",
    )
    return df


if st.button("🔄 Refresh"):
    fetch.clear()
    st.rerun()

try:
    users, bookings = fetch("profiles", "joined_at.desc"), fetch("bookings")
    waitlist, contacts = fetch("waitlist"), fetch("contacts")
    products = fetch("products")
    c = st.columns(5)
    c[0].metric("Users", len(users))
    c[1].metric("Listings", len(products))
    c[2].metric("Bookings", len(bookings))
    c[3].metric("Booking volume (₹)", f"{int(bookings['total_paid'].sum()) if len(bookings) else 0:,}")
    c[4].metric("Waitlist", len(waitlist))
except Exception as exc:
    st.error(f"Couldn't reach Supabase: {exc}")
    st.stop()

tabs = st.tabs(["Waitlist", "Contact messages", "Users", "Listings", "Bookings"])
with tabs[0]:
    show("waitlist", "waitlist")
with tabs[1]:
    show("contacts", "contacts")
with tabs[2]:
    show("users", "profiles", "joined_at.desc")
with tabs[3]:
    show("listings", "products")
with tabs[4]:
    show("bookings", "bookings")
