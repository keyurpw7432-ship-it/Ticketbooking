import {
  BookingItem,
  EventFormPayload,
  EventItem,
  SearchFilters,
  User
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined)
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error ?? 'Request failed', response.status);
  }
  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  login(payload: { email: string; password: string }) {
    return request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
};

export const eventsApi = {
  list(token: string, includePast = false) {
    const query = includePast ? '?includePast=true' : '';
    return request<{ events: EventItem[] }>(`/events${query}`, {}, token);
  },
  search(token: string, filters: Partial<SearchFilters>) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, value);
      }
    });
    const qs = params.toString();
    return request<{ events: EventItem[] }>(
      `/events/search${qs ? `?${qs}` : ''}`,
      {},
      token
    );
  },
  create(token: string, payload: EventFormPayload) {
    return request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },
  update(token: string, id: number, payload: Partial<EventFormPayload>) {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },
  remove(token: string, id: number) {
    return request<{ message: string }>(
      `/events/${id}`,
      { method: 'DELETE' },
      token
    );
  },
  addSeats(token: string, id: number, seats: number) {
    return request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },
  book(token: string, id: number, tickets: number) {
    return request<{ booking: BookingItem; event: EventItem }>(
      `/events/${id}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  }
};

export const bookingsApi = {
  myBookings(token: string) {
    return request<{ bookings: BookingItem[] }>('/bookings/me', {}, token);
  },
  cancel(token: string, bookingId: number) {
    return request<{ booking: BookingItem; seatsAvailable: number }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  }
};
