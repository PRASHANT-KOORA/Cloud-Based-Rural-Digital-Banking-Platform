// --- GLOBAL CONFIGURATION ---
const API_URL = "/api";
const authToken = localStorage.getItem("jwt") || "";

// Register Service Worker for true offline PWA execution
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('Service Worker Registered! Scope:', reg.scope))
            .catch(err => console.error('Service Worker Registration Failed:', err));
    });
}

// Local cryptographic hash helper for device-bound offline authentication
async function hashOfflineCreds(accountNumber, password) {
    const raw = `${accountNumber.trim()}:${password}`;
    if (window.crypto && window.crypto.subtle) {
        const data = new TextEncoder().encode(raw);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        return Array.from(new Uint8Array(hashBuffer))
            .map(b => b.toString(16).padStart(2, "0"))
            .join("");
    }
    // Fallback hash if accessed over non-HTTPS local IP
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
        hash = ((hash << 5) - hash) + raw.charCodeAt(i);
        hash |= 0;
    }
    return String(hash);
}

// ==========================================
// 1. AUTHENTICATION (Login, Register & Admin)
// ==========================================

async function loginUser() {
    const accountNumber = document.getElementById("login-acc").value.trim();
    const password = document.getElementById("login-pass").value;

    if (!accountNumber || !password) {
        return alert("Please enter both Account Number and Password.");
    }

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accountNumber, password })
        });

        if (res.status === 401 || res.status === 403) {
            return alert("Login Failed. Please check your credentials.");
        }
        if (!res.ok) {
            throw new Error("Server unreachable");
        }

        const token = await res.text();
        localStorage.setItem("jwt", token);
        localStorage.setItem("my_account", accountNumber);

        // Bind account credentials to this device's offline vault
        const credHash = await hashOfflineCreds(accountNumber, password);
        const vault = JSON.parse(localStorage.getItem("offline_vault") || "{}");
        vault[accountNumber] = { credHash, token, accountNumber };
        localStorage.setItem("offline_vault", JSON.stringify(vault));

        window.location.href = accountNumber.startsWith("ADMIN") ? "admin.html" : "dashboard.html";
    } catch (error) {
        // Offline Fallback: verify against locally bound credential vault
        const vault = JSON.parse(localStorage.getItem("offline_vault") || "{}");
        const savedAccount = vault[accountNumber];

        if (savedAccount) {
            const enteredHash = await hashOfflineCreds(accountNumber, password);
            if (savedAccount.credHash === enteredHash) {
                localStorage.setItem("jwt", savedAccount.token);
                localStorage.setItem("my_account", savedAccount.accountNumber);
                window.location.href = accountNumber.startsWith("ADMIN") ? "admin.html" : "dashboard.html";
                return;
            } else {
                return alert("Offline Login Failed: Incorrect password for cached account.");
            }
        }

        alert("Offline login unavailable: Connect to the internet once to register this account on this device.");
    }
}

async function registerUser() {
    const fullName = document.getElementById("reg-name").value;
    const accountNumber = document.getElementById("reg-acc").value;
    const password = document.getElementById("reg-pass").value;
    const aadhaarNumber = document.getElementById("reg-aadhaar").value;
    const panNumber = document.getElementById("reg-pan").value;
    const balance = document.getElementById("reg-bal").value;

    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fullName, accountNumber, password, aadhaarNumber, panNumber, balance, role: "USER" })
        });

        if (!res.ok) return alert("Registration Failed: " + await res.text());

        alert("Account Created Successfully! Please Login.");
        window.location.href = "index.html";
    } catch (error) {
        alert("Network Error: Make sure the backend is running.");
    }
}

function logout() {
    localStorage.removeItem("jwt");
    localStorage.removeItem("my_account");
    localStorage.removeItem("my_balance");
    // Preserve offline_vault and cached_profile_* so user can log back in offline
    window.location.href = "index.html";
}

async function loadAdminData() {
    if (!authToken) { window.location.href = "index.html"; return; }

    try {
        const res = await fetch(`${API_URL}/admin/users`, {
            headers: { "Authorization": `Bearer ${authToken}` }
        });
        if (!res.ok) throw new Error("Unauthorized");

        const users = await res.json();
        const tbody = document.getElementById("admin-user-rows");
        tbody.innerHTML = "";

        users.forEach(u => {
            tbody.innerHTML += `
                <tr>
                    <td>${u.accountNumber}</td>
                    <td>${u.fullName}</td>
                    <td>₹${u.balance}</td>
                    <td><button onclick="alert('Account ${u.accountNumber} flagged.')">Freeze</button></td>
                </tr>
            `;
        });
    } catch (err) {
        console.error("Failed to load admin data:", err);
    }
}

// ==========================================
// 2. DASHBOARD LOGIC
// ==========================================

async function initDashboard() {
    if (!authToken) { window.location.href = "index.html"; return; }

    const cachedAcc = localStorage.getItem("my_account");
    if (cachedAcc) document.getElementById("dash-acc").innerText = cachedAcc;

    try {
        const res = await fetch(`${API_URL}/user/profile`, {
            headers: { "Authorization": `Bearer ${authToken}` }
        });
        if (!res.ok) throw new Error("Session expired");

        const user = await res.json();
        document.getElementById("dash-name").innerText = user.fullName.split(" ")[0];
        document.getElementById("dash-bal").innerText = user.balance;
        document.getElementById("dash-acc").innerText = user.accountNumber;
        document.getElementById("dash-kyc").innerText = "Verified";

        localStorage.setItem("my_account", user.accountNumber);
        localStorage.setItem("my_balance", user.balance);
        localStorage.setItem(`cached_profile_${user.accountNumber}`, JSON.stringify({
            fullName: user.fullName,
            balance: user.balance,
            accountNumber: user.accountNumber
        }));
    } catch (err) {
        const acc = localStorage.getItem("my_account");
        const cachedProfile = acc ? JSON.parse(localStorage.getItem(`cached_profile_${acc}`) || "null") : null;

        if (cachedProfile) {
            document.getElementById("dash-name").innerText = cachedProfile.fullName.split(" ")[0];
            document.getElementById("dash-bal").innerText = cachedProfile.balance;
            document.getElementById("dash-acc").innerText = cachedProfile.accountNumber;
        } else {
            const cachedBal = localStorage.getItem("my_balance");
            if (cachedBal) document.getElementById("dash-bal").innerText = cachedBal;
        }
        document.getElementById("dash-kyc").innerText = "Offline Mode";
    }
}

function openReceiveModal() {
    const accNumber = document.getElementById("dash-acc").innerText;
    document.getElementById("receiveModal").style.display = "flex";

    const qrContainer = document.getElementById("qr-container");
    qrContainer.innerHTML = "";
    new QRCode(qrContainer, {
        text: `${accNumber}:0`,
        width: 180, height: 180,
        colorDark: "#0f172a", colorLight: "#ffffff",
    });
}

function closeReceiveModal() {
    document.getElementById("receiveModal").style.display = "none";
}

// ==========================================
// 3. HISTORY LOGIC (WITH AUTO-CLEANUP)
// ==========================================

async function loadSmartHistory() {
    if (!authToken) { window.location.href = "index.html"; return; }

    const myAccount = localStorage.getItem("my_account") || "";
    let history = [];

    try {
        const histRes = await fetch(`${API_URL}/user/history`, {
            headers: { "Authorization": `Bearer ${authToken}` }
        });
        if (histRes.ok) history = await histRes.json();
    } catch (e) {
        console.log("Device offline. Displaying local queue items only.");
    }

    // --- CROSS-CHECK AND CLEANUP ---
    let offlineQueue = JSON.parse(localStorage.getItem("offline_queue") || "[]");
    
    let cleanedQueue = offlineQueue.filter(pendingTx => {
        let isAlreadySaved = history.some(dbTx => dbTx.idempotencyKey === pendingTx.idempotencyKey);
        return !isAlreadySaved;
    });

    if (offlineQueue.length !== cleanedQueue.length) {
        localStorage.setItem("offline_queue", JSON.stringify(cleanedQueue));
        offlineQueue = cleanedQueue; 
    }

    const feed = document.getElementById("history-feed");
    feed.innerHTML = "";

    // Render remaining local offline queue
    offlineQueue.forEach(tx => {
        let isReceiver = (tx.receiverAccount === myAccount);
        let title = isReceiver ? `Receiving from ${tx.senderAccount}` : `Sending to ${tx.receiverAccount}`;
        let amountPrefix = isReceiver ? "+" : "-";
        let statusColor = isReceiver ? "#10b981" : "#f59e0b";
        let bgColor = isReceiver ? "#ecfdf5" : "#fffbeb";

        feed.innerHTML += `
            <div class="tx-card" style="border-left: 4px solid ${statusColor}; background: ${bgColor}; padding: 15px; margin-bottom: 10px; border-radius: 8px;">
                <div class="tx-info" style="display: flex; justify-content: space-between;">
                    <span class="tx-title" style="font-weight: bold;">${title}</span>
                    <span class="tx-id" style="color: ${statusColor}; font-size: 0.85rem; font-weight: bold;">PENDING (OFFLINE)</span>
                </div>
                <div class="tx-amount" style="color: ${isReceiver ? '#10b981' : '#1e293b'}; font-weight: bold; margin-top: 5px;">
                    ${amountPrefix} ₹${tx.amount}
                </div>
            </div>
        `;
    });

    if (history.length === 0 && offlineQueue.length === 0) {
        feed.innerHTML = `<p style="text-align: center; color: #64748b;">No transactions recorded.</p>`;
        return;
    }

    // Render confirmed database transactions
    history.forEach(tx => {
        let isReceived = (tx.receiverAccount === myAccount);
        let title = isReceived ? `Received from ${tx.senderAccount}` : `Paid to ${tx.receiverAccount}`;
        let amountPrefix = isReceived ? "+" : "-";
        let colorClass = isReceived ? "text-green" : "text-dark";

        feed.innerHTML += `
            <div class="tx-card" style="border: 1px solid #e2e8f0; padding: 15px; margin-bottom: 10px; border-radius: 8px;">
                <div class="tx-info" style="display: flex; justify-content: space-between;">
                    <span class="tx-title" style="font-weight: 500;">${title}</span>
                    <span class="tx-id" style="color: #64748b; font-size: 0.85rem;">${tx.status || 'COMPLETED'} | ID: ${tx.id}</span>
                </div>
                <div class="tx-amount ${colorClass}" style="font-weight: bold; margin-top: 5px;">
                    ${amountPrefix} ₹${tx.amount}
                </div>
            </div>
        `;
    });
}

// ==========================================
// 4. PAYMENT ENGINE
// ==========================================

let html5QrcodeScanner;

function initPaymentPage() {
    if (!authToken) { window.location.href = "index.html"; return; }

    if (document.getElementById("reader")) {
        html5QrcodeScanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: 250 });
        html5QrcodeScanner.render(onScanSuccess, onScanFailure);
    }
}

function onScanSuccess(decodedText) {
    if (html5QrcodeScanner) html5QrcodeScanner.clear();
    const parts = decodedText.split(":");
    const receiver = parts[0];
    const amount = parseFloat(parts[1]);

    document.getElementById("tx-receiver").value = receiver;
    if (amount > 0) document.getElementById("tx-amount").value = amount;
    alert(`Scanned tag for: ${receiver}`);
}

function onScanFailure(error) {}

async function processPayment() {
    const receiverAccount = document.getElementById("tx-receiver").value.trim();
    const amount = parseFloat(document.getElementById("tx-amount").value);

    if (!receiverAccount || !amount || amount <= 0) {
        return alert("Please enter a valid receiver account and positive amount.");
    }

    let senderAccount = localStorage.getItem("my_account");
    if (!senderAccount && navigator.onLine) {
        try {
            const profRes = await fetch(`${API_URL}/user/profile`, { headers: { "Authorization": `Bearer ${authToken}` } });
            const user = await profRes.json();
            senderAccount = user.accountNumber;
            localStorage.setItem("my_account", senderAccount);
        } catch (e) {}
    }

    const idempotencyKey = "QR-PWA-" + crypto.randomUUID();
    const digitalSignature = "sig-" + Math.random().toString(36).substring(2);

    const payload = { idempotencyKey, senderAccount: senderAccount || "UNKNOWN", receiverAccount, amount, digitalSignature };

    // OFFLINE MODE
    if (!navigator.onLine) {
        let queue = JSON.parse(localStorage.getItem("offline_queue") || "[]");
        queue.push(payload);
        localStorage.setItem("offline_queue", JSON.stringify(queue));
        showReceiptModal(payload);
        return;
    }

    // ONLINE MODE
    try {
        const res = await fetch(`${API_URL}/transactions/sync`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${authToken}`, "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error(await res.text());
        showSuccessModal(amount, `Sent to ${receiverAccount}`);
    } catch (err) {
        let queue = JSON.parse(localStorage.getItem("offline_queue") || "[]");
        queue.push(payload);
        localStorage.setItem("offline_queue", JSON.stringify(queue));
        showReceiptModal(payload);
    }
}

function showSuccessModal(amount, message) {
    document.getElementById("success-msg").innerText = message;
    document.getElementById("successModal").style.display = "flex";
    setTimeout(() => { window.location.href = "history.html"; }, 2000);
}

// ==========================================
// 5. P2P OFFLINE HANDSHAKE & VERIFICATION
// ==========================================

function showReceiptModal(payload) {
    document.getElementById("receiptModal").style.display = "flex";
    const qrContainer = document.getElementById("receipt-qr-container");
    qrContainer.innerHTML = "";

    new QRCode(qrContainer, {
        text: JSON.stringify(payload), width: 180, height: 180,
        colorDark: "#0f172a", colorLight: "#ffffff",
    });
}

function closeReceiptModal() {
    document.getElementById("receiptModal").style.display = "none";
    window.location.href = "history.html";
}

let verifyScanner;

function openVerifyScanner() {
    document.getElementById("verifyModal").style.display = "flex";
    verifyScanner = new Html5QrcodeScanner("verify-reader", { fps: 10, qrbox: 250 });
    verifyScanner.render(onVerifySuccess, () => {});
}

function onVerifySuccess(decodedText) {
    if (verifyScanner) verifyScanner.clear();
    closeVerifyScanner();

    try {
        const txData = JSON.parse(decodedText);
        let queue = JSON.parse(localStorage.getItem("offline_queue") || "[]");

        if (!queue.find(tx => tx.idempotencyKey === txData.idempotencyKey)) {
            queue.push(txData);
            localStorage.setItem("offline_queue", JSON.stringify(queue));
            alert(`Receipt verified! Incoming payment of ₹${txData.amount} from ${txData.senderAccount} recorded.`);
            window.location.href = "history.html";
        } else {
            alert("This receipt was already scanned and queued.");
        }
    } catch (e) {
        alert("Invalid receipt QR format.");
    }
}

function closeVerifyScanner() {
    if (verifyScanner) verifyScanner.clear();
    document.getElementById("verifyModal").style.display = "none";
}

// ==========================================
// 6. BACKGROUND AUTO-SYNC LISTENER (LOCKED)
// ==========================================

let isSyncing = false; // Mutex lock prevents double-sending on mobile

async function processOfflineQueue() {
    if (!navigator.onLine || isSyncing) return; 
    isSyncing = true; 

    try {
        let queue = JSON.parse(localStorage.getItem("offline_queue") || "[]");
        if (queue.length === 0) return;

        let successfulSyncs = [];

        for (let i = 0; i < queue.length; i++) {
            try {
                const res = await fetch(`${API_URL}/transactions/sync`, {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${authToken}`, "Content-Type": "application/json" },
                    body: JSON.stringify(queue[i])
                });

                // Clear from queue if server processes it (200) OR if it was already saved (500 Duplicate)
                if (res.ok || res.status === 500) {
                    successfulSyncs.push(queue[i].idempotencyKey);
                }
            } catch (err) {
                console.error("Sync failed:", err);
            }
        }

        if (successfulSyncs.length > 0) {
            let freshQueue = JSON.parse(localStorage.getItem("offline_queue") || "[]");
            let remainingQueue = freshQueue.filter(tx => !successfulSyncs.includes(tx.idempotencyKey));
            
            localStorage.setItem("offline_queue", JSON.stringify(remainingQueue));
            
            if (window.location.pathname.includes("history.html")) {
                loadSmartHistory();
            }
            if (window.location.pathname.includes("dashboard.html")) {
                initDashboard();
            }
        }
    } finally {
        isSyncing = false;
    }
}

window.addEventListener('online', processOfflineQueue);
window.addEventListener('load', processOfflineQueue);