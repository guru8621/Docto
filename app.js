"use strict";

/**
 * Docto — medical bill payment prototype.
 *
 * Flow: connect MetaMask -> show ETH balance -> send ETH payment ->
 * generate a downloadable PDF receipt.
 *
 * NOTE: This is an academic prototype. Use a MetaMask test network
 * (e.g. Sepolia) with test ETH. In production, the recipient address
 * and billed amount would come from the hospital's backend, and the
 * payment would be verified server-side.
 */

// Wallet that receives the payment. Replace with the clinic's address.
const RECIPIENT_ADDRESS = "0xf7B2c7a1C4De427BAa1726Df9f620BEDce1Efa9b";

const connectButton = document.getElementById("connectButton");
const payButton = document.getElementById("payButton");
const downloadReceiptButton = document.getElementById("downloadReceiptButton");
const balanceElement = document.getElementById("balance");
const statusElement = document.getElementById("status");

let userAccount = null;
let lastPayment = null; // { amountEth, txHash }

function setStatus(message, isError = false) {
    statusElement.textContent = message;
    statusElement.classList.toggle("error", isError);
}

function shortAddress(address) {
    return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/** Read and validate the form. Returns the values, or null if invalid. */
function readForm() {
    const fields = {
        billingName: "billing name",
        billingEmail: "billing email",
        billingAddress: "billing address",
        billingCity: "city",
        billingState: "state",
        billingZip: "ZIP code",
        patientName: "patient name",
        patientAge: "patient age",
        patientContact: "contact number",
        amountEth: "amount in ETH",
    };

    const values = {};
    for (const [id, label] of Object.entries(fields)) {
        const value = document.getElementById(id).value.trim();
        if (!value) {
            setStatus(`Please enter the ${label}.`, true);
            document.getElementById(id).focus();
            return null;
        }
        values[id] = value;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.billingEmail)) {
        setStatus("Please enter a valid email address.", true);
        return null;
    }
    if (Number(values.amountEth) <= 0) {
        setStatus("The amount must be greater than 0 ETH.", true);
        return null;
    }
    return values;
}

async function fetchBalance(account) {
    try {
        const web3 = new Web3(window.ethereum);
        const balanceWei = await web3.eth.getBalance(account);
        const balanceEther = web3.utils.fromWei(balanceWei, "ether");
        balanceElement.textContent =
            `Balance: ${parseFloat(balanceEther).toFixed(4)} ETH`;
    } catch (error) {
        console.error("Error fetching balance", error);
        balanceElement.textContent = "Balance: unavailable";
    }
}

async function connectWallet() {
    try {
        const accounts = await window.ethereum.request({
            method: "eth_requestAccounts",
        });
        userAccount = accounts[0];
        connectButton.textContent = `Connected: ${shortAddress(userAccount)}`;
        connectButton.disabled = true;
        payButton.disabled = false;
        setStatus("Wallet connected. Check the amount, then click Pay.");
        await fetchBalance(userAccount);
    } catch (error) {
        console.error("User rejected the connection request", error);
        setStatus("Connection rejected in MetaMask. Please try again.", true);
    }
}

async function pay() {
    const form = readForm();
    if (!form || !userAccount) return;

    const web3 = new Web3(window.ethereum);
    const amountInWei = web3.utils.toWei(form.amountEth, "ether");

    payButton.disabled = true;
    setStatus("Waiting for confirmation in MetaMask…");
    try {
        const txHash = await window.ethereum.request({
            method: "eth_sendTransaction",
            params: [{
                to: RECIPIENT_ADDRESS,
                from: userAccount,
                value: web3.utils.numberToHex(amountInWei),
            }],
        });

        lastPayment = { amountEth: form.amountEth, txHash };
        setStatus(`Payment successful. Transaction: ${shortAddress(txHash)}`);
        downloadReceiptButton.hidden = false;
        await fetchBalance(userAccount);
    } catch (error) {
        console.error("Payment failed", error);
        setStatus("Payment was rejected or failed. No ETH was sent.", true);
    } finally {
        payButton.disabled = false;
    }
}

/** Fill the hidden receipt template and download it as a PDF. */
async function generateReceipt() {
    const form = readForm();
    if (!form || !lastPayment) return;

    const fill = (id, value) => {
        document.getElementById(id).textContent = value;
    };
    fill("receipt-patient-name", form.patientName);
    fill("receipt-patient-age", form.patientAge);
    fill("receipt-patient-contact", form.patientContact);
    fill("receipt-billing-name", form.billingName);
    fill("receipt-billing-email", form.billingEmail);
    fill("receipt-billing-address", form.billingAddress);
    fill("receipt-billing-city", form.billingCity);
    fill("receipt-billing-state", form.billingState);
    fill("receipt-billing-zip", form.billingZip);
    fill("receipt-amount", lastPayment.amountEth);
    fill("receipt-tx-hash", lastPayment.txHash);
    fill("receipt-date", new Date().toLocaleString());

    const receiptTemplate = document.querySelector(".receipt-template");
    receiptTemplate.style.display = "block";
    try {
        const canvas = await html2canvas(document.querySelector(".receipt"));
        const pdf = new jsPDF();
        pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0);
        pdf.save("Medical_Receipt.pdf");
    } finally {
        receiptTemplate.style.display = "none";
    }
}

if (typeof window.ethereum !== "undefined") {
    connectButton.addEventListener("click", connectWallet);
    payButton.addEventListener("click", pay);
    downloadReceiptButton.addEventListener("click", generateReceipt);

    // Keep the UI in sync if the user switches account or network.
    window.ethereum.on("accountsChanged", (accounts) => {
        userAccount = accounts[0] ?? null;
        connectButton.disabled = !userAccount;
        connectButton.textContent = userAccount
            ? `Connected: ${shortAddress(userAccount)}`
            : "Connect MetaMask";
        payButton.disabled = !userAccount;
        if (userAccount) fetchBalance(userAccount);
    });
    window.ethereum.on("chainChanged", () => {
        if (userAccount) fetchBalance(userAccount);
    });
} else {
    connectButton.disabled = true;
    setStatus(
        "MetaMask is not installed. Please install it to use this payment method.",
        true
    );
}
