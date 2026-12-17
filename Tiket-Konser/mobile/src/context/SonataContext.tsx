import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  buildTiers,
  CONCERTS,
  Concert,
  EWALLET_OPTIONS,
  GenreType,
  PAYMENT_CHANNELS,
  PaymentChannelId,
  TicketTier,
  TicketTierKey,
  VA_BANKS,
} from '@/data/concerts';
import {
  BackendEvent,
  BackendTicket,
  mobileAuthApi,
  mobileEventsApi,
  mobileOrdersApi,
  resolveBackendMediaUrl,
} from '@/utils/api';
import {
  AuthSession,
  mergeAccountsWithDefault,
  RegisteredAccount,
  RegisterInput,
  UserRole,
} from '@/utils/auth';
import {
  BuyerInput,
  calculateTransactionPricing,
  generateSeatNumbers,
  generateVirtualAccount,
  maskCardNumber,
  PaymentDetailsInput,
  PricingBreakdown,
  resolvePromoCode,
  TransactionStatus,
} from '@/utils/transaction';

const STORAGE_KEY = 'sonata_mobile_buyer_v3';
const LEGACY_STORAGE_KEY = 'sonata_mobile_buyer_v2';

export type PromoId = 'early-bird' | 'new-user';

export interface BuyerProfile {
  name: string;
  email: string;
  phone: string;
  nik: string;
  tier: string;
}

export interface OwnedTicket {
  id: string;
  ticketCode: string;
  transactionId?: string;
  orderCode?: string;
  concertId: string;
  concertTitle: string;
  date: string;
  time: string;
  openGate: string;
  venue: string;
  fullAddress?: string;
  city: string;
  organizer: string;
  tierKey: TicketTier['key'];
  tierName: TicketTier['name'];
  gate: string;
  zone: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  adminFee: number;
  totalPaid: number;
  paymentMethod: string;
  paymentLabel?: string;
  buyerName?: string;
  buyerEmail?: string;
  emailSent?: boolean;
  purchasedAt: string;
  seatNumbers: string;
}

export interface TransactionRecord {
  id: string;
  orderCode: string;
  serverOrderId?: string;
  concertId: string;
  concertTitle: string;
  concertShortTitle: string;
  concertDate: string;
  concertTime: string;
  concertOpenGate: string;
  concertVenue: string;
  concertFullAddress?: string;
  concertCity: string;
  organizer: string;
  tierKey: TicketTier['key'];
  tierName: TicketTier['name'];
  gate: string;
  zone: string;
  quantity: number;
  unitPrice: number;
  appliedPromos: PromoId[];
  subtotal: number;
  discountAmount: number;
  adminFee: number;
  adminFeeWaived: boolean;
  total: number;
  paymentChannel: PaymentChannelId;
  paymentLabel: string;
  paymentSubLabel: string;
  paymentAccountInfo: string;
  vaNumber?: string;
  qrisPayload?: string;
  buyer: BuyerInput;
  status: TransactionStatus;
  createdAt: string;
  expiresAt: string;
  paidAt?: string;
  ticketId?: string;
  ticketCode?: string;
  emailSentTo?: string;
}

export interface ToastState {
  id: number;
  message: string;
  tone: 'default' | 'success' | 'error';
}

interface PersistedState {
  tickets: OwnedTicket[];
  transactions: TransactionRecord[];
  wishlist: string[];
  activePromos: PromoId[];
  quotas: Record<string, number>;
  user: BuyerProfile;
  accounts: RegisteredAccount[];
  authSession: AuthSession | null;
}

export interface CreateTransactionInput {
  concert: Concert;
  tier: TicketTier;
  quantity: number;
  buyer: BuyerInput;
  payment: PaymentDetailsInput;
  promos: PromoId[];
}

interface SonataContextValue {
  hydrated: boolean;
  isAuthenticated: boolean;
  authSession: AuthSession | null;
  concerts: Concert[];
  tickets: OwnedTicket[];
  transactions: TransactionRecord[];
  pendingTransactions: TransactionRecord[];
  wishlist: string[];
  activePromos: PromoId[];
  quotas: Record<string, number>;
  user: BuyerProfile;
  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState['tone']) => void;
  dismissToast: () => void;
  refreshConcerts: () => Promise<void>;
  refreshMyTickets: () => Promise<void>;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  register: (
    input: Omit<RegisterInput, 'confirmPassword'>
  ) => Promise<{ ok: boolean; field?: 'email'; error?: string }>;
  logout: () => void;
  updateProfile: (updates: Partial<BuyerProfile>) => void;
  getRemainingQuota: (concertId: string) => number;
  isWishlisted: (concertId: string) => boolean;
  toggleWishlist: (concertId: string) => void;
  isPromoActive: (promoId: PromoId) => boolean;
  togglePromo: (promoId: PromoId) => void;
  applyPromoCode: (rawCode: string) => { ok: boolean; promoId?: PromoId; message: string };
  calculatePricing: (
    unitPrice: number,
    quantity: number,
    promosOverride?: PromoId[]
  ) => PricingBreakdown;
  createTransaction: (input: CreateTransactionInput) => TransactionRecord;
  completeTransaction: (
    transactionId: string
  ) => Promise<{ transaction: TransactionRecord; ticket: OwnedTicket } | null>;
  cancelTransaction: (transactionId: string) => void;
  expireTransaction: (transactionId: string) => void;
  getTransactionById: (id: string) => TransactionRecord | undefined;
  resetDemoData: () => Promise<void>;
}

const DEFAULT_USER: BuyerProfile = {
  name: '',
  email: '',
  phone: '',
  nik: '',
  tier: 'Sonata Member',
};

const VALID_GENRES: Exclude<GenreType, 'Semua'>[] = ['Pop', 'Rock', 'Indie', 'EDM', 'Jazz'];

function normalizeGenre(raw?: string): Exclude<GenreType, 'Semua'> {
  const matched = VALID_GENRES.find((g) => g.toLowerCase() === String(raw || '').toLowerCase());
  return matched ?? 'Pop';
}

function mapBackendEventToConcert(ev: BackendEvent): Concert {
  const idStr = String(ev.id);
  const seedMatch = CONCERTS.find(
    (c) => c.id === idStr || c.title.toLowerCase() === String(ev.title || '').toLowerCase()
  );
  const basePrice = Math.max(50000, Number(ev.price || seedMatch?.basePrice || 500000));
  const venueName = String(ev.venueName || ev.location || seedMatch?.venue || 'Venue Konser').trim();
  const city = String(
    ev.city ||
      (ev.location && ev.location.includes(',') ? ev.location.split(',').pop()?.trim() : '') ||
      seedMatch?.city ||
      'Jakarta'
  ).trim();
  const addressDetail = String(ev.addressDetail || '').trim();
  const province = String(ev.province || '').trim();
  const postalCode = String(ev.postalCode || '').trim();
  const fullAddress =
    String(ev.fullAddress || '').trim() ||
    [
      venueName,
      addressDetail,
      city,
      province,
      postalCode ? `Kode Pos ${postalCode}` : '',
    ]
      .filter(Boolean)
      .join(', ');

  const resolvedMedia = resolveBackendMediaUrl(ev.imageUrl ?? ev.image ?? null);
  const quotaVal = ev.quota !== undefined && ev.quota !== null ? Number(ev.quota) : 100;

  return {
    id: idStr,
    title: ev.title,
    shortTitle: seedMatch?.shortTitle || ev.title.slice(0, 24),
    subtitle:
      seedMatch?.subtitle || `${ev.organizer || 'sonata Official'} • ${venueName}, ${city}`,
    genre: normalizeGenre(ev.category || seedMatch?.genre),
    date: ev.date || seedMatch?.date || '2026-10-01',
    time: seedMatch?.time || '19:30 WIB',
    openGate: seedMatch?.openGate || '17:30 WIB',
    venue: venueName,
    venueName,
    addressDetail,
    city,
    province,
    postalCode,
    fullAddress,
    organizer: ev.organizer || seedMatch?.organizer || 'sonata Official',
    basePrice,
    initialQuota: Math.max(100, quotaVal),
    image: resolvedMedia ? { uri: resolvedMedia } : (seedMatch?.image ?? CONCERTS[0].image),
    webImage: resolvedMedia || seedMatch?.webImage || CONCERTS[0].webImage,
    imageUrl: ev.imageUrl ?? undefined,
    artists: seedMatch?.artists ?? [ev.title.split(/[–-]/)[0]?.trim() || ev.title],
    description:
      ev.description ||
      seedMatch?.description ||
      `Saksikan penampilan langsung ${ev.title} di ${fullAddress}.`,
    featured: true,
    tiers: buildTiers(basePrice),
  };
}

function normalizeTierInfo(rawTierName?: string): {
  tierKey: TicketTierKey;
  tierName: TicketTier['name'];
  gate: string;
  zone: string;
} {
  const lower = String(rawTierName || '').toLowerCase();
  if (lower.includes('vip')) {
    return {
      tierKey: 'vip',
      tierName: 'VIP',
      gate: 'Gate A — Royal Access',
      zone: 'Front Row Lounge',
    };
  }
  if (lower.includes('reg')) {
    return {
      tierKey: 'regular',
      tierName: 'Regular',
      gate: 'Gate C — Tribune',
      zone: 'Tribune Seating',
    };
  }
  return {
    tierKey: 'festival',
    tierName: 'Festival Pass',
    gate: 'Gate B — Main Arena',
    zone: 'Standing Pit Center',
  };
}

function mapBackendTicketToOwned(bt: BackendTicket): OwnedTicket {
  const tierMeta = normalizeTierInfo(bt.tierName);
  const qty = Math.max(1, Number(bt.quantity || 1));
  const totalPaid = Number(bt.totalPaid || 0);
  const cityGuess = bt.fullAddress
    ? bt.fullAddress.split(',')[2]?.trim() || 'Indonesia'
    : 'Indonesia';

  return {
    id: String(bt.id || bt.ticketCode),
    ticketCode: bt.ticketCode,
    orderCode: bt.orderCode || undefined,
    concertId: String(bt.eventId),
    concertTitle: bt.eventTitle,
    date: bt.eventDate || '2026-10-01',
    time: '19:30 WIB',
    openGate: '17:30 WIB',
    venue: bt.venueName || bt.fullAddress || 'Venue Konser',
    fullAddress: bt.fullAddress || bt.venueName || '',
    city: cityGuess,
    organizer: 'sonata Official',
    tierKey: tierMeta.tierKey,
    tierName: tierMeta.tierName,
    gate: tierMeta.gate,
    zone: tierMeta.zone,
    quantity: qty,
    unitPrice: Math.round(totalPaid / qty),
    discountAmount: 0,
    adminFee: 0,
    totalPaid,
    paymentMethod: bt.paymentMethod || 'QRIS',
    paymentLabel: bt.paymentMethod || 'QRIS',
    buyerName: bt.buyerName,
    buyerEmail: bt.buyerEmail,
    emailSent: true,
    purchasedAt: bt.createdAt || new Date().toISOString(),
    seatNumbers: bt.seatNumbers || generateSeatNumbers(tierMeta.tierKey, qty),
  };
}

const buildInitialQuotas = (list: Concert[] = CONCERTS): Record<string, number> => {
  const map: Record<string, number> = {};
  for (const c of list) {
    map[c.id] = c.initialQuota;
  }
  return map;
};

const buildDefaultState = (): PersistedState => ({
  tickets: [],
  transactions: [],
  wishlist: [],
  activePromos: [],
  quotas: buildInitialQuotas(),
  user: { ...DEFAULT_USER },
  accounts: mergeAccountsWithDefault(null),
  authSession: null,
});

const SonataContext = createContext<SonataContextValue | null>(null);

export function SonataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(buildDefaultState);
  const [concerts, setConcerts] = useState<Concert[]>(CONCERTS);
  const stateRef = useRef<PersistedState>(state);
  const concertsRef = useRef<Concert[]>(concerts);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    concertsRef.current = concerts;
  }, [concerts]);

  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateAndPersist = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      stateRef.current = next;
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const refreshConcerts = useCallback(async () => {
    try {
      const res = await mobileEventsApi.list();
      if (Array.isArray(res.events) && res.events.length > 0) {
        const mapped = res.events.map(mapBackendEventToConcert);
        const nextQuotas: Record<string, number> = {};
        for (const ev of res.events) {
          nextQuotas[String(ev.id)] =
            ev.status === 'soldout' ? 0 : Math.max(0, Number(ev.quota ?? 100));
        }
        concertsRef.current = mapped;
        setConcerts(mapped);
        updateAndPersist((prev) => ({
          ...prev,
          quotas: { ...prev.quotas, ...nextQuotas },
        }));
      }
    } catch {
      // Keep cached concerts if backend is temporarily unreachable
    }
  }, [updateAndPersist]);

  const refreshMyTickets = useCallback(async () => {
    const session = stateRef.current.authSession;
    if (!session) return;
    try {
      const res = await mobileOrdersApi.myTickets(session.token, session.email);
      if (Array.isArray(res.tickets)) {
        const serverTickets = res.tickets.map(mapBackendTicketToOwned);
        updateAndPersist((prev) => {
          const serverCodes = new Set(serverTickets.map((t) => t.ticketCode));
          const localOnly = prev.tickets.filter(
            (t) =>
              !serverCodes.has(t.ticketCode) &&
              t.buyerEmail?.toLowerCase() === session.email.toLowerCase()
          );
          return {
            ...prev,
            tickets: [...serverTickets, ...localOnly],
          };
        });
      }
    } catch {
      // Keep persisted tickets offline
    }
  }, [updateAndPersist]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw =
          (await AsyncStorage.getItem(STORAGE_KEY)) ??
          (await AsyncStorage.getItem(LEGACY_STORAGE_KEY));
        if (raw && mounted) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          const nowMs = Date.now();
          const normalizedTx: TransactionRecord[] = Array.isArray(parsed.transactions)
            ? parsed.transactions.map((tx) => {
                if (tx.status === 'pending' && new Date(tx.expiresAt).getTime() <= nowMs) {
                  return { ...tx, status: 'expired' };
                }
                return tx;
              })
            : [];

          const validSession =
            parsed.authSession &&
            typeof parsed.authSession.email === 'string' &&
            parsed.authSession.email.trim().length > 0 &&
            typeof parsed.authSession.token === 'string' &&
            parsed.authSession.token.length > 0 &&
            (!parsed.authSession.role || parsed.authSession.role === 'user')
              ? {
                  ...parsed.authSession,
                  role: 'user' as UserRole,
                }
              : null;

          const next: PersistedState = {
            tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
            transactions: normalizedTx,
            wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
            activePromos: Array.isArray(parsed.activePromos) ? parsed.activePromos : [],
            quotas: { ...buildInitialQuotas(), ...(parsed.quotas ?? {}) },
            user: { ...DEFAULT_USER, ...(parsed.user ?? {}) },
            accounts: mergeAccountsWithDefault(parsed.accounts),
            authSession: validSession,
          };
          stateRef.current = next;
          setState(next);
        }
      } catch {
        // Fallback cleanly
      } finally {
        if (mounted) {
          setHydrated(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    refreshConcerts().catch(() => {});
    if (state.authSession?.token) {
      refreshMyTickets().catch(() => {});
    }
  }, [hydrated, refreshConcerts, refreshMyTickets, state.authSession?.token]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastState['tone'] = 'default') => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 3000);
    },
    []
  );

  const login = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await mobileAuthApi.login(email.trim(), password);
        const role: UserRole = res.user.role || 'user';
        if (role !== 'user') {
          return {
            ok: false,
            error: 'Akun admin dan super admin hanya dapat diakses melalui web.',
          };
        }
        const session: AuthSession = {
          userId: String(res.user.id),
          email: res.user.email,
          name: res.user.name,
          phone: res.user.phone || '',
          role,
          token: res.token,
          loggedInAt: new Date().toISOString(),
        };

        updateAndPersist((prev) => ({
          ...prev,
          authSession: session,
          tickets:
            prev.authSession?.email?.toLowerCase() === res.user.email.toLowerCase()
              ? prev.tickets
              : [],
          user: {
            name: res.user.name,
            email: res.user.email,
            phone: res.user.phone || prev.user.phone || '',
            nik:
              prev.user.email.toLowerCase() === res.user.email.toLowerCase()
                ? prev.user.nik
                : '',
            tier: 'Sonata Member',
          },
        }));

        return { ok: true };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Email atau kata sandi salah.';
        return { ok: false, error: message };
      }
    },
    [updateAndPersist]
  );

  const register = useCallback(
    async (
      input: Omit<RegisterInput, 'confirmPassword'>
    ): Promise<{ ok: boolean; field?: 'email'; error?: string }> => {
      try {
        await mobileAuthApi.register({
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          phone: input.phone.replace(/\D/g, ''),
          password: input.password,
        });

        updateAndPersist((prev) => ({
          ...prev,
          authSession: null,
        }));

        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mendaftarkan akun.';
        const isEmailDup = msg.toLowerCase().includes('email');
        return {
          ok: false,
          field: isEmailDup ? 'email' : undefined,
          error: msg,
        };
      }
    },
    [updateAndPersist]
  );

  const logout = useCallback(() => {
    updateAndPersist((prev) => ({
      ...prev,
      authSession: null,
      tickets: [],
    }));
    showToast('Berhasil keluar dari akun');
  }, [showToast, updateAndPersist]);

  const updateProfile = useCallback(
    (updates: Partial<BuyerProfile>) => {
      updateAndPersist((prev) => ({
        ...prev,
        user: { ...prev.user, ...updates },
      }));
    },
    [updateAndPersist]
  );

  const getRemainingQuota = useCallback(
    (concertId: string) => {
      const fallback = concerts.find((c) => c.id === concertId)?.initialQuota ?? 100;
      return state.quotas[concertId] ?? fallback;
    },
    [concerts, state.quotas]
  );

  const isWishlisted = useCallback(
    (concertId: string) => state.wishlist.includes(concertId),
    [state.wishlist]
  );

  const toggleWishlist = useCallback(
    (concertId: string) => {
      const currentlyLiked = stateRef.current.wishlist.includes(concertId);
      updateAndPersist((prev) => {
        const exists = prev.wishlist.includes(concertId);
        return {
          ...prev,
          wishlist: exists
            ? prev.wishlist.filter((id) => id !== concertId)
            : [concertId, ...prev.wishlist],
        };
      });
      showToast(
        currentlyLiked ? 'Dihapus dari wishlist' : 'Disimpan ke wishlist',
        currentlyLiked ? 'default' : 'success'
      );
    },
    [showToast, updateAndPersist]
  );

  const isPromoActive = useCallback(
    (promoId: PromoId) => state.activePromos.includes(promoId),
    [state.activePromos]
  );

  const togglePromo = useCallback(
    (promoId: PromoId) => {
      const currentlyActive = stateRef.current.activePromos.includes(promoId);
      updateAndPersist((prev) => {
        const exists = prev.activePromos.includes(promoId);
        return {
          ...prev,
          activePromos: exists
            ? prev.activePromos.filter((id) => id !== promoId)
            : [...prev.activePromos, promoId],
        };
      });
      showToast(
        currentlyActive ? 'Promo dinonaktifkan' : 'Promo aktif untuk checkout',
        currentlyActive ? 'default' : 'success'
      );
    },
    [showToast, updateAndPersist]
  );

  const applyPromoCode = useCallback(
    (rawCode: string): { ok: boolean; promoId?: PromoId; message: string } => {
      const resolved = resolvePromoCode(rawCode);
      if (!resolved) {
        return {
          ok: false,
          message: 'Kode tidak ditemukan. Gunakan EARLYBIRD30 atau NEWUSER2026.',
        };
      }
      updateAndPersist((prev) => ({
        ...prev,
        activePromos: prev.activePromos.includes(resolved.promoId)
          ? prev.activePromos
          : [...prev.activePromos, resolved.promoId],
      }));
      return {
        ok: true,
        promoId: resolved.promoId,
        message: `${resolved.label} berhasil diterapkan!`,
      };
    },
    [updateAndPersist]
  );

  const calculatePricing = useCallback(
    (unitPrice: number, quantity: number, promosOverride?: PromoId[]) => {
      return calculateTransactionPricing(
        unitPrice,
        quantity,
        promosOverride ?? state.activePromos
      );
    },
    [state.activePromos]
  );

  const createTransaction = useCallback(
    ({ concert, tier, quantity, buyer, payment, promos }: CreateTransactionInput): TransactionRecord => {
      const pricing = calculateTransactionPricing(tier.price, quantity, promos);
      const now = new Date();
      const expiryMinutes = payment.channel === 'qris' ? 10 : 15;
      const expiresAt = new Date(now.getTime() + expiryMinutes * 60 * 1000).toISOString();
      const rand = Math.floor(100000 + Math.random() * 899999);
      const orderCode = `INV-SNT-${rand}`;
      const id = `tx-${Date.now()}-${rand}`;

      const channelInfo = PAYMENT_CHANNELS.find((c) => c.id === payment.channel);
      let paymentLabel = channelInfo?.label ?? 'QRIS Instan';
      let paymentSubLabel = 'Pembayaran QRIS semua bank & e-wallet';
      let paymentAccountInfo = orderCode;
      let vaNumber: string | undefined;
      let qrisPayload: string | undefined;

      if (payment.channel === 'qris') {
        qrisPayload = `SONATA-QRIS|${orderCode}|${pricing.total}|${concert.id}`;
      } else if (payment.channel === 'va') {
        const bank = VA_BANKS.find((b) => b.id === (payment.bankId ?? 'BCA')) ?? VA_BANKS[0];
        vaNumber = generateVirtualAccount(bank.id, `${id}-${buyer.phone}`);
        paymentLabel = `${bank.label} Virtual Account`;
        paymentSubLabel = bank.instructions;
        paymentAccountInfo = vaNumber;
      } else if (payment.channel === 'ewallet') {
        const wallet =
          EWALLET_OPTIONS.find((w) => w.id === (payment.ewalletId ?? 'GoPay')) ??
          EWALLET_OPTIONS[0];
        paymentLabel = wallet.label;
        paymentSubLabel = wallet.subtitle;
        paymentAccountInfo = payment.ewalletPhone?.trim() || buyer.phone;
      } else if (payment.channel === 'card') {
        paymentLabel = 'Kartu Debit / Kredit';
        paymentSubLabel = payment.cardName?.trim().toUpperCase() || 'Pemegang Kartu';
        paymentAccountInfo = maskCardNumber(payment.cardNumber ?? '');
      }

      const tx: TransactionRecord = {
        id,
        orderCode,
        concertId: concert.id,
        concertTitle: concert.title,
        concertShortTitle: concert.shortTitle,
        concertDate: concert.date,
        concertTime: concert.time,
        concertOpenGate: concert.openGate,
        concertVenue: concert.venueName || concert.venue,
        concertFullAddress: concert.fullAddress || `${concert.venue}, ${concert.city}`,
        concertCity: concert.city,
        organizer: concert.organizer,
        tierKey: tier.key,
        tierName: tier.name,
        gate: tier.gate,
        zone: tier.zone,
        quantity,
        unitPrice: tier.price,
        appliedPromos: [...promos],
        subtotal: pricing.subtotal,
        discountAmount: pricing.earlyBirdDiscount,
        adminFee: pricing.adminFee,
        adminFeeWaived: pricing.adminFeeWaived,
        total: pricing.total,
        paymentChannel: payment.channel,
        paymentLabel,
        paymentSubLabel,
        paymentAccountInfo,
        vaNumber,
        qrisPayload,
        buyer: {
          name: buyer.name.trim(),
          email: buyer.email.trim(),
          phone: buyer.phone.trim(),
          nik: buyer.nik?.trim() || undefined,
        },
        status: 'pending',
        createdAt: now.toISOString(),
        expiresAt,
      };

      updateAndPersist((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        user: {
          ...prev.user,
          name: buyer.name.trim() || prev.user.name,
          email: buyer.email.trim() || prev.user.email,
          phone: buyer.phone.trim() || prev.user.phone,
          nik: buyer.nik?.trim() ?? prev.user.nik,
        },
      }));

      return tx;
    },
    [updateAndPersist]
  );

  const completeTransaction = useCallback(
    async (
      transactionId: string
    ): Promise<{ transaction: TransactionRecord; ticket: OwnedTicket } | null> => {
      const current = stateRef.current;
      const existingTx = current.transactions.find((t) => t.id === transactionId);
      if (!existingTx) return null;

      if (existingTx.status === 'paid' && existingTx.ticketId) {
        const existingTicket = current.tickets.find((tk) => tk.id === existingTx.ticketId);
        if (existingTicket) {
          return { transaction: existingTx, ticket: existingTicket };
        }
      }

      if (existingTx.status === 'cancelled' || existingTx.status === 'expired') {
        return null;
      }

      if (new Date(existingTx.expiresAt).getTime() <= Date.now()) {
        updateAndPersist((prev) => ({
          ...prev,
          transactions: prev.transactions.map((t) =>
            t.id === transactionId && t.status === 'pending' ? { ...t, status: 'expired' } : t
          ),
        }));
        return null;
      }

      const nowIso = new Date().toISOString();
      const generatedCode = `SNT-${Math.floor(100000 + Math.random() * 899999)}`;
      const seatNumbers = generateSeatNumbers(existingTx.tierKey, existingTx.quantity);
      const channelCfg = PAYMENT_CHANNELS.find((c) => c.id === existingTx.paymentChannel);
      const promoCode = existingTx.appliedPromos.includes('early-bird')
        ? 'EARLYBIRD30'
        : existingTx.appliedPromos.includes('new-user')
          ? 'NEWUSER2026'
          : undefined;

      let serverOrderId: string | undefined;
      let finalTicketCode = generatedCode;
      let serverTicketId: string | undefined;
      let emailSent = false;

      try {
        const purchaseRes = await mobileOrdersApi.purchase(current.authSession?.token, {
          eventId: Number(existingTx.concertId),
          tierName: existingTx.tierName,
          seatNumbers,
          quantity: existingTx.quantity,
          promoCode,
          paymentMethod: channelCfg?.backendMethod ?? 'qris',
          paymentLabel: existingTx.paymentLabel,
          buyerName: existingTx.buyer.name,
          buyerEmail: existingTx.buyer.email,
          buyerPhone: existingTx.buyer.phone,
          unitPrice: existingTx.unitPrice,
          subtotal: existingTx.subtotal,
          discountAmount: existingTx.discountAmount,
          total: existingTx.total,
          orderCode: existingTx.orderCode,
          ticketCode: generatedCode,
        });
        serverOrderId = purchaseRes.order?.id ? String(purchaseRes.order.id) : undefined;
        finalTicketCode = purchaseRes.ticket?.ticketCode || purchaseRes.order?.ticketCode || generatedCode;
        serverTicketId = purchaseRes.ticket?.id ? String(purchaseRes.ticket.id) : undefined;
        emailSent = purchaseRes.emailDelivery?.sent !== false;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyelesaikan pembayaran ke server';
        showToast(msg, 'error');
        return null;
      }

      const ticketId = serverTicketId || `${finalTicketCode}-${Date.now()}`;

      const newTicket: OwnedTicket = {
        id: ticketId,
        ticketCode: finalTicketCode,
        transactionId: existingTx.id,
        orderCode: existingTx.orderCode,
        concertId: existingTx.concertId,
        concertTitle: existingTx.concertTitle,
        date: existingTx.concertDate,
        time: existingTx.concertTime,
        openGate: existingTx.concertOpenGate,
        venue: existingTx.concertVenue,
        fullAddress: existingTx.concertFullAddress,
        city: existingTx.concertCity,
        organizer: existingTx.organizer,
        tierKey: existingTx.tierKey,
        tierName: existingTx.tierName,
        gate: existingTx.gate,
        zone: existingTx.zone,
        quantity: existingTx.quantity,
        unitPrice: existingTx.unitPrice,
        discountAmount: existingTx.discountAmount,
        adminFee: existingTx.adminFee,
        totalPaid: existingTx.total,
        paymentMethod: existingTx.paymentLabel,
        paymentLabel: existingTx.paymentLabel,
        buyerName: existingTx.buyer.name,
        buyerEmail: existingTx.buyer.email,
        emailSent,
        purchasedAt: nowIso,
        seatNumbers,
      };

      const completedTx: TransactionRecord = {
        ...existingTx,
        serverOrderId: serverOrderId ?? existingTx.serverOrderId,
        status: 'paid',
        paidAt: nowIso,
        ticketId: newTicket.id,
        ticketCode: newTicket.ticketCode,
        emailSentTo: existingTx.buyer.email,
      };

      updateAndPersist((prev) => {
        const latest = prev.transactions.find((t) => t.id === transactionId);
        if (!latest || latest.status !== 'pending') return prev;
        const fallbackQuota =
          concertsRef.current.find((c) => c.id === existingTx.concertId)?.initialQuota ?? 100;
        const currentQuota = prev.quotas[existingTx.concertId] ?? fallbackQuota;

        return {
          ...prev,
          tickets: [
            newTicket,
            ...prev.tickets.filter((tk) => tk.ticketCode !== newTicket.ticketCode),
          ],
          transactions: prev.transactions.map((t) => (t.id === transactionId ? completedTx : t)),
          quotas: {
            ...prev.quotas,
            [existingTx.concertId]: Math.max(0, currentQuota - existingTx.quantity),
          },
        };
      });

      refreshConcerts().catch(() => {});
      refreshMyTickets().catch(() => {});

      return { transaction: completedTx, ticket: newTicket };
    },
    [refreshConcerts, refreshMyTickets, showToast, updateAndPersist]
  );

  const cancelTransaction = useCallback(
    (transactionId: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === transactionId && t.status === 'pending' ? { ...t, status: 'cancelled' } : t
        ),
      }));
      showToast('Transaksi dibatalkan');
    },
    [showToast, updateAndPersist]
  );

  const expireTransaction = useCallback(
    (transactionId: string) => {
      updateAndPersist((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === transactionId && t.status === 'pending' ? { ...t, status: 'expired' } : t
        ),
      }));
    },
    [updateAndPersist]
  );

  const getTransactionById = useCallback(
    (id: string) => state.transactions.find((t) => t.id === id),
    [state.transactions]
  );

  const pendingTransactions = useMemo(
    () => state.transactions.filter((t) => t.status === 'pending'),
    [state.transactions]
  );

  const resetDemoData = useCallback(async () => {
    const preservedAccounts = stateRef.current.accounts;
    const preservedSession = stateRef.current.authSession;
    const preservedUser = stateRef.current.user;
    const clean: PersistedState = {
      ...buildDefaultState(),
      accounts: preservedAccounts,
      authSession: preservedSession,
      user: preservedSession ? preservedUser : { ...DEFAULT_USER },
    };
    await AsyncStorage.removeItem(LEGACY_STORAGE_KEY).catch(() => {});
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(clean)).catch(() => {});
    stateRef.current = clean;
    setState(clean);
    await refreshConcerts();
    await refreshMyTickets();
    showToast('Data lokal disinkronkan ulang dengan server', 'success');
  }, [refreshConcerts, refreshMyTickets, showToast]);

  const isAuthenticated = Boolean(state.authSession?.token);

  const value = useMemo<SonataContextValue>(
    () => ({
      hydrated,
      isAuthenticated,
      authSession: state.authSession,
      concerts,
      tickets: state.tickets,
      transactions: state.transactions,
      pendingTransactions,
      wishlist: state.wishlist,
      activePromos: state.activePromos,
      quotas: state.quotas,
      user: state.user,
      toast,
      showToast,
      dismissToast,
      refreshConcerts,
      refreshMyTickets,
      login,
      register,
      logout,
      updateProfile,
      getRemainingQuota,
      isWishlisted,
      toggleWishlist,
      isPromoActive,
      togglePromo,
      applyPromoCode,
      calculatePricing,
      createTransaction,
      completeTransaction,
      cancelTransaction,
      expireTransaction,
      getTransactionById,
      resetDemoData,
    }),
    [
      hydrated,
      isAuthenticated,
      state.authSession,
      concerts,
      state.tickets,
      state.transactions,
      pendingTransactions,
      state.wishlist,
      state.activePromos,
      state.quotas,
      state.user,
      toast,
      showToast,
      dismissToast,
      refreshConcerts,
      refreshMyTickets,
      login,
      register,
      logout,
      updateProfile,
      getRemainingQuota,
      isWishlisted,
      toggleWishlist,
      isPromoActive,
      togglePromo,
      applyPromoCode,
      calculatePricing,
      createTransaction,
      completeTransaction,
      cancelTransaction,
      expireTransaction,
      getTransactionById,
      resetDemoData,
    ]
  );

  return <SonataContext.Provider value={value}>{children}</SonataContext.Provider>;
}

export function useSonata(): SonataContextValue {
  const ctx = useContext(SonataContext);
  if (!ctx) {
    throw new Error('useSonata must be used within a SonataProvider');
  }
  return ctx;
}
