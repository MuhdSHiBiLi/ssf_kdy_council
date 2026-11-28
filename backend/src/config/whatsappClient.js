const path = require("path");
const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcodeTerminal = require("qrcode-terminal");
const QRCode = require("qrcode");
const AuthService = require("../services/authService");

const AUTH_DATA_PATH = path.join(__dirname, "..", "..", ".wwebjs_auth");

const botState = {
    state: "initializing", // initializing | disconnected | qr | loading | authenticated | ready
    loadingPercent: 0,
    qr: null,
    qrDataUrl: null,
    linkedNumber: null,
    pushname: null,
    lastError: null,
};

let client = null;

function initWhatsAppClient() {
    console.log("[WHATSAPP] Launching Chromium & initializing client...");
    botState.state = "initializing";
    botState.lastError = null;

    client = new Client({
        authStrategy: new LocalAuth({
            clientId: "ssf-kondotty-council",
            dataPath: AUTH_DATA_PATH,
        }),
        authTimeoutMs: 120000,
        bypassCSP: true,
        userAgent:
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        webVersionCache: {
            type: "none",
        },
        puppeteer: {
            headless: true,
            protocolTimeout: 0,
            args: [
                "--no-sandbox",
                "--disable-gpu",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-accelerated-2d-canvas",
                "--no-first-run",
                "--no-zygote",
                "--disable-background-networking",
                "--disable-extensions",
                "--disable-sync",
                "--disable-default-apps",
                "--disable-background-timer-throttling",
                "--disable-backgrounding-occluded-windows",
                "--disable-renderer-backgrounding",
                "--use-fake-ui-for-media-stream",
                "--use-fake-device-for-media-stream",
                "--autoplay-policy=no-user-gesture-required",
            ],
        },
    });

    client.on("qr", async (qr) => {
        botState.state = "qr";
        botState.qr = qr;
        try {
            botState.qrDataUrl = await QRCode.toDataURL(qr);
        } catch (err) {
            console.error("[WHATSAPP] Failed to generate QR image:", err);
        }
        console.log("\n[WHATSAPP] QR received! Scan below or open http://localhost:3001/qr");
        qrcodeTerminal.generate(qr, { small: true });
    });

    client.on("loading_screen", (percent, message) => {
        botState.state = "loading";
        botState.loadingPercent = percent;
        console.log(`[WHATSAPP] Loading: ${percent}% ${message || ""}`);
    });

    client.on("authenticated", () => {
        botState.state = "authenticated";
        botState.qr = null;
        botState.qrDataUrl = null;
        console.log("[WHATSAPP] Authenticated.");
    });

    client.on("auth_failure", (msg) => {
        botState.state = "disconnected";
        botState.lastError = msg;
        console.error("[WHATSAPP] Auth failure:", msg);
    });

        client.on("ready", async () => {
            try {
                const ctx = client.pupBrowser?.defaultBrowserContext?.();
                if (ctx) {
                    await ctx.overridePermissions("https://web.whatsapp.com", [
                        "microphone",
                        "camera",
                    ]);
                }
            } catch { }
            botState.state = "ready";
            botState.loadingPercent = 100;
            botState.qr = null;
            botState.qrDataUrl = null;
            botState.linkedNumber = client.info?.wid?.user || null;
            botState.pushname = client.info?.pushname || null;
            console.log(
                `[WHATSAPP] Ready! Linked number: +${botState.linkedNumber} (${botState.pushname || "Bot"})`
            );
        });

        client.on("disconnected", (reason) => {
            botState.state = "disconnected";
            botState.linkedNumber = null;
            botState.qr = null;
            botState.qrDataUrl = null;
            console.warn("[WHATSAPP] Disconnected:", reason);
        });

        client.on("message", async (msg) => {
            if (!msg || msg.from.includes("@broadcast") || msg.from.includes("@g.us")) {
                return;
            }
            try {
                const contact = await msg.getContact();
                const senderNumber =
                    contact?.id?.user || msg.from.split("@")[0];
                await AuthService.handleFallbackMessage(msg, senderNumber);
            } catch (err) {
                console.error("[WHATSAPP] Error handling incoming message:", err);
            }
        });

        client.initialize().catch((err) => {
            botState.state = "disconnected";
            botState.lastError = err?.message || String(err);
            console.error("[WHATSAPP] Initialization error:", err);
        });
    }

function getClient() {
            return client;
        }

function getBotState() {
            return botState;
        }

async function requestPairingCode(rawPhone) {
            if (!client) {
                throw new Error("WhatsApp client is not initialized yet.");
            }
            const digits = String(rawPhone || "").replace(/\D/g, "");
            const normalized = digits.length === 10 ? `91${digits}` : digits;
            if (normalized.length < 10) {
                throw new Error("Enter a valid 10-digit WhatsApp number.");
            }
            if (typeof client.requestPairingCode !== "function") {
                throw new Error("Pairing code is not supported by this whatsapp-web.js build.");
            }
            const code = await client.requestPairingCode(normalized, true);
            return String(code);
        }

module.exports = {
            initWhatsAppClient,
            getClient,
            getBotState,
            requestPairingCode,
        };
