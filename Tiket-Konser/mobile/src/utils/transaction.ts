import { formatDateShort, formatDateTimeShort, formatRupiah } from './format';

export type PromoKey = 'early-bird' | 'new-user';
export type PaymentChannel = 'qris' | 'va' | 'ewallet' | 'card';
export type TierKey = 'vip' | 'festival' | 'regular';
export type TransactionStatus = 'pending' | 'paid' | 'cancelled' | 'expired';

export interface PricingBreakdown {
  subtotal: number;
  earlyBirdDiscount: number;
  adminFee: number;
  adminFeeWaived: boolean;
  total: number;
}

export interface BuyerInput {
  name: string;
  email: string;
  phone: string;
  nik?: string;
}

export interface PaymentDetailsInput {
  channel: PaymentChannel;
  bankId?: 'BCA' | 'Mandiri' | 'BNI' | 'BRI';
  ewalletId?: 'GoPay' | 'OVO' | 'DANA' | 'ShopeePay';
  ewalletPhone?: string;
  cardNumber?: string;
  cardName?: string;
  cardExpiry?: string;
  cardCvv?: string;
}

export interface ReceiptSharePayload {
  orderCode: string;
  concertTitle: string;
  concertDate: string;
  concertTime: string;
  concertVenue: string;
  concertCity: string;
  tierName: string;
  quantity: number;
  seatNumbers?: string;
  ticketCode?: string;
  buyerName: string;
  paymentLabel: string;
  subtotal: number;
  discountAmount: number;
  adminFee: number;
  adminFeeWaived: boolean;
  total: number;
  paidAt?: string;
}

const PROMO_CODE_LOOKUP: Record<string, { promoId: PromoKey; label: string }> = {
  EARLYBIRD30: { promoId: 'early-bird', label: 'Early Bird Pass (-30%)' },
  NEWUSER2026: { promoId: 'new-user', label: 'Pengguna Baru (Bebas Biaya Layanan)' },
};

const BANK_PREFIX_MAP: Record<string, string> = {
  BCA: '88019',
  Mandiri: '89508',
  BNI: '82770',
  BRI: '88810',
};

export function calculateTransactionPricing(
  unitPrice: number,
  quantity: number,
  activePromos: PromoKey[]
): PricingBreakdown {
  const safePrice = Math.max(0, Math.round(unitPrice));
  const safeQty = Math.max(1, Math.floor(quantity));
  const subtotal = safePrice * safeQty;
  const hasEarlyBird = activePromos.includes('early-bird');
  const hasNewUser = activePromos.includes('new-user');
  const earlyBirdDiscount = hasEarlyBird ? Math.round(subtotal * 0.3) : 0;
  const afterDiscount = Math.max(0, subtotal - earlyBirdDiscount);
  const rawAdminFee = Math.round(afterDiscount * 0.05);
  const adminFee = hasNewUser ? 0 : rawAdminFee;

  return {
    subtotal,
    earlyBirdDiscount,
    adminFee,
    adminFeeWaived: hasNewUser,
    total: afterDiscount + adminFee,
  };
}

export function resolvePromoCode(rawCode: string): { promoId: PromoKey; code: string; label: string } | null {
  const normalized = rawCode.trim().toUpperCase();
  const match = PROMO_CODE_LOOKUP[normalized];
  if (!match) return null;
  return { promoId: match.promoId, code: normalized, label: match.label };
}

export function validateBuyerInput(buyer: BuyerInput): {
  valid: boolean;
  errors: Partial<Record<'name' | 'email' | 'phone' | 'nik', string>>;
} {
  const errors: Partial<Record<'name' | 'email' | 'phone' | 'nik', string>> = {};
  const name = buyer.name.trim();
  const email = buyer.email.trim();
  const phoneDigits = buyer.phone.replace(/\D/g, '');
  const nikDigits = (buyer.nik ?? '').replace(/\D/g, '');

  if (name.length < 2) {
    errors.name = 'Nama lengkap pemesan minimal 2 karakter.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Masukkan alamat email yang valid.';
  }
  if (phoneDigits.length < 9 || phoneDigits.length > 15) {
    errors.phone = 'Nomor WhatsApp harus 9–15 digit angka.';
  }
  if (nikDigits.length > 0 && nikDigits.length !== 16) {
    errors.nik = 'NIK KTP harus tepat 16 digit jika diisi.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatCardNumber(raw: string): string {
  return raw
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

export function formatCardExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function maskCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const last4 = digits.slice(-4) || '0000';
  return `•••• •••• •••• ${last4}`;
}

export function validatePaymentInput(input: PaymentDetailsInput): {
  valid: boolean;
  error?: string;
} {
  if (input.channel === 'ewallet') {
    const digits = (input.ewalletPhone ?? '').replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 15) {
      return {
        valid: false,
        error: `Masukkan nomor HP akun ${input.ewalletId ?? 'E-Wallet'} yang valid (9–15 digit).`,
      };
    }
  }

  if (input.channel === 'card') {
    const cardDigits = (input.cardNumber ?? '').replace(/\D/g, '');
    if (cardDigits.length < 16) {
      return { valid: false, error: 'Nomor kartu debit/kredit harus 16 digit.' };
    }
    if (!(input.cardName ?? '').trim()) {
      return { valid: false, error: 'Nama pemegang kartu wajib diisi.' };
    }
    const expiry = input.cardExpiry ?? '';
    const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
    if (!match) {
      return { valid: false, error: 'Masa berlaku kartu harus berformat MM/YY.' };
    }
    const month = Number(match[1]);
    if (month < 1 || month > 12) {
      return { valid: false, error: 'Bulan masa berlaku kartu tidak valid (01–12).' };
    }
    const cvvDigits = (input.cardCvv ?? '').replace(/\D/g, '');
    if (cvvDigits.length < 3 || cvvDigits.length > 4) {
      return { valid: false, error: 'Kode CVV harus 3 atau 4 digit.' };
    }
  }

  return { valid: true };
}

export function generateVirtualAccount(bankId: string, seedText: string): string {
  const prefix = BANK_PREFIX_MAP[bankId] ?? '88019';
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) % 100000000;
  }
  const suffix = String(Math.abs(hash)).padStart(8, '0').slice(0, 8);
  return `${prefix} ${suffix.slice(0, 4)} ${suffix.slice(4)}`;
}

export function generateSeatNumbers(tierKey: TierKey, quantity: number, seed?: number): string {
  const safeQty = Math.max(1, Math.floor(quantity));
  if (tierKey === 'festival') {
    return `Zona Berdiri ${safeQty}x`;
  }
  const baseNum = seed !== undefined ? seed : Math.floor(10 + Math.random() * 40);
  const prefix = tierKey === 'vip' ? 'V' : 'R';
  return Array.from({ length: safeQty }, (_, i) => `${prefix}-${baseNum + i}`).join(', ');
}

export function getRemainingSeconds(expiresAtIso: string, nowMs = Date.now()): number {
  const targetMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(targetMs)) return 0;
  return Math.max(0, Math.floor((targetMs - nowMs) / 1000));
}

export function formatRemainingTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(clamped / 60)).padStart(2, '0');
  const ss = String(clamped % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function buildReceiptShareText(payload: ReceiptSharePayload): string {
  const lines = [
    'STRUK PEMBAYARAN RESMI SONATA',
    '================================',
    `No. Transaksi : ${payload.orderCode}`,
    payload.ticketCode ? `Kode E-Tiket  : ${payload.ticketCode}` : null,
    `Status        : LUNAS`,
    payload.paidAt ? `Waktu Bayar   : ${formatDateTimeShort(payload.paidAt)}` : null,
    '',
    `Konser        : ${payload.concertTitle}`,
    `Jadwal        : ${formatDateShort(payload.concertDate)} • ${payload.concertTime}`,
    `Venue         : ${payload.concertVenue}, ${payload.concertCity}`,
    `Kategori      : ${payload.tierName} (${payload.quantity}x)`,
    payload.seatNumbers ? `Kursi / Zona  : ${payload.seatNumbers}` : null,
    `Pemesan       : ${payload.buyerName}`,
    '',
    `Metode Bayar  : ${payload.paymentLabel}`,
    `Subtotal      : ${formatRupiah(payload.subtotal)}`,
    payload.discountAmount > 0 ? `Diskon Promo  : -${formatRupiah(payload.discountAmount)}` : null,
    `Biaya Layanan : ${payload.adminFeeWaived ? 'Gratis (Promo)' : formatRupiah(payload.adminFee)}`,
    `TOTAL DIBAYAR : ${formatRupiah(payload.total)}`,
    '================================',
    'Tunjukkan QR Code di aplikasi sonata saat masuk gate venue.',
  ];
  return lines.filter((line): line is string => line !== null).join('\n');
}
