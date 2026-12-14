import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(
  process.env.PORT && process.env.PORT !== '8080'
    ? process.env.PORT
    : process.env.DEFAULT_APP_PORT || 3000,
);
const HOST = '0.0.0.0';
const MARZPAY_BASE_URL = (process.env.MARZPAY_BASE_URL || 'https://wallet.wearemarz.com/api/v1').replace(/\/$/, '');
const MARZPAY_API_KEY = (process.env.MARZPAY_API_KEY || '').trim();
const MARZPAY_API_SECRET = (process.env.MARZPAY_API_SECRET || '').trim();
const MARZPAY_CALLBACK_URL =
  process.env.MARZPAY_CALLBACK_URL || 'https://dorafashions.online/api/marzpay/webhook';

function isMarzPayConfigured(): boolean {
  return (
    MARZPAY_API_KEY.length > 0 &&
    MARZPAY_API_SECRET.length > 0 &&
    !MARZPAY_API_KEY.toLowerCase().includes('default_value') &&
    !MARZPAY_API_SECRET.toLowerCase().includes('default_value')
  );
}

function buildBasicAuthHeader(): string | null {
  if (!isMarzPayConfigured()) return null;
  const encoded = Buffer.from(`${MARZPAY_API_KEY}:${MARZPAY_API_SECRET}`, 'utf8').toString('base64');
  return `Basic ${encoded}`;
}

function normalizeUgandaPhone(raw: unknown): string | null {
  const digits = String(raw || '').replace(/[^0-9+]/g, '').trim();
  if (/^\+2567[0-9]{8}$/.test(digits)) return digits;
  if (/^2567[0-9]{8}$/.test(digits)) return `+${digits}`;
  if (/^07[0-9]{8}$/.test(digits)) return `+256${digits.slice(1)}`;
  if (/^7[0-9]{8}$/.test(digits)) return `+256${digits}`;
  return null;
}

function detectProvider(normalizedPhone: string): 'mtn' | 'airtel' | 'mobile_money' {
  const localPrefix = '0' + normalizedPhone.replace(/^\+256/, '').slice(0, 2);
  if (['077', '078', '076', '039'].includes(localPrefix)) return 'mtn';
  if (['070', '075', '074', '020'].includes(localPrefix)) return 'airtel';
  return 'mobile_money';
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'dorah-fashions-marzpay-backend',
      configured: isMarzPayConfigured(),
    });
  });

  app.post('/api/marzpay/collect', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const amount = Number(body.amount);
    const phone = normalizeUgandaPhone(body.phoneNumber || body.phone_number);
    const orderId = String(body.orderId || '').trim();
    const orderNumber = String(body.orderNumber || '').trim();
    const customerId = String(body.customerId || '').trim();
    const reference = String(body.reference || crypto.randomUUID()).trim();

    if (!Number.isFinite(amount) || amount < 500 || amount > 500_000_000) {
      res.status(400).json({ error: 'Amount must be between 500 and 500,000,000 UGX.' });
      return;
    }
    if (!phone) {
      res.status(400).json({ error: 'Invalid Uganda mobile money number. Use +2567XXXXXXXX or 07XXXXXXXX.' });
      return;
    }
    if (!orderId) {
      res.status(400).json({ error: 'orderId is required.' });
      return;
    }

    const provider = detectProvider(phone);
    const authHeader = buildBasicAuthHeader();

    if (!authHeader) {
      res.status(200).json({
        reference,
        providerUuid: null,
        status: 'awaiting_credentials',
        provider,
        mode: 'unconfigured',
        phoneNumber: phone,
        isLiveApiCall: false,
        message:
          'Saved in Local SQL Ledger & Store. Set MARZPAY_API_KEY and MARZPAY_API_SECRET in environment variables to dispatch live USSD prompts.',
      });
      return;
    }

    try {
      const upstream = await fetch(`${MARZPAY_BASE_URL}/collect-money`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(amount),
          phone_number: phone,
          reference,
          description: String(body.description || `Dorah Fashions Order ${orderNumber || orderId}`).slice(0, 120),
          callback_url: MARZPAY_CALLBACK_URL,
          country: 'UG',
          metadata: [{ orderId, orderNumber, customerId }],
        }),
      });

      const data = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
      const dataObj = (data.data || {}) as Record<string, unknown>;
      const tx = (dataObj.transaction || {}) as Record<string, unknown>;
      const collection = (dataObj.collection || {}) as Record<string, unknown>;

      if (!upstream.ok) {
        res.status(200).json({
          reference,
          providerUuid: null,
          status: 'failed',
          provider,
          mode: 'sandbox',
          phoneNumber: phone,
          isLiveApiCall: true,
          message:
            typeof data.message === 'string' && data.message.trim()
              ? data.message.slice(0, 280)
              : `MarzPay API responded with HTTP ${upstream.status}.`,
        });
        return;
      }

      const rawStatus = String(tx.status || '').toLowerCase().trim();
      const normalizedStatus =
        ['completed', 'success', 'successful', 'paid'].includes(rawStatus)
          ? 'completed'
          : ['failed', 'declined', 'rejected', 'cancelled'].includes(rawStatus)
            ? 'failed'
            : rawStatus === 'pending'
              ? 'pending'
              : 'processing';

      const rawProvider = String(collection.provider || '').toLowerCase().trim();
      const resolvedProvider = rawProvider === 'mtn' || rawProvider === 'airtel' ? rawProvider : provider;
      const rawMode = String(collection.mode || '').toLowerCase().trim();

      res.status(200).json({
        reference: typeof tx.reference === 'string' && tx.reference ? tx.reference : reference,
        providerUuid: typeof tx.uuid === 'string' && tx.uuid && tx.uuid !== 'null' ? tx.uuid : null,
        status: normalizedStatus,
        provider: resolvedProvider,
        mode: rawMode === 'live' ? 'live' : 'sandbox',
        phoneNumber: typeof collection.phone_number === 'string' && collection.phone_number ? collection.phone_number : phone,
        isLiveApiCall: true,
        message:
          typeof data.message === 'string' && data.message.trim()
            ? data.message.slice(0, 280)
            : 'Collection request processed.',
      });
    } catch (err) {
      res.status(200).json({
        reference,
        providerUuid: null,
        status: 'failed',
        provider,
        mode: 'sandbox',
        phoneNumber: phone,
        isLiveApiCall: false,
        message: err instanceof Error ? err.message : 'Network error contacting MarzPay API.',
      });
    }
  });

  app.get('/api/marzpay/status/:id', async (req: Request, res: Response) => {
    const id = encodeURIComponent(String(req.params.id || '').trim());
    const fallbackPhone = String(req.query.phone || '');
    const fallbackProvider = String(req.query.provider || 'mobile_money');
    const reference = String(req.query.reference || id);
    const useRefEndpoint = req.query.byReference === 'true';

    if (!id) {
      res.status(400).json({ error: 'Transaction UUID or reference is required.' });
      return;
    }

    const authHeader = buildBasicAuthHeader();
    if (!authHeader) {
      res.status(200).json({
        reference,
        providerUuid: useRefEndpoint ? null : id,
        status: 'awaiting_credentials',
        provider: fallbackProvider,
        mode: 'unconfigured',
        phoneNumber: fallbackPhone,
        isLiveApiCall: false,
        message: 'Configure MARZPAY_API_KEY and MARZPAY_API_SECRET to poll live MarzPay status.',
      });
      return;
    }

    try {
      const endpoint = useRefEndpoint
        ? `${MARZPAY_BASE_URL}/collect-money/${id}`
        : `${MARZPAY_BASE_URL}/transactions/${id}`;

      const upstream = await fetch(endpoint, {
        method: 'GET',
        headers: { Authorization: authHeader, Accept: 'application/json' },
      });

      const data = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
      const dataObj = (data.data || {}) as Record<string, unknown>;
      const tx = (dataObj.transaction || {}) as Record<string, unknown>;
      const collection = (dataObj.collection || {}) as Record<string, unknown>;

      if (!upstream.ok) {
        res.status(200).json({
          reference,
          providerUuid: useRefEndpoint ? null : id,
          status: 'failed',
          provider: fallbackProvider,
          mode: 'sandbox',
          phoneNumber: fallbackPhone,
          isLiveApiCall: true,
          message:
            typeof data.message === 'string' && data.message.trim()
              ? data.message.slice(0, 280)
              : `MarzPay API responded with HTTP ${upstream.status}.`,
        });
        return;
      }

      const rawStatus = String(tx.status || '').toLowerCase().trim();
      const normalizedStatus =
        ['completed', 'success', 'successful', 'paid'].includes(rawStatus)
          ? 'completed'
          : ['failed', 'declined', 'rejected', 'cancelled'].includes(rawStatus)
            ? 'failed'
            : rawStatus === 'pending'
              ? 'pending'
              : 'processing';

      res.status(200).json({
        reference: typeof tx.reference === 'string' && tx.reference ? tx.reference : reference,
        providerUuid: typeof tx.uuid === 'string' && tx.uuid && tx.uuid !== 'null' ? tx.uuid : null,
        status: normalizedStatus,
        provider:
          typeof collection.provider === 'string' && ['mtn', 'airtel'].includes(collection.provider.toLowerCase())
            ? collection.provider.toLowerCase()
            : fallbackProvider,
        mode: String(collection.mode || '').toLowerCase() === 'live' ? 'live' : 'sandbox',
        phoneNumber: typeof collection.phone_number === 'string' && collection.phone_number ? collection.phone_number : fallbackPhone,
        isLiveApiCall: true,
        message:
          typeof data.message === 'string' && data.message.trim()
            ? data.message.slice(0, 280)
            : 'Transaction status verified.',
      });
    } catch {
      res.status(502).json({ error: 'Upstream MarzPay status check failed.' });
    }
  });

  app.post('/api/marzpay/webhook', (req: Request, res: Response) => {
    const event = (req.body || {}) as Record<string, unknown>;
    const dataObj = (event.data || {}) as Record<string, unknown>;
    const tx = (dataObj.transaction || event.transaction || {}) as Record<string, unknown>;
    res.status(200).json({
      received: true,
      reference: tx.reference || null,
      uuid: tx.uuid || null,
      status: tx.status || 'received',
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Dorah Fashions server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Dorah Fashions server:', err);
  process.exit(1);
});
