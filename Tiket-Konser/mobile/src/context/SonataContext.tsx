import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CONCERTS, Concert, PaymentMethod, TicketTier } from '@/data/concerts';

const STORAGE_KEY = 'sonata_mobile_buyer_v1';

export type PromoId = 'early-bird' | 'new-user';

export interface OwnedTicket {
  id: string;
  ticketCode: string;
  concertId: string;
  concertTitle: string;
  date: string;
  time: string;
  openGate: string;
  venue: string;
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
  paymentMethod: PaymentMethod['id'];
  purchasedAt: string;
  seatNumbers: string;
}

interface PersistedState {
  tickets: OwnedTicket[];
  wishlist: string[];
  activePromos: PromoId[];
  quotas: Record<string, number>;
}

interface PurchaseInput {
  concert: Concert;
  tier: TicketTier;
  quantity: number;
  paymentMethod: PaymentMethod['id'];
}

interface SonataContextValue {
  hydrated: boolean;
  tickets: OwnedTicket[];
  wishlist: string[];
  activePromos: PromoId[];
  quotas: Record<string, number>;
  user: {
    name: string;
    email: string;
    tier: string;
  };
  getRemainingQuota: (concertId: string) => number;
  isWishlisted: (concertId: string) => boolean;
  toggleWishlist: (concertId: string) => void;
  isPromoActive: (promoId: PromoId) => boolean;
  togglePromo: (promoId: PromoId) => void;
  calculatePricing: (
    unitPrice: number,
    quantity: number
  ) => {
    subtotal: number;
    earlyBirdDiscount: number;
    adminFee: number;
    adminFeeWaived: boolean;
    total: number;
  };
  purchaseTicket: (input: PurchaseInput) => Promise<OwnedTicket>;
  resetDemoData: () => Promise<void>;
}

const buildInitialQuotas = (): Record<string, number> => {
  const map: Record<string, number> = {};
  for (const c of CONCERTS) {
    map[c.id] = c.initialQuota;
  }
  return map;
};

const DEFAULT_STATE: PersistedState = {
  tickets: [],
  wishlist: [],
  activePromos: [],
  quotas: buildInitialQuotas(),
};

const SonataContext = createContext<SonataContextValue | null>(null);

export function SonataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && mounted) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          setState({
            tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
            wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
            activePromos: Array.isArray(parsed.activePromos) ? parsed.activePromos : [],
            quotas: { ...buildInitialQuotas(), ...(parsed.quotas ?? {}) },
          });
        }
      } catch {
        // Fallback to clean initial state
      } finally {
        if (mounted) setHydrated(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback((next: PersistedState) => {
    setState(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const getRemainingQuota = useCallback(
    (concertId: string) => {
      const fallback = CONCERTS.find((c) => c.id === concertId)?.initialQuota ?? 100;
      return state.quotas[concertId] ?? fallback;
    },
    [state.quotas]
  );

  const isWishlisted = useCallback(
    (concertId: string) => state.wishlist.includes(concertId),
    [state.wishlist]
  );

  const toggleWishlist = useCallback(
    (concertId: string) => {
      const exists = state.wishlist.includes(concertId);
      const nextWishlist = exists
        ? state.wishlist.filter((id) => id !== concertId)
        : [concertId, ...state.wishlist];
      persist({ ...state, wishlist: nextWishlist });
    },
    [persist, state]
  );

  const isPromoActive = useCallback(
    (promoId: PromoId) => state.activePromos.includes(promoId),
    [state.activePromos]
  );

  const togglePromo = useCallback(
    (promoId: PromoId) => {
      const exists = state.activePromos.includes(promoId);
      const nextPromos = exists
        ? state.activePromos.filter((id) => id !== promoId)
        : [...state.activePromos, promoId];
      persist({ ...state, activePromos: nextPromos });
    },
    [persist, state]
  );

  const calculatePricing = useCallback(
    (unitPrice: number, quantity: number) => {
      const subtotal = unitPrice * quantity;
      const hasEarlyBird = state.activePromos.includes('early-bird');
      const hasNewUser = state.activePromos.includes('new-user');
      const earlyBirdDiscount = hasEarlyBird ? Math.round(subtotal * 0.3) : 0;
      const afterDiscount = subtotal - earlyBirdDiscount;
      const rawAdminFee = Math.round(afterDiscount * 0.05);
      const adminFee = hasNewUser ? 0 : rawAdminFee;
      return {
        subtotal,
        earlyBirdDiscount,
        adminFee,
        adminFeeWaived: hasNewUser,
        total: afterDiscount + adminFee,
      };
    },
    [state.activePromos]
  );

  const purchaseTicket = useCallback(
    async ({ concert, tier, quantity, paymentMethod }: PurchaseInput): Promise<OwnedTicket> => {
      const pricing = calculatePricing(tier.price, quantity);
      const codeNum = Math.floor(100000 + Math.random() * 899999);
      const ticketCode = `SNT-${codeNum}`;
      const startSeat = Math.floor(10 + Math.random() * 40);
      const seatNumbers =
        tier.key === 'festival'
          ? `Zona Berdiri ${quantity}x`
          : Array.from({ length: quantity }, (_, i) => `${tier.key === 'vip' ? 'V' : 'R'}-${startSeat + i}`).join(
              ', '
            );

      const newTicket: OwnedTicket = {
        id: `${ticketCode}-${Date.now()}`,
        ticketCode,
        concertId: concert.id,
        concertTitle: concert.title,
        date: concert.date,
        time: concert.time,
        openGate: concert.openGate,
        venue: concert.venue,
        city: concert.city,
        organizer: concert.organizer,
        tierKey: tier.key,
        tierName: tier.name,
        gate: tier.gate,
        zone: tier.zone,
        quantity,
        unitPrice: tier.price,
        discountAmount: pricing.earlyBirdDiscount,
        adminFee: pricing.adminFee,
        totalPaid: pricing.total,
        paymentMethod,
        purchasedAt: new Date().toISOString(),
        seatNumbers,
      };

      const currentQuota = state.quotas[concert.id] ?? concert.initialQuota;
      const nextState: PersistedState = {
        ...state,
        tickets: [newTicket, ...state.tickets],
        quotas: {
          ...state.quotas,
          [concert.id]: Math.max(0, currentQuota - quantity),
        },
      };

      persist(nextState);
      return newTicket;
    },
    [calculatePricing, persist, state]
  );

  const resetDemoData = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
  }, []);

  const value = useMemo<SonataContextValue>(
    () => ({
      hydrated,
      tickets: state.tickets,
      wishlist: state.wishlist,
      activePromos: state.activePromos,
      quotas: state.quotas,
      user: {
        name: 'Alya Nadhira',
        email: 'alya.nadhira@sonata.id',
        tier: 'Sonata Member',
      },
      getRemainingQuota,
      isWishlisted,
      toggleWishlist,
      isPromoActive,
      togglePromo,
      calculatePricing,
      purchaseTicket,
      resetDemoData,
    }),
    [
      hydrated,
      state.tickets,
      state.wishlist,
      state.activePromos,
      state.quotas,
      getRemainingQuota,
      isWishlisted,
      toggleWishlist,
      isPromoActive,
      togglePromo,
      calculatePricing,
      purchaseTicket,
      resetDemoData,
    ]
  );

  return <SonataContext.Provider value={value}>{children}</SonataContext.Provider>;
}

export function useSonata() {
  const ctx = useContext(SonataContext);
  if (!ctx) {
    throw new Error('useSonata must be used within SonataProvider');
  }
  return ctx;
}
