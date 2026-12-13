export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type Category = (typeof CATEGORIES)[number];

export type TicketEvent = {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: string; // Prisma Decimal arrives as a string
  seatsAvailable: number;
};

export type Booking = {
  id: string;
  eventId: string;
  tickets: number;
  totalPrice: string;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  event: TicketEvent;
};

export type EventInput = Omit<TicketEvent, 'id' | 'ticketPrice'> & { ticketPrice: number };

export type Session = { token: string; email: string; role: 'USER' | 'ADMIN' };

export function loadSession(): Session | null {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp * 1000 < Date.now()) throw new Error('expired');
    return { token, role: payload.role, email: localStorage.getItem('email') ?? '' };
  } catch {
    clearSession();
    return null;
  }
}

export function saveSession(token: string, email: string) {
  localStorage.setItem('token', token);
  localStorage.setItem('email', email);
}

export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('email');
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = localStorage.getItem('token');
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401 && token) {
    clearSession();
    window.dispatchEvent(new Event('session-expired'));
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const message = Array.isArray(data.message) ? data.message.join('. ') : (data.message ?? res.statusText);
    throw new Error(message);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const hasStarted = (event: TicketEvent) => new Date(event.dateTime) <= new Date();

/** Why an event can't be booked right now, or null if it can. */
export const bookingBlock = (event: TicketEvent) =>
  hasStarted(event) ? 'This event has started' : event.seatsAvailable === 0 ? 'Sold out' : null;
