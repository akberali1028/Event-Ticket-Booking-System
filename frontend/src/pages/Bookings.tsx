import { useState } from 'react';
import { api, hasStarted, type Booking } from '../api';
import { toast, useIsMobile, useLoad } from '../hooks';
import { ErrorText, money, TicketRow } from '../ui';

const isActive = (b: Booking) => b.status === 'CONFIRMED' && !hasStarted(b.event);

export function Bookings() {
  const mobile = useIsMobile();
  const { data: bookings, error, loading, reload } = useLoad(() => api<Booking[]>('/bookings/me'), 'me');
  const upcoming = bookings?.filter(isActive) ?? [];
  const history = bookings?.filter((b) => !isActive(b)) ?? [];
  const tickets = upcoming.reduce((sum, b) => sum + b.tickets, 0);

  const list = (title: string, items: Booking[], empty: string) => (
    <section>
      <h2 className="mb-3 font-display text-3xl font-extrabold">{title}</h2>
      {items.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-line p-6 text-muted">{empty}</p>
      ) : (
        <ul className="grid gap-3">
          {items.map((b) => (
            <li key={b.id}>
              <BookingTicket booking={b} onChange={reload} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className={mobile ? 'px-5 pt-[max(1.5rem,env(safe-area-inset-top))]' : 'p-8'}>
      <h1 className={`font-display font-extrabold ${mobile ? 'text-5xl' : 'text-6xl'}`}>My bookings</h1>
      <p className="mb-6 mt-1 text-muted">
        {bookings ? `${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${upcoming.length} upcoming ${upcoming.length === 1 ? 'event' : 'events'}` : 'Loading…'}
      </p>
      <ErrorText>{error}</ErrorText>
      {bookings && (
        <div className={`grid gap-8 transition-opacity ${loading ? 'opacity-60' : ''} ${mobile ? '' : 'grid-cols-2 items-start'}`}>
          {list('Coming up', upcoming, 'No upcoming bookings. Pick an event on the Events tab to book seats.')}
          {list('History', history, 'Cancelled bookings and events you have been to show up here.')}
        </div>
      )}
    </div>
  );
}

function BookingTicket({ booking, onChange }: { booking: Booking; onChange: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const cancelled = booking.status === 'CANCELLED';

  async function cancel() {
    setBusy(true);
    try {
      await api(`/bookings/${booking.id}/cancel`, 'POST');
      toast(`Cancelled ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} for ${booking.event.name}`);
      onChange();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className={cancelled ? 'opacity-60 grayscale' : ''}>
      <TicketRow event={booking.event}>
        <span className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
          <span>
            {booking.tickets} × {money(Number(booking.totalPrice) / booking.tickets)} ={' '}
            <strong className="text-base">{money(booking.totalPrice)}</strong>
          </span>
          <span className={`font-semibold ${cancelled ? 'text-danger' : hasStarted(booking.event) ? 'text-muted' : 'text-sports'}`}>
            {cancelled ? 'Cancelled' : hasStarted(booking.event) ? 'Past event' : 'Confirmed'}
          </span>
        </span>
        {isActive(booking) && (
          <span className="mt-3 flex gap-2">
            {confirming ? (
              <>
                <button onClick={cancel} disabled={busy} className="rounded-full bg-danger px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                  {busy ? 'Cancelling…' : 'Yes, cancel booking'}
                </button>
                <button onClick={() => setConfirming(false)} className="rounded-full px-4 py-2 text-sm font-semibold text-muted hover:text-ink">
                  Keep it
                </button>
              </>
            ) : (
              <button onClick={() => setConfirming(true)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-danger hover:text-danger">
                Cancel booking
              </button>
            )}
          </span>
        )}
        {error && <div className="mt-2"><ErrorText>{error}</ErrorText></div>}
      </TicketRow>
    </div>
  );
}
