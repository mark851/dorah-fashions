const MTN_PREFIXES = new Set(['077', '078', '076', '039']);
const AIRTEL_PREFIXES = new Set(['070', '075', '074', '020']);

export const MarzPayPhoneHelper = {
  normalizeUgandaPhone(raw: string): string | null {
    const cleaned = raw.replace(/[^0-9+]/g, '').trim();
    if (/^\+2567\d{8}$/.test(cleaned)) return cleaned;
    if (/^2567\d{8}$/.test(cleaned)) return `+${cleaned}`;
    if (/^07\d{8}$/.test(cleaned)) return `+256${cleaned.slice(1)}`;
    if (/^7\d{8}$/.test(cleaned)) return `+256${cleaned}`;
    return null;
  },

  detectProvider(rawPhone: string): 'mtn' | 'airtel' | 'mobile_money' {
    const normalized = this.normalizeUgandaPhone(rawPhone);
    if (!normalized) return 'mobile_money';
    const localPrefix = '0' + normalized.replace(/^\+256/, '').slice(0, 2);
    if (MTN_PREFIXES.has(localPrefix)) return 'mtn';
    if (AIRTEL_PREFIXES.has(localPrefix)) return 'airtel';
    return 'mobile_money';
  },

  providerDisplayName(provider: string): string {
    switch (provider.toLowerCase()) {
      case 'mtn':
        return 'MTN MoMo Uganda';
      case 'airtel':
        return 'Airtel Money Uganda';
      default:
        return 'Mobile Money UG';
    }
  },
};

export interface MarzPayCollectionRequest {
  amountUgx: number;
  phoneNumber: string;
  reference: string;
  description: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
}

export interface MarzPayCollectionResult {
  reference: string;
  providerUuid: string | null;
  status: string;
  provider: string;
  mode: 'live' | 'sandbox' | 'unconfigured';
  message: string;
  phoneNumber: string;
  isLiveApiCall: boolean;
}

export async function checkMarzPayBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return false;
    const data = (await res.json()) as { configured?: boolean };
    return Boolean(data.configured);
  } catch {
    return false;
  }
}

export async function initiateMarzPayCollection(
  req: MarzPayCollectionRequest,
): Promise<MarzPayCollectionResult> {
  const normalizedPhone = MarzPayPhoneHelper.normalizeUgandaPhone(req.phoneNumber);
  if (!normalizedPhone) {
    throw new Error('Enter a valid Uganda Mobile Money number (+2567XXXXXXXX or 07XXXXXXXX).');
  }
  const detectedProvider = MarzPayPhoneHelper.detectProvider(normalizedPhone);

  try {
    const res = await fetch('/api/marzpay/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: req.amountUgx,
        phoneNumber: normalizedPhone,
        reference: req.reference,
        description: req.description,
        orderId: req.orderId,
        orderNumber: req.orderNumber,
        customerId: req.customerId,
      }),
    });

    const data = (await res.json()) as Partial<MarzPayCollectionResult> & { error?: string };
    if (!res.ok) {
      return {
        reference: req.reference,
        providerUuid: null,
        status: 'failed',
        provider: detectedProvider,
        mode: 'sandbox',
        phoneNumber: normalizedPhone,
        isLiveApiCall: false,
        message: data.error || `MarzPay proxy responded with HTTP ${res.status}.`,
      };
    }

    return {
      reference: data.reference || req.reference,
      providerUuid: data.providerUuid ?? null,
      status: data.status || 'processing',
      provider: data.provider || detectedProvider,
      mode: data.mode || 'sandbox',
      message: data.message || 'Collection request processed.',
      phoneNumber: data.phoneNumber || normalizedPhone,
      isLiveApiCall: Boolean(data.isLiveApiCall),
    };
  } catch (err) {
    return {
      reference: req.reference,
      providerUuid: null,
      status: 'failed',
      provider: detectedProvider,
      mode: 'sandbox',
      phoneNumber: normalizedPhone,
      isLiveApiCall: false,
      message: err instanceof Error ? err.message : 'Network error contacting MarzPay backend.',
    };
  }
}

export async function verifyMarzPayTransactionStatus(params: {
  providerUuid?: string | null;
  reference: string;
  fallbackPhone: string;
  fallbackProvider: string;
}): Promise<MarzPayCollectionResult> {
  const targetId = params.providerUuid?.trim() || params.reference.trim();
  const byReference = !params.providerUuid?.trim();
  const qs = new URLSearchParams({
    reference: params.reference,
    phone: params.fallbackPhone,
    provider: params.fallbackProvider,
    byReference: String(byReference),
  });

  const res = await fetch(`/api/marzpay/status/${encodeURIComponent(targetId)}?${qs.toString()}`);
  const data = (await res.json()) as Partial<MarzPayCollectionResult> & { error?: string };

  if (!res.ok) {
    throw new Error(data.error || `Unable to check MarzPay status (HTTP ${res.status}).`);
  }

  return {
    reference: data.reference || params.reference,
    providerUuid: data.providerUuid ?? params.providerUuid ?? null,
    status: data.status || 'pending',
    provider: data.provider || params.fallbackProvider,
    mode: data.mode || 'sandbox',
    message: data.message || 'Status updated.',
    phoneNumber: data.phoneNumber || params.fallbackPhone,
    isLiveApiCall: Boolean(data.isLiveApiCall),
  };
}
