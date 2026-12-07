"""
Bundles the static ReLoop website (./site) into ONE self-contained HTML document
that Streamlit can render inside an iframe.

Why: Streamlit can't serve a multi-page static site directly, so we ship every page
(plus the shared CSS/JS) inside a single document and run a tiny router that swaps
pages when you click the site's own nav links. The site's JavaScript, localStorage
state (login, bookings, theme) and ?category= filters keep working unchanged.

This module has no Streamlit dependency, so it can be tested on its own.
"""
from __future__ import annotations

import base64
import json
from pathlib import Path

SITE_DIR = Path(__file__).parent / "site"
PAGES = ["index", "marketplace", "how-it-works", "blockchain", "pricing", "roadmap", "about"]

CSS_TAG = '<link rel="stylesheet" href="css/style.css">'
JS_TAG = '<script src="js/main.js"></script>'


def load_site(site_dir: Path = SITE_DIR) -> dict:
    """Read every page + shared assets from disk."""
    pages = {}
    for name in PAGES:
        html = (site_dir / f"{name}.html").read_text(encoding="utf-8")
        for tag in (CSS_TAG, JS_TAG):
            if tag not in html:
                raise ValueError(f"{name}.html is missing expected tag: {tag}")
        pages[f"{name}.html"] = html
    return {
        "pages": pages,
        "css": (site_dir / "css" / "style.css").read_text(encoding="utf-8"),
        "js": (site_dir / "js" / "main.js").read_text(encoding="utf-8"),
    }


def supabase_config(url: str | None, anon_key: str | None) -> dict | None:
    """Validate and build the browser-side Supabase config.

    Returns None when Supabase isn't configured (the site then runs in local-only mode).
    Raises ValueError if the key is a SECRET key: this config is sent to every visitor's
    browser, so only the public "anon"/"publishable" key may ever be used here.
    """
    if not url or not anon_key:
        return None
    url, anon_key = url.strip(), anon_key.strip()
    if not url.startswith("https://"):
        raise ValueError("Supabase URL must start with https://")
    if anon_key.startswith("sb_secret_"):
        raise ValueError("That is a SECRET Supabase key. Use the publishable/anon key here.")
    parts = anon_key.split(".")
    if len(parts) == 3:  # legacy JWT keys: check the role claim
        try:
            payload = parts[1] + "=" * (-len(parts[1]) % 4)
            role = json.loads(base64.urlsafe_b64decode(payload)).get("role")
        except Exception:
            role = None
        if role == "service_role":
            raise ValueError("That is the service_role (secret) key. Use the anon (public) key here.")
    return {"supabaseUrl": url.rstrip("/"), "anonKey": anon_key}


def chain_config(
    chain_id,
    contract_address: str | None,
    name: str | None = None,
    rpc_url: str | None = None,
    explorer_url: str | None = None,
    currency_symbol: str | None = None,
    currency_name: str | None = None,
) -> dict | None:
    """Validate the optional public-chain settings sent to the browser.

    Returns None when no contract is configured (the site then stays off-chain).
    Raises ValueError for malformed values. Nothing secret belongs here: a wallet, not this
    site, holds any private key, and the contract address / RPC URL are public by nature.
    """
    if not contract_address:
        return None
    import re

    contract_address = str(contract_address).strip()
    if not re.fullmatch(r"0x[0-9a-fA-F]{40}", contract_address):
        raise ValueError("contract_address must look like 0x followed by 40 hex characters")
    try:
        cid = int(chain_id)
    except (TypeError, ValueError):
        raise ValueError("chain_id must be a whole number, e.g. 80002 for Polygon Amoy") from None
    if cid <= 0:
        raise ValueError("chain_id must be positive")
    for label, url in (("rpc_url", rpc_url), ("explorer_url", explorer_url)):
        if url and not str(url).strip().startswith("https://"):
            raise ValueError(f"{label} must start with https://")
    cfg = {"chainId": cid, "contractAddress": contract_address, "name": (name or f"Chain {cid}").strip()}
    if rpc_url:
        cfg["rpcUrl"] = str(rpc_url).strip()
    if explorer_url:
        cfg["explorerUrl"] = str(explorer_url).strip().rstrip("/")
    if currency_symbol:
        cfg["currency"] = {"name": (currency_name or currency_symbol).strip(), "symbol": currency_symbol.strip(), "decimals": 18}
    return cfg


def _js_literal(obj) -> str:
    """JSON that is safe to embed inside an inline <script> block."""
    return (
        json.dumps(obj, ensure_ascii=False)
        .replace("<", "\\u003c")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )


_ROUTER_JS = r"""
(function () {
  var D = __DATA__;
  var START = __START__;
  var CONFIG = __CONFIG__;
  var PAGE_RE = /^(index|marketplace|how-it-works|blockchain|pricing|roadmap|about)\.html(\?.*)?$/;
  var CSS_TAG = __CSS_TAG__;
  var JS_TAG = __JS_TAG__;
  var current = null;

  function build(page) {
    var html = D.pages[page] || D.pages['index.html'];
    html = html.split(CSS_TAG).join('<style>' + D.css + '</style>');
    html = html.split(JS_TAG).join('<script>' + D.js + '<' + '/script>');
    return html;
  }

  function render(page, qs) {
    current = { page: page, qs: qs };
    window.__RL_QS = qs;                 // read by main.js instead of location.search
    window.RELOOP_CONFIG = CONFIG;       // Supabase settings, or null = local-only mode
    document.open();
    document.write(build(page));
    document.close();
    bind();                              // document.open() wipes listeners; re-add ours
  }

  function go(page, qs) {
    if (current && current.page === page && current.qs === qs) { render(page, qs); return; }
    try { history.pushState({ page: page, qs: qs }, ''); } catch (e) {}
    render(page, qs);
  }

  function onClick(e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var m = PAGE_RE.exec(href);
    if (!m) return;                      // "#", mailto:, external links etc. behave normally
    e.preventDefault();
    var qs = href.indexOf('?') > -1 ? href.slice(href.indexOf('?')) : '';
    setTimeout(function () { go(m[1] + '.html', qs); }, 0);
  }

  function onPop(e) {
    var s = e.state || { page: START.page, qs: START.qs };
    render(s.page, s.qs);
  }

  function bind() {
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('popstate', onPop);
    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPop);
  }

  function init() {
    try { history.replaceState({ page: START.page, qs: START.qs }, ''); } catch (e) {}
    render(START.page, START.qs);
  }

  // Scripts that run while the parser is active can't call document.open(),
  // so start only after the shell has finished loading.
  document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
})();
"""


def build_shell(
    data: dict,
    page: str = "index",
    category: str | None = None,
    config: dict | None = None,
) -> str:
    """Return the full HTML document to hand to Streamlit's components.html()."""
    page = page if page in PAGES else "index"
    qs = f"?category={category}" if (page == "marketplace" and category) else ""
    script = (
        _ROUTER_JS.replace("__START__", _js_literal({"page": f"{page}.html", "qs": qs}))
        .replace("__CONFIG__", _js_literal(config))
        .replace("__CSS_TAG__", _js_literal(CSS_TAG))
        .replace("__JS_TAG__", _js_literal(JS_TAG))
        .replace("__DATA__", _js_literal(data))  # last: biggest, user-content payload
    )
    return (
        '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">'
        "<title>ReLoop</title></head><body>"
        f"<script>{script}</script>"
        "</body></html>"
    )
