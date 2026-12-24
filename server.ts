import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BLOCKED_HOSTS = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?$|metadata\.google\.internal$)|\.local$/i;
const TRAN_ID_REGEX = /^[A-Za-z0-9_-]{6,80}$/;
const HEADER_NAME_REGEX = /^[A-Za-z0-9-]{3,40}$/;
const ALLOWED_METHODS = new Set(['bkash', 'nagad', 'rocket', 'upay', 'card']);
const VERIFIED_STATUS_VALUES = new Set(['COMPLETED', 'COMPLETE', 'SUCCESS', 'SUCCESSFUL', 'PAID', 'VALID', 'VALIDATED']);
const FAILED_STATUS_VALUES = new Set(['FAILED', 'FAIL', 'ERROR', 'REJECTED', 'EXPIRED']);
const CANCELED_STATUS_VALUES = new Set(['CANCELLED', 'CANCELED', 'CANCEL']);
const MAX_STORED_RECORDS = 2000;
const RECORD_TTL_MS = 6 * 60 * 60 * 1000;

interface StoredPaymentRecord {
  tranId: string;
  invoiceId?: string;
  gatewayOrderNo?: string;
  status: 'pending' | 'verified' | 'failed' | 'canceled';
  method?: string;
  amount: number;
  currency: string;
  updatedAt: number;
}

const paymentRecords = new Map<string, StoredPaymentRecord>();

function prunePaymentRecords() {
  const now = Date.now();
  for (const [key, rec] of paymentRecords) {
    if (now - rec.updatedAt > RECORD_TTL_MS) {
      paymentRecords.delete(key);
    }
  }
  while (paymentRecords.size > MAX_STORED_RECORDS) {
    const oldestKey = paymentRecords.keys().next().value;
    if (!oldestKey) break;
    paymentRecords.delete(oldestKey);
  }
}

function getDeshiPayConfig() {
  const apiKey = process.env.DESHIPAY_API_KEY?.trim() || '';
  const appId = process.env.DESHIPAY_APP_ID?.trim() || '';
  const rawBaseUrl = process.env.DESHIPAY_API_BASE_URL?.trim() || '';
  const rawHeader = process.env.DESHIPAY_API_KEY_HEADER?.trim() || 'API-KEY';
  const createPath = process.env.DESHIPAY_CREATE_PATH?.trim() || '/api/v1/payment/create';
  const verifyPath = process.env.DESHIPAY_VERIFY_PATH?.trim() || '/api/v1/payment/verify';
  const webhookSecret = process.env.DESHIPAY_WEBHOOK_SECRET?.trim() || '';

  return {
    apiKey,
    appId,
    rawBaseUrl,
    headerName: HEADER_NAME_REGEX.test(rawHeader) ? rawHeader : 'API-KEY',
    createPath,
    verifyPath,
    webhookSecret,
    configured: Boolean(apiKey && rawBaseUrl),
  };
}

function parseSafeBaseUrl(rawUrl: string): URL {
  const trimmed = rawUrl.trim().replace(/^["']|["']$/g, '');
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:' || BLOCKED_HOSTS.test(parsed.hostname)) {
    throw new Error('DESHIPAY_API_BASE_URL must be a public https:// URL.');
  }
  return parsed;
}

function resolveGatewayEndpoint(baseUrl: URL, rawPath: string): URL {
  const trimmed = rawPath.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) {
    throw new Error('Gateway path cannot be empty.');
  }

  let resolved: URL;
  if (/^https?:\/\//i.test(trimmed)) {
    resolved = new URL(trimmed);
  } else {
    const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    if (normalized.startsWith('//')) {
      throw new Error('Gateway path cannot start with "//".');
    }
    resolved = new URL(normalized, baseUrl);
  }

  if (resolved.origin !== baseUrl.origin || resolved.protocol !== 'https:') {
    throw new Error('Gateway endpoint must remain on the same HTTPS origin as DESHIPAY_API_BASE_URL.');
  }
  return resolved;
}

function describeFetchError(err: unknown): {status: number; message: string} {
  if (err instanceof Error) {
    if (err.name === 'AbortError') {
      return {status: 504, message: 'Deshi Pay timed out before responding. Please check the base URL and path.'};
    }
    if (
      err.message.includes('DESHIPAY_API_BASE_URL') ||
      err.message.includes('Gateway path') ||
      err.message.includes('Gateway endpoint') ||
      err.message.includes('Invalid URL')
    ) {
      return {status: 400, message: err.message};
    }
    const cause = (err as {cause?: {code?: string; message?: string}}).cause;
    const code = cause?.code || '';
    if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
      return {status: 502, message: 'Deshi Pay domain could not be resolved (DNS error). Check DESHIPAY_API_BASE_URL.'};
    }
    if (code === 'ECONNREFUSED') {
      return {status: 502, message: 'Deshi Pay refused the connection. Check the base URL and port.'};
    }
    if (code === 'ETIMEDOUT' || code === 'UND_ERR_CONNECT_TIMEOUT') {
      return {status: 504, message: 'Connection to Deshi Pay timed out. Check DESHIPAY_API_BASE_URL.'};
    }
    if (code.includes('CERT') || code.includes('SSL') || code.includes('TLS')) {
      return {status: 502, message: `Secure TLS connection to Deshi Pay failed (${code}).`};
    }
    if (code) {
      return {status: 502, message: `Network error reaching Deshi Pay (${code}). Check DESHIPAY_API_BASE_URL and paths.`};
    }
  }
  return {
    status: 502,
    message: 'Unable to reach Deshi Pay right now. Please check your configuration and try again.',
  };
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && !BLOCKED_HOSTS.test(parsed.hostname);
  } catch {
    return false;
  }
}

const SAFE_PUBLIC_HOST_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+(?::\d{2,5})?$/i;

function isAllowedAppHost(candidateHostOnly: string, envHostOnly: string): boolean {
  if (!candidateHostOnly || !envHostOnly) return false;
  if (candidateHostOnly.toLowerCase() === envHostOnly.toLowerCase()) return true;
  const envSuffix = envHostOnly.replace(/^ais-(dev|pre)-/i, '');
  const candidateSuffix = candidateHostOnly.replace(/^ais-(dev|pre)-/i, '');
  return (
    envSuffix !== envHostOnly &&
    candidateSuffix !== candidateHostOnly &&
    envSuffix.toLowerCase() === candidateSuffix.toLowerCase()
  );
}

function getSafeAppBaseUrl(req: express.Request): string {
  const envUrl = process.env.APP_URL?.trim();
  let envOrigin = '';
  let envHostOnly = '';
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        envOrigin = parsed.origin;
        envHostOnly = parsed.hostname;
      }
    } catch {
      envOrigin = '';
    }
  }

  const forwardedHost = (req.get('x-forwarded-host') || '').split(',')[0].trim();
  const hostHeader = (req.get('host') || '').trim();
  const candidateHost = forwardedHost || hostHeader;
  const candidateHostOnly = candidateHost.replace(/:\d+$/, '');

  if (
    candidateHost &&
    SAFE_PUBLIC_HOST_REGEX.test(candidateHost) &&
    !BLOCKED_HOSTS.test(candidateHostOnly) &&
    envHostOnly &&
    isAllowedAppHost(candidateHostOnly, envHostOnly)
  ) {
    const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim().toLowerCase();
    const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
    return `${proto}://${candidateHost}`;
  }

  if (envOrigin) {
    return envOrigin;
  }
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const host = forwardedHost || hostHeader || 'localhost:3000';
  return `${proto}://${host}`;
}

function buildAuthHeaders(headerName: string, apiKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (headerName.toLowerCase() === 'authorization') {
    headers.Authorization = apiKey.startsWith('Bearer ') ? apiKey : `Bearer ${apiKey}`;
  } else {
    headers[headerName] = apiKey;
  }
  return headers;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function extractString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
}

function extractNumber(obj: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim()) {
      const parsed = Number(val);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

function asRecord(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : {};
}

interface VerificationResult {
  status: 'verified' | 'pending' | 'failed' | 'canceled';
  amount?: number;
  method?: string;
  gatewayOrderNo?: string;
  returnedTranId?: string;
}

async function verifyWithDeshiPay(params: {
  tranId: string;
  invoiceId?: string;
}): Promise<VerificationResult | null> {
  const cfg = getDeshiPayConfig();
  if (!cfg.configured) return null;

  const baseUrl = parseSafeBaseUrl(cfg.rawBaseUrl);
  const verifyUrl = resolveGatewayEndpoint(baseUrl, cfg.verifyPath);

  const payload: Record<string, string> = {
    order_id: params.tranId,
    merOrderNo: params.tranId,
    tran_id: params.tranId,
  };
  if (params.invoiceId) {
    payload.invoice_id = params.invoiceId;
    payload.payment_id = params.invoiceId;
  }
  if (cfg.appId) {
    payload.appId = cfg.appId;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  const res = await fetch(verifyUrl.toString(), {
    method: 'POST',
    headers: buildAuthHeaders(cfg.headerName, cfg.apiKey),
    body: JSON.stringify(payload),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout));

  if (!res.ok) return null;

  const rawJson = asRecord(await res.json().catch(() => ({})));
  const nested = asRecord(rawJson.data);
  const source = Object.keys(nested).length > 0 ? nested : rawJson;

  const rawStatus = extractString(source, ['status', 'payment_status', 'state', 'result']).toUpperCase();
  const amount = extractNumber(source, ['amount', 'paid_amount', 'total_amount']);
  const method = extractString(source, ['payment_method', 'payMethod', 'method', 'channel', 'card_type']);
  const gatewayOrderNo = extractString(source, ['transaction_id', 'trx_id', 'gatewayOrderNo', 'invoice_id', 'payment_id']);
  const metadata = asRecord(source.metadata);
  const returnedTranId =
    extractString(source, ['merOrderNo', 'order_id', 'tran_id', 'reference']) ||
    extractString(metadata, ['tranId', 'order_id', 'merOrderNo']);

  let status: VerificationResult['status'] = 'pending';
  if (VERIFIED_STATUS_VALUES.has(rawStatus)) {
    status = 'verified';
  } else if (CANCELED_STATUS_VALUES.has(rawStatus)) {
    status = 'canceled';
  } else if (FAILED_STATUS_VALUES.has(rawStatus)) {
    status = 'failed';
  }

  return {
    status,
    amount,
    method: method || undefined,
    gatewayOrderNo: gatewayOrderNo || undefined,
    returnedTranId: returnedTranId || undefined,
  };
}

function applyVerifiedRecord(
  tranId: string,
  existing: StoredPaymentRecord | undefined,
  result: VerificationResult,
  invoiceId?: string,
): StoredPaymentRecord {
  const tranMatches = !result.returnedTranId || result.returnedTranId === tranId;
  const amountMatches =
    !existing ||
    (typeof result.amount === 'number' &&
      Number.isFinite(result.amount) &&
      Math.abs(result.amount - existing.amount) < 0.05);

  const nextStatus: StoredPaymentRecord['status'] =
    result.status === 'verified'
      ? tranMatches && amountMatches
        ? 'verified'
        : 'failed'
      : result.status;

  const updated: StoredPaymentRecord = {
    tranId,
    invoiceId: invoiceId || existing?.invoiceId,
    gatewayOrderNo: result.gatewayOrderNo || existing?.gatewayOrderNo,
    status: nextStatus,
    method: result.method || existing?.method,
    amount: result.amount ?? existing?.amount ?? 0,
    currency: existing?.currency ?? 'BDT',
    updatedAt: Date.now(),
  };
  prunePaymentRecords();
  paymentRecords.set(tranId, updated);
  return updated;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '32kb'}));
  app.use(express.urlencoded({extended: false, limit: '32kb'}));

  // Public non-secret payment provider configuration status & format checks
  app.get('/api/payments/config', (_req, res) => {
    const cfg = getDeshiPayConfig();
    let baseUrlValid = false;
    let baseUrlHost = '';
    let baseUrlIssue = '';
    let createPathResolved = '';
    let createPathIssue = '';
    let verifyPathResolved = '';
    let verifyPathIssue = '';

    if (cfg.rawBaseUrl) {
      try {
        const parsed = parseSafeBaseUrl(cfg.rawBaseUrl);
        baseUrlValid = true;
        baseUrlHost = parsed.hostname;
        try {
          createPathResolved = resolveGatewayEndpoint(parsed, cfg.createPath).pathname;
        } catch (err) {
          createPathIssue = err instanceof Error ? err.message : 'Invalid create path.';
        }
        try {
          verifyPathResolved = resolveGatewayEndpoint(parsed, cfg.verifyPath).pathname;
        } catch (err) {
          verifyPathIssue = err instanceof Error ? err.message : 'Invalid verify path.';
        }
      } catch (err) {
        baseUrlIssue = err instanceof Error ? err.message : 'Invalid DESHIPAY_API_BASE_URL.';
      }
    }

    const rawHeader = process.env.DESHIPAY_API_KEY_HEADER?.trim() || 'API-KEY';
    const headerValid = HEADER_NAME_REGEX.test(rawHeader);

    res.json({
      provider: 'deshipay',
      configured: cfg.configured,
      hasBaseUrl: Boolean(cfg.rawBaseUrl),
      hasApiKey: Boolean(cfg.apiKey),
      hasAppId: Boolean(cfg.appId),
      hasWebhookSecret: Boolean(cfg.webhookSecret),
      baseUrlValid,
      baseUrlHost,
      baseUrlIssue: baseUrlIssue || undefined,
      createPath: createPathResolved || cfg.createPath,
      createPathIssue: createPathIssue || undefined,
      verifyPath: verifyPathResolved || cfg.verifyPath,
      verifyPathIssue: verifyPathIssue || undefined,
      headerName: headerValid ? rawHeader : 'API-KEY',
      headerValid,
    });
  });

  // Step 1: Create an automated Deshi Pay redirect checkout session
  app.post('/api/payments/deshipay/create', async (req, res) => {
    const cfg = getDeshiPayConfig();
    if (!cfg.configured) {
      res.status(503).json({
        ok: false,
        configured: false,
        error:
          'Deshi Pay is not configured yet. Add DESHIPAY_API_KEY and DESHIPAY_API_BASE_URL in AI Studio Secrets.',
      });
      return;
    }

    const body = asRecord(req.body);
    const amount = Number(body.amount);
    const rawCurrency = typeof body.currency === 'string' ? body.currency.trim().toUpperCase() : 'BDT';
    const currency = rawCurrency === 'USD' || rawCurrency === 'BDT' ? rawCurrency : 'BDT';
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 80) : '';
    const customerEmail =
      typeof body.customerEmail === 'string' && body.customerEmail.trim()
        ? body.customerEmail.trim().slice(0, 120)
        : 'customer@nnn.local';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim().slice(0, 32) : '';
    const customerAddress = typeof body.customerAddress === 'string' ? body.customerAddress.trim().slice(0, 200) : '';
    const productName = typeof body.productName === 'string' ? body.productName.trim().slice(0, 120) : 'NNN Order';
    const rawMethod = typeof body.preferredMethod === 'string' ? body.preferredMethod.trim().toLowerCase() : 'bkash';
    const preferredMethod = ALLOWED_METHODS.has(rawMethod) ? rawMethod : 'bkash';

    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
      res.status(400).json({ok: false, error: 'Invalid payment amount.'});
      return;
    }
    if (!customerName || !customerPhone || !customerAddress) {
      res.status(400).json({ok: false, error: 'Customer name, phone, and address are required.'});
      return;
    }

    const tranId = `NNN-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(1000, 9999)}`;
    const appBaseUrl = getSafeAppBaseUrl(req);
    const returnUrl = `${appBaseUrl}/api/payments/deshipay/callback?outcome=success&tran_id=${encodeURIComponent(tranId)}`;
    const cancelUrl = `${appBaseUrl}/api/payments/deshipay/callback?outcome=cancel&tran_id=${encodeURIComponent(tranId)}`;
    const failUrl = `${appBaseUrl}/api/payments/deshipay/callback?outcome=fail&tran_id=${encodeURIComponent(tranId)}`;
    const webhookUrl = `${appBaseUrl}/api/payments/deshipay/webhook`;

    try {
      const baseUrl = parseSafeBaseUrl(cfg.rawBaseUrl);
      const createUrl = resolveGatewayEndpoint(baseUrl, cfg.createPath);

      const requestPayload: Record<string, unknown> = {
        merOrderNo: tranId,
        order_id: tranId,
        amount: Number(amount.toFixed(2)),
        currency,
        payMethod: preferredMethod.toUpperCase(),
        payment_method: preferredMethod,
        full_name: customerName,
        email: customerEmail,
        phone: customerPhone,
        mobile: customerPhone,
        address: customerAddress,
        product_name: productName,
        returnUrl,
        redirect_url: returnUrl,
        success_url: returnUrl,
        cancel_url: cancelUrl,
        fail_url: failUrl,
        notifyUrl: webhookUrl,
        webhook_url: webhookUrl,
        metadata: {
          tranId,
          order_id: tranId,
          merOrderNo: tranId,
          preferredMethod,
        },
      };
      if (cfg.appId) {
        requestPayload.appId = cfg.appId;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const gatewayRes = await fetch(createUrl.toString(), {
        method: 'POST',
        headers: buildAuthHeaders(cfg.headerName, cfg.apiKey),
        body: JSON.stringify(requestPayload),
        signal: controller.signal,
      }).finally(() => clearTimeout(timeout));

      const rawJson = asRecord(await gatewayRes.json().catch(() => ({})));
      const nested = asRecord(rawJson.data);
      const source = Object.keys(nested).length > 0 ? nested : rawJson;

      const paymentUrl = extractString(source, [
        'payment_url',
        'paymentUrl',
        'payUrl',
        'pay_url',
        'redirect_url',
        'redirectUrl',
        'checkout_url',
        'url',
      ]);
      const invoiceId = extractString(source, ['invoice_id', 'payment_id', 'gatewayOrderNo', 'order_id']);

      if (!gatewayRes.ok || !paymentUrl || !isSafeHttpsUrl(paymentUrl)) {
        const errorObj = asRecord(rawJson.error);
        const message =
          extractString(errorObj, ['message', 'code']) ||
          extractString(rawJson, ['message', 'error', 'failedreason']);
        const code = extractString(errorObj, ['code']);
        const detail =
          code && message && code !== message
            ? `${message} (${code})`
            : message || `Could not start Deshi Pay checkout session (HTTP ${gatewayRes.status}).`;
        res.status(502).json({
          ok: false,
          error: detail,
        });
        return;
      }

      prunePaymentRecords();
      paymentRecords.set(tranId, {
        tranId,
        invoiceId: invoiceId && invoiceId !== tranId ? invoiceId : undefined,
        status: 'pending',
        method: preferredMethod,
        amount: Number(amount.toFixed(2)),
        currency,
        updatedAt: Date.now(),
      });

      res.json({
        ok: true,
        tranId,
        paymentUrl,
      });
    } catch (err) {
      const info = describeFetchError(err);
      res.status(info.status).json({
        ok: false,
        error: info.message,
      });
    }
  });

  // Step 2: Automated return callback (GET or POST) from Deshi Pay hosted checkout
  const handleCallback = async (req: express.Request, res: express.Response) => {
    const query = asRecord(req.query);
    const body = asRecord(req.body);
    const outcome = extractString(query, ['outcome']).toLowerCase();
    const tranId =
      extractString(query, ['tran_id', 'order_id', 'merOrderNo']) ||
      extractString(body, ['tran_id', 'order_id', 'merOrderNo']);
    const invoiceId =
      extractString(query, ['invoice_id', 'payment_id', 'gatewayOrderNo']) ||
      extractString(body, ['invoice_id', 'payment_id', 'gatewayOrderNo']);

    if (!TRAN_ID_REGEX.test(tranId)) {
      res.redirect(303, '/?payment_status=failed');
      return;
    }

    const existing = paymentRecords.get(tranId);
    if (outcome === 'cancel') {
      if (existing) {
        paymentRecords.set(tranId, {...existing, status: 'canceled', updatedAt: Date.now()});
      }
      res.redirect(303, `/?payment_status=canceled&tran_id=${encodeURIComponent(tranId)}`);
      return;
    }

    if (outcome === 'fail') {
      if (existing) {
        paymentRecords.set(tranId, {...existing, status: 'failed', updatedAt: Date.now()});
      }
      res.redirect(303, `/?payment_status=failed&tran_id=${encodeURIComponent(tranId)}`);
      return;
    }

    // Never trust query params alone — verify server-to-server with Deshi Pay
    if (existing?.status === 'verified') {
      res.redirect(303, `/?payment_status=success&tran_id=${encodeURIComponent(tranId)}`);
      return;
    }

    if (invoiceId && existing && !existing.invoiceId) {
      paymentRecords.set(tranId, {...existing, invoiceId, updatedAt: Date.now()});
    }

    try {
      const check = await verifyWithDeshiPay({tranId, invoiceId: invoiceId || existing?.invoiceId});
      if (check) {
        const updated = applyVerifiedRecord(tranId, existing, check, invoiceId || undefined);
        const mapped =
          updated.status === 'verified'
            ? 'success'
            : updated.status === 'pending'
              ? 'pending'
              : updated.status === 'canceled'
                ? 'canceled'
                : 'failed';
        res.redirect(303, `/?payment_status=${mapped}&tran_id=${encodeURIComponent(tranId)}`);
        return;
      }
    } catch {
      // Fall through to pending so client can retry auto-verify briefly
    }

    res.redirect(303, `/?payment_status=pending&tran_id=${encodeURIComponent(tranId)}`);
  };

  app.get('/api/payments/deshipay/callback', handleCallback);
  app.post('/api/payments/deshipay/callback', handleCallback);

  // Step 3: Server-to-server IPN / webhook handler
  app.post('/api/payments/deshipay/webhook', async (req, res) => {
    const cfg = getDeshiPayConfig();
    const body = asRecord(req.body);

    if (cfg.webhookSecret) {
      const provided =
        req.get('x-webhook-secret') ||
        req.get('x-deshipay-signature') ||
        req.get('rt-uddoktapay-api-key') ||
        req.get('api-key') ||
        '';
      if (!provided || !safeEqual(provided, cfg.webhookSecret)) {
        res.status(401).json({ok: false, error: 'Unauthorized webhook request.'});
        return;
      }
    }

    const metadata = asRecord(body.metadata);
    const tranId =
      extractString(body, ['merOrderNo', 'order_id', 'tran_id']) ||
      extractString(metadata, ['tranId', 'order_id', 'merOrderNo']);
    const invoiceId = extractString(body, ['invoice_id', 'payment_id', 'gatewayOrderNo']);

    if (!TRAN_ID_REGEX.test(tranId)) {
      res.status(400).json({ok: false});
      return;
    }

    const existing = paymentRecords.get(tranId);
    if (invoiceId && existing && !existing.invoiceId) {
      paymentRecords.set(tranId, {...existing, invoiceId, updatedAt: Date.now()});
    }

    try {
      const check = await verifyWithDeshiPay({tranId, invoiceId: invoiceId || existing?.invoiceId});
      if (check) {
        applyVerifiedRecord(tranId, existing, check, invoiceId || undefined);
      }
    } catch {
      // Acknowledge to prevent tight retry storms
    }

    res.status(200).json({received: true});
  });

  // Step 4: On-demand server-side auto-verify trigger (no manual TrxID required)
  app.post('/api/payments/deshipay/verify', async (req, res) => {
    const cfg = getDeshiPayConfig();
    if (!cfg.configured) {
      res.status(503).json({ok: false, error: 'Deshi Pay is not configured on the server.'});
      return;
    }

    const body = asRecord(req.body);
    const tranId = extractString(body, ['tranId', 'order_id']);
    const invoiceId = extractString(body, ['invoiceId', 'invoice_id']);

    if (!TRAN_ID_REGEX.test(tranId)) {
      res.status(400).json({ok: false, error: 'Invalid transaction reference.'});
      return;
    }

    const existing = paymentRecords.get(tranId);
    if (existing?.status === 'verified') {
      res.json({
        ok: true,
        tranId: existing.tranId,
        status: existing.status,
        method: existing.method,
        amount: existing.amount,
        currency: existing.currency,
        gatewayOrderNo: existing.gatewayOrderNo,
      });
      return;
    }

    try {
      const check = await verifyWithDeshiPay({tranId, invoiceId: invoiceId || existing?.invoiceId});
      if (!check) {
        res.json({ok: true, tranId, status: existing?.status ?? 'pending'});
        return;
      }
      const updated = applyVerifiedRecord(tranId, existing, check, invoiceId || undefined);
      res.json({
        ok: true,
        tranId: updated.tranId,
        status: updated.status,
        method: updated.method,
        amount: updated.amount,
        currency: updated.currency,
        gatewayOrderNo: updated.gatewayOrderNo,
      });
    } catch {
      res.status(502).json({ok: false, error: 'Unable to verify payment with Deshi Pay right now.'});
    }
  });

  // Client status lookup after returning from Deshi Pay redirect
  app.get('/api/payments/deshipay/status/:tranId', async (req, res) => {
    const tranId = req.params.tranId?.trim() || '';
    if (!TRAN_ID_REGEX.test(tranId)) {
      res.status(400).json({ok: false, status: 'invalid'});
      return;
    }

    let record = paymentRecords.get(tranId);
    if (!record) {
      res.status(404).json({ok: false, status: 'unknown'});
      return;
    }

    if (record.status === 'pending' && getDeshiPayConfig().configured) {
      try {
        const check = await verifyWithDeshiPay({tranId, invoiceId: record.invoiceId});
        if (check) {
          record = applyVerifiedRecord(tranId, record, check);
        }
      } catch {
        // Keep current status on transient error
      }
    }

    res.json({
      ok: true,
      tranId: record.tranId,
      status: record.status,
      method: record.method,
      gatewayOrderNo: record.gatewayOrderNo,
      amount: record.amount,
      currency: record.currency,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
