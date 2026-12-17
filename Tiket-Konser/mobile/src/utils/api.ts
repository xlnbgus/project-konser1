import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { UserRole } from '@/utils/auth';

export interface BackendUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  createdAt?: string;
}

export interface BackendEvent {
  id: number | string;
  title: string;
  description?: string;
  date: string;
  venueName?: string;
  addressDetail?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  fullAddress?: string;
  location?: string;
  price: number;
  quota?: number;
  category?: string;
  organizer?: string;
  imageUrl?: string | null;
  image?: string | null;
  status?: string;
}

export interface BackendTicket {
  id: string;
  orderId?: string;
  orderCode?: string;
  ticketCode: string;
  userId?: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  eventId: number;
  eventTitle: string;
  eventDate: string;
  venueName?: string;
  fullAddress?: string;
  tierName: string;
  seatNumbers?: string;
  quantity: number;
  totalPaid: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

export interface BackendOrder {
  id: string;
  orderCode?: string;
  ticketCode?: string;
  buyerName?: string;
  buyerEmail?: string;
  eventId?: number;
  eventTitle?: string;
  tierName?: string;
  quantity: number;
  total: number;
  paymentMethod?: string;
  paymentLabel?: string;
  status: string;
  emailSent?: boolean | number;
  createdAt?: string;
}

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/$/, '');
  }
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) return `http://${host}:5000`;
  }
  if (Platform.OS === 'web') {
    return 'http://localhost:5000';
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000';
  }
  return 'http://localhost:5000';
}

export function resolveBackendMediaUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('file:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/')) {
    return `${getApiBaseUrl()}${trimmed}`;
  }
  return trimmed;
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    body?: FormData | Record<string, unknown>;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {};

  if (!isFormData && options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 10000);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      signal: controller.signal,
      body:
        options.body === undefined
          ? undefined
          : isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body),
    });

    let data: Record<string, unknown> = {};
    try {
      data = (await response.json()) as Record<string, unknown>;
    } catch {
      data = {};
    }

    if (!response.ok) {
      const msg = typeof data.message === 'string' ? data.message : 'Permintaan ke server gagal';
      throw new Error(msg);
    }

    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export const mobileAuthApi = {
  login: (email: string, password: string) =>
    apiRequest<{
      success: boolean;
      token: string;
      user: BackendUser;
    }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  register: (payload: { name: string; email: string; phone: string; password: string }) =>
    apiRequest<{
      success: boolean;
      token: string;
      user: BackendUser;
    }>('/api/auth/register', {
      method: 'POST',
      body: payload,
    }),
};

export const mobileEventsApi = {
  list: () =>
    apiRequest<{
      success: boolean;
      events: BackendEvent[];
    }>('/api/events'),
  detail: (id: string | number) =>
    apiRequest<{
      success: boolean;
      event: BackendEvent;
    }>(`/api/events/${encodeURIComponent(String(id))}`),
  salesStatus: () =>
    apiRequest<{
      success: boolean;
      isSalesOpen: boolean;
    }>('/api/sales-status'),
};

export const mobileOrdersApi = {
  purchase: (
    token: string | null | undefined,
    payload: {
      eventId: number;
      tierName: string;
      seatNumbers?: string;
      quantity: number;
      promoCode?: string;
      paymentMethod: string;
      paymentLabel: string;
      buyerName: string;
      buyerEmail: string;
      buyerPhone: string;
      unitPrice: number;
      subtotal: number;
      discountAmount: number;
      total: number;
      orderCode?: string;
      ticketCode?: string;
    }
  ) =>
    apiRequest<{
      success: boolean;
      order: BackendOrder;
      ticket: BackendTicket;
      emailDelivery?: { sent?: boolean; recipient?: string; transport?: string };
    }>('/api/orders/purchase', {
      method: 'POST',
      token,
      body: payload,
    }),
  myTickets: (token?: string | null, email?: string) => {
    const qs = email ? `?email=${encodeURIComponent(email)}` : '';
    return apiRequest<{
      success: boolean;
      tickets: BackendTicket[];
    }>(`/api/tickets/my${qs}`, {
      method: 'GET',
      token,
    });
  },
};
