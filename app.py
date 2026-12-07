"""ReLoop — Streamlit host for the static ReLoop website.

Run locally:   streamlit run app.py   (NOT `python app.py`)
Deploy:        push this folder to GitHub -> share.streamlit.io -> main file: app.py

Optional deep links:  ?page=marketplace   ?page=marketplace&category=Cameras
"""
import streamlit as st

from reloop_bundle import PAGES, build_shell, chain_config, load_site, supabase_config

st.set_page_config(
    page_title="ReLoop — Circular Rental, Resale & Reuse Marketplace",
    page_icon="♻️",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Make the site fill the whole browser window (hide Streamlit's own chrome).
st.markdown(
    """
    <style>
      #MainMenu, footer, header,
      [data-testid="stHeader"], [data-testid="stToolbar"],
      [data-testid="stDecoration"], [data-testid="stStatusWidget"],
      [data-testid="stSidebar"], [data-testid="stSidebarNav"], [data-testid="collapsedControl"],
      [data-testid="stSidebarCollapsedControl"] { display: none !important; }
      .stApp { background: transparent; }
      .block-container, [data-testid="stMainBlockContainer"] {
        padding: 0 !important; max-width: 100% !important;
      }
      [data-testid="stVerticalBlock"] { gap: 0 !important; }
      iframe {
        display: block; width: 100% !important; border: 0 !important;
        height: 100vh !important; height: 100dvh !important;
      }
    </style>
    """,
    unsafe_allow_html=True,
)


@st.cache_data(show_spinner=False)
def _site() -> dict:
    return load_site()


def _supabase():
    """Public Supabase settings from .streamlit/secrets.toml (or the Cloud secrets box)."""
    try:
        sb = st.secrets["supabase"]
        return supabase_config(sb.get("url"), sb.get("anon_key"))
    except ValueError as exc:
        st.error(f"Supabase configuration problem: {exc}")
        st.stop()
    except Exception:  # no secrets file / no [supabase] section -> local-only mode
        return None


def _blockchain():
    """Optional public-chain settings ([blockchain] in secrets). Nothing secret goes here."""
    try:
        bc = st.secrets["blockchain"]
        return chain_config(
            bc.get("chain_id"), bc.get("contract_address"), bc.get("name"),
            bc.get("rpc_url"), bc.get("explorer_url"), bc.get("currency_symbol"), bc.get("currency_name"),
        )
    except ValueError as exc:
        st.error(f"Blockchain configuration problem: {exc}")
        st.stop()
    except Exception:  # no [blockchain] section -> stays off-chain
        return None


def _param(name: str):
    value = st.query_params.get(name)
    return value[0] if isinstance(value, list) else value


page = _param("page")
page = page.replace(".html", "") if page else "index"
if page not in PAGES:
    page = "index"

config = {**(_supabase() or {})}
chain = _blockchain()
if chain:
    config["chain"] = chain
shell = build_shell(_site(), page=page, category=_param("category"), config=config or None)

# height is a fixed number on purpose: the CSS above stretches the iframe to the
# full browser window, and the site scrolls inside it.
if hasattr(st, "iframe"):            # Streamlit >= 1.56 (components.v1.html is deprecated)
    st.iframe(shell, height=900)
else:                                # older Streamlit
    import streamlit.components.v1 as components
    components.html(shell, height=900, scrolling=True)
