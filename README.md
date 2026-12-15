# Docto — Crypto Payments for Medical Billing

Docto is a bachelor's-degree prototype that explores how a hospital or clinic could accept a medical-bill payment in Ether (ETH) through a patient's MetaMask wallet, then generate a downloadable PDF receipt.

It is a front-end proof of concept built with plain HTML, CSS and JavaScript — no framework and no build step — so the whole payment flow can be read end to end in three small files.

![Docto payment form](docs/screenshot.png)

## What it does

1. **Collects billing and patient details** — name, email, address, city, state and ZIP code for billing; patient name, age and contact number.
2. **Connects a MetaMask wallet** using the injected Ethereum provider (`window.ethereum`) and shows the connected account's ETH balance.
3. **Sends an ETH payment** for an amount entered in the form, after the user confirms the transaction in MetaMask.
4. **Generates a PDF medical receipt** containing the patient, billing and payment details, including the transaction hash, using html2canvas and jsPDF.

## Tech stack

| Area | Technology |
| --- | --- |
| Markup & styling | HTML5, CSS3 (responsive two-column form) |
| Logic | Vanilla JavaScript (ES6+, async/await) |
| Wallet / blockchain | MetaMask injected provider, Web3.js |
| Receipt generation | html2canvas + jsPDF |

## How the payment flow works

```text
Fill in billing + patient form
        ↓
Connect MetaMask  →  eth_requestAccounts  →  balance fetched with Web3.js
        ↓
Enter amount (ETH) and click Pay
        ↓
MetaMask asks the user to confirm  →  eth_sendTransaction
        ↓
Transaction hash returned  →  PDF receipt can be downloaded
```

## Run it locally

No installation or build step is needed:

```bash
git clone https://github.com/guru8621/Docto.git
cd Docto
# serve the folder with any static server, e.g.
python3 -m http.server 8000
```

Then open <http://localhost:8000> in a browser with the [MetaMask extension](https://metamask.io/download/) installed.

> **Use a test network.** This is an academic prototype, not a production payment system. Before trying a payment, switch MetaMask to a test network such as Sepolia and use test ETH. Never enter real patient data.

## Configuration

The recipient wallet address is defined at the top of [`app.js`](app.js):

```js
const RECIPIENT_ADDRESS = "0x..."; // replace with the clinic's wallet address
```

In a production version this address — and the billed amount — would come from the hospital's backend/invoice system rather than being set in the browser.

## Project structure

```text
Docto/
├── index.html      # Billing/patient form and receipt template
├── app.js          # MetaMask connection, balance, payment, PDF receipt
├── css/
│   └── style.css   # Responsive form and receipt styling
└── docs/
    └── screenshot.png
```

## Current limitations & future work

This prototype intentionally keeps the scope small. Known limitations, and how I would address them next:

- **Front-end only** — there is no backend, database or invoice system; a real deployment needs server-side invoice creation and payment verification (listening for transaction confirmations instead of trusting the browser).
- **Single currency** — only ETH via MetaMask is implemented. Stablecoins (e.g. USDC) would make medical billing amounts predictable.
- **No fiat conversion** — the amount is entered directly in ETH; a price feed would let staff bill in INR/EUR and convert at payment time.
- **Receipt is client-generated** — a production receipt should be issued and stored by the server, with the transaction hash verified on-chain.
- **Privacy** — patient details currently stay in the browser; a real system would need consent handling, encryption and compliance with medical-data regulations.

## What I learned

- Working with an injected Web3 provider: requesting accounts, reading balances, and sending transactions through MetaMask.
- Handling asynchronous wallet interactions and their failure modes (rejected connections, rejected transactions, account/network changes).
- Generating a printable PDF document from live form data in the browser.
- Designing a form that combines billing information, patient information and a payment action in one clear flow.

## Author

**Gurupreet Mahato** — built during my bachelor's degree; currently pursuing an M.Sc. in Computer Science at TU Dresden, with interests in AI/ML and Web3.
