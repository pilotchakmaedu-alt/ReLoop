# ReLoop blockchain layer

## What exists today

| Part | Status |
|---|---|
| Hash-chained passport ledger on the website (`blockchain.html`) | **Live.** Real SHA-256, verifiable in the browser. Tested. |
| Wallet button: connect, anchor a head hash, check it against the chain | **Built and tested against a simulated chain and wallet.** Not yet tried on a live network or with a real MetaMask. |
| `ReLoopPassportRegistry.sol` | **Written, not compiled or deployed.** No Solidity compiler was available when it was written. |
| Smart-contract deposit escrow | Planned (Year 3 on the roadmap). |

Be accurate when presenting: until you deploy the contract and set its address, the site's ledger is
off-chain (a demonstration of the mechanism). The permanence guarantee only exists once head hashes
are anchored on a public chain.

## How it works
`hash(block) = SHA-256( index | type | date | canonicalJSON(data) | previousHash )`

A passport's records (created, service, verified, rentals, reviews) become blocks. The last block's hash
is the **head hash**. The registry contract stores head hashes; `verify(passportId, head)` answers whether
that exact head was ever anchored. Anyone can check without a wallet (public RPC). Only the contract owner,
or addresses the owner approves with `setAnchorer`, can anchor.

## Turn it on (about 20 minutes, free on a testnet)
1. Install MetaMask. Add **Polygon Amoy** (chain id 80002) and get free test tokens from the network faucet.
2. Open https://remix.ethereum.org, create `ReLoopPassportRegistry.sol`, paste the file.
3. **Compile** (Solidity 0.8.20+). Fix any error or warning before going on. Nothing here has been compiled yet.
4. **Deploy & Run** > Environment "Injected Provider - MetaMask" > Deploy (no constructor arguments).
   The wallet that deploys becomes the owner and can anchor.
5. Copy the contract address and add this to Streamlit secrets (see `.streamlit/secrets.toml.example`):
   ```toml
   [blockchain]
   chain_id = 80002
   name = "Polygon Amoy (testnet)"
   contract_address = "0xYourDeployedAddress"
   rpc_url = "https://rpc-amoy.polygon.technology"
   explorer_url = "https://amoy.polygonscan.com"
   currency_symbol = "POL"
   ```
6. Restart the app, open the **Blockchain** page, connect the owner wallet, pick a passport and press
   **Anchor on-chain**. Then press **Check on-chain** (a different browser with no wallet works too).

Everything in `[blockchain]` is public information. **Never put a private key or seed phrase anywhere
in this project.** The wallet signs transactions; the website never sees keys.

## Known limits and what to do next
- **Only approved wallets can anchor.** That is intentional (otherwise anyone could write junk), but it
  means visitors can check, not anchor. For production, anchor from a server-side job with a protected
  wallet whenever a passport changes, instead of by hand.
- Verify in a real wallet: wallet extensions inject into the top page, and the site runs in an iframe
  on Streamlit. The site looks for the wallet on the parent page; this was tested with a simulated
  wallet only. Tell us if your MetaMask isn't detected.
- Get the contract reviewed before it holds anything of value.
- If you change the contract's function signatures, regenerate the selectors with
  `python blockchain/tools/keccak.py` and update `SEL` / `ERR_TEXT` in `site/js/main.js`.
