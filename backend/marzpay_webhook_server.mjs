/**
 * DORAH FASHIONS — MarzPay Backend Proxy & Webhook Receiver
 * Deploy to Node.js 20+ / Cloud Run / Firebase Functions with environment variables:
 *   MARZPAY_API_KEY, MARZPAY_API_SECRET, MARZPAY_BASE_URL, MARZPAY_CALLBACK_URL, PORT
 */

import http from "node:http";
import crypto from "node:crypto";

const PORT = Number(process.env.PORT || 8080);
const MARZPAY_BASE_URL = (process.env.MARZPAY_BASE_URL || "https://wallet.wearemarz.com/api/v1").replace(/\/$/, "");
const MARZPAY_API_KEY = process.env.MARZPAY_API_KEY || "";
const MARZPAY_API_SECRET = process.env.MARZPAY_API_SECRET || "";
const MARZPAY_CALLBACK_URL = process.env.MARZPAY_CALLBACK_URL || "https://dorafashions.online/api/marzpay/webhook";

const ALLOWED_ORIGINS = new Set([
  "https://dorafashions.online",
  "https://www.dorafashions.online",
]);

function buildBasicAuthHeader() {
  if (!MARZPAY_API_KEY || !MARZPAY_API_SECRET) return null;
  const encoded = Buffer.from(`${MARZPAY_API_KEY}:${MARZPAY_API_SECRET}`, "utf8").toString("base64");
  return `Basic ${encoded}`;
}

function sendJson(res, statusCode, payload, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  res.writeHead(statusCode, headers);
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function normalizeUgandaPhone(raw) {
  const digits = String(raw || "").replace(/[^0-9+]/g, "");
  if (/^\+2567[0-9]{8}$/.test(digits)) return digits;
  if (/^2567[0-9]{8}$/.test(digits)) return `+${digits}`;
  if (/^07[0-9]{8}$/.test(digits)) return `+256${digits.slice(1)}`;
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const origin = req.headers.origin;

  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, {
      status: "ok",
      service: "dorah-fashions-marzpay-backend",
      configured: Boolean(MARZPAY_API_KEY && MARZPAY_API_SECRET),
    }, origin);
  }

  if (req.method === "POST" && url.pathname === "/api/marzpay/collect") {
    const authHeader = buildBasicAuthHeader();
    if (!authHeader) {
      return sendJson(res, 503, { error: "MARZPAY_API_KEY and MARZPAY_API_SECRET are not configured." }, origin);
    }

    try {
      const body = await readJsonBody(req);
      const amount = Number(body.amount);
      const phone = normalizeUgandaPhone(body.phoneNumber || body.phone_number);
      const orderId = String(body.orderId || "").trim();

      if (!Number.isFinite(amount) || amount < 500 || amount > 500000000) {
        return sendJson(res, 400, { error: "Amount must be between 500 and 500,000,000 UGX." }, origin);
      }
      if (!phone) {
        return sendJson(res, 400, { error: "Invalid Uganda mobile money number. Use +2567XXXXXXXX or 07XXXXXXXX." }, origin);
      }
      if (!orderId) {
        return sendJson(res, 400, { error: "orderId is required." }, origin);
      }

      const reference = String(body.reference || crypto.randomUUID());
      const upstream = await fetch(`${MARZPAY_BASE_URL}/collect-money`, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          amount: Math.round(amount),
          phone_number: phone,
          reference,
          description: String(body.description || `Dorah Fashions Order ${orderId}`).slice(0, 120),
          callback_url: MARZPAY_CALLBACK_URL,
          country: "UG",
          metadata: [{ orderId }],
        }),
      });

      const data = await upstream.json().catch(() => ({}));
      return sendJson(res, upstream.status, data, origin);
    } catch (err) {
      return sendJson(res, 400, { error: err?.message || "Bad request" }, origin);
    }
  }

  if (req.method === "GET" && url.pathname.startsWith("/api/marzpay/status/")) {
    const authHeader = buildBasicAuthHeader();
    if (!authHeader) {
      return sendJson(res, 503, { error: "MARZPAY_API_KEY and MARZPAY_API_SECRET are not configured." }, origin);
    }
    const id = encodeURIComponent(url.pathname.replace("/api/marzpay/status/", "").trim());
    if (!id) return sendJson(res, 400, { error: "Transaction UUID or reference is required." }, origin);

    try {
      const upstream = await fetch(`${MARZPAY_BASE_URL}/transactions/${id}`, {
        method: "GET",
        headers: { Authorization: authHeader, Accept: "application/json" },
      });
      const data = await upstream.json().catch(() => ({}));
      return sendJson(res, upstream.status, data, origin);
    } catch {
      return sendJson(res, 502, { error: "Upstream MarzPay status check failed." }, origin);
    }
  }

  if (req.method === "POST" && url.pathname === "/api/marzpay/webhook") {
    try {
      const event = await readJsonBody(req);
      const tx = event?.data?.transaction || event?.transaction || {};
      return sendJson(res, 200, {
        received: true,
        reference: tx.reference || null,
        uuid: tx.uuid || null,
        status: tx.status || "received",
      }, origin);
    } catch {
      return sendJson(res, 400, { error: "Malformed webhook payload" }, origin);
    }
  }

  return sendJson(res, 404, { error: "Not found" }, origin);
});

server.listen(PORT, () => {
  console.log(`Dorah Fashions MarzPay backend listening on port ${PORT}`);
});
