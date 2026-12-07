# ReLoop blockchain layer

## What exists today

| Part | Status |
|---|---|
| Hash-chained passport ledger on the website (`blockchain.html`) | **Live.** Real SHA-256, verifiable in the browser. Tested. |
| `ReLoopPassportRegistry.sol` (public-chain anchoring) | **Written, not compiled/tested/deployed.** Needs the steps below. |
| Wallet button on the site that sends the anchor transaction | **Not built yet.** Today you anchor by hand (below). |
| Smart-contract deposit escrow | Planned (Year 3 on the roadmap). |

Be accurate when presenting: the site's ledger runs inside the prototype (off-chain). It demonstrates
the mechanism. The permanence guarantee comes only after head hashes are anchored on a public chain.

## How the ledger works
`hash(block) = SHA-256( index | type | date | canonicalJSON(data) | previousHash )`

Each passport's records (created, service, verified, rentals, reviews) become blocks. The last block's
hash is the **head hash**. Change any past record and every later hash stops matching.

## Deploy the registry to a testnet (about 15 minutes, free)
1. Install MetaMask and add the **Polygon Amoy** testnet (or use Sepolia). Get free test tokens from the network's faucet.
2. Open https://remix.ethereum.org, create `ReLoopPassportRegistry.sol`, paste the file.
3. **Compile** with Solidity 0.8.20 or newer. Fix any warning or error before continuing.
4. **Deploy & Run** > Environment "Injected Provider - MetaMask" > Deploy (no constructor arguments).
5. Copy the deployed contract address.

## Anchor a passport by hand
1. On the site's Blockchain page choose a passport and note the **Head hash** and **Blocks**.
2. In Remix call `anchor` with: the Passport ID (e.g. `RL-2026-CAM-00847`), the head hash as `0x` + the 64 hex characters, and the block count.
3. Later call `verify(passportId, 0x<head hash>)`. It returns `true` if that exact head was anchored, `latest(passportId)` shows when.

## Before real money or a real network
- Get the contract reviewed/audited. It is a small registry, but it is untested here.
- Decide who holds the anchoring wallet (`setAnchorer`) and protect its key; never put it in the website or Streamlit's public config.
- Next engineering step: a small server-side job that anchors head hashes automatically when passports change.
