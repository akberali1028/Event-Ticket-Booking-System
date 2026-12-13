import { useState } from 'react';
import { api, bookingBlock, CATEGORIES, type Category, type TicketEvent } from '../api';
import { toast, useDebounced, useIsMobile, useLoad } from '../hooks';
import { CATEGORY, ErrorText, Field, input, money, primaryButton, quietButton, Sheet, TicketCard, TicketRow, when } from '../ui';

const emptyFilters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };
type Filters = typeof emptyFilters;

function eventsPath(f: Filters) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(f)) {
    if (!value) continue;
    // Date inputs give a day; search wants instants, so "to" covers the whole day.
    if (key === 'from') query.set(key, new Date(`${value}T00:00`).toISOString());
    else if (key === 'to') query.set(key, new Date(`${value}T23:59:59`).toISOString());
    else query.set(key, value);
  }
  return query.size ? `/events/search?${query}` : '/events';
}

export function Events() {
  const mobile = useIsMobile();
  const [filters, setFilters] = useState(emptyFilters);
  const path = eventsPath(useDebounced(filters));
  const { data: events, error, loading, reload } = useLoad(() => api<TicketEvent[]>(path), path);
  const [selected, setSelected] = useState<TicketEvent | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const set = (key: keyof Filters) => (e: { target: { value: string } }) => setFilters({ ...filters, [key]: e.target.value });
  const searching = path !== '/events';
  // Name and category have their own controls on mobile; count the rest on the filter button.
  const extraFilters = ['venue', 'from', 'to', 'minPrice', 'maxPrice'].filter((k) => filters[k as keyof Filters]).length;
  const heading = searching ? `${events?.length ?? 0} ${events?.length === 1 ? 'event matches' : 'events match'}` : 'Coming up';

  const categoryChips = (
    <div className={mobile ? '-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]' : 'flex flex-wrap gap-2'}>
      {(['', ...CATEGORIES] as const).map((c) => (
        <button
          key={c || 'all'}
          aria-pressed={filters.category === c}
          onClick={() => setFilters({ ...filters, category: c })}
          className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
            filters.category === c
              ? `${c ? CATEGORY[c as Category].bg : 'bg-ink'} border-transparent text-white`
              : 'border-line bg-stub text-ink hover:border-ink'
          }`}
        >
          {c ? CATEGORY[c as Category].label : 'All'}
        </button>
      ))}
    </div>
  );

  const detailFilters = (
    <div className="grid gap-4">
      <Field label="Venue">
        <input value={filters.venue} onChange={set('venue')} placeholder="Any venue" className={input} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="From">
          <input type="date" value={filters.from} onChange={set('from')} className={input} />
        </Field>
        <Field label="To">
          <input type="date" value={filters.to} min={filters.from || undefined} onChange={set('to')} className={input} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Min price (₹)">
          <input type="number" inputMode="numeric" min={0} value={filters.minPrice} onChange={set('minPrice')} placeholder="0" className={input} />
        </Field>
        <Field label="Max price (₹)">
          <input type="number" inputMode="numeric" min={0} value={filters.maxPrice} onChange={set('maxPrice')} placeholder="Any" className={input} />
        </Field>
      </div>
    </div>
  );

  const results = (
    <>
      <ErrorText>{error}</ErrorText>
      {events?.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-line p-8 text-center">
          <p className="font-display text-2xl font-extrabold">Nothing matches those filters</p>
          <p className="mt-1 text-muted">Widen the dates or price, or clear the filters to see everything coming up.</p>
          <button onClick={() => setFilters(emptyFilters)} className={`${quietButton} mt-4`}>
            Clear filters
          </button>
        </div>
      )}
      {!events && loading && <p className="text-muted">Loading events…</p>}
      {mobile ? (
        <ul className={`grid gap-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {events?.map((e) => (
            <li key={e.id}>
              <TicketRow event={e} onOpen={() => setSelected(e)} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={`grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {events?.map((e) => (
            <li key={e.id} className="flex">
              <TicketCard event={e} onOpen={() => setSelected(e)} />
            </li>
          ))}
        </ul>
      )}
    </>
  );

  const bookingSheet = selected && (
    <BookingSheet event={selected} onClose={() => setSelected(null)} onBooked={() => { setSelected(null); reload(); }} />
  );

  if (mobile) {
    return (
      <section className="px-5 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <h1 className="font-display text-5xl font-extrabold">What's on</h1>
        <div className="sticky top-0 z-20 -mx-5 mt-3 grid gap-3 bg-paper px-5 py-3">
          <div className="flex gap-2">
            <input type="search" value={filters.name} onChange={set('name')} placeholder="Search events" aria-label="Search events" className={input} />
            <button onClick={() => setFiltersOpen(true)} className={`${quietButton} relative shrink-0 bg-stub`}>
              Filters
              {extraFilters > 0 && (
                <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-ink text-xs text-white">{extraFilters}</span>
              )}
            </button>
          </div>
          {categoryChips}
        </div>
        <p className="mb-3 text-sm font-semibold text-muted">{heading}</p>
        {results}
        {filtersOpen && (
          <Sheet title="Filters" onClose={() => setFiltersOpen(false)}>
            {detailFilters}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={() => setFilters({ ...emptyFilters, name: filters.name, category: filters.category })} className={quietButton}>
                Clear
              </button>
              <button onClick={() => setFiltersOpen(false)} className={primaryButton}>
                Show {events?.length ?? 0}
              </button>
            </div>
          </Sheet>
        )}
        {bookingSheet}
      </section>
    );
  }

  return (
    <div className="grid grid-cols-[300px_1fr]">
      <aside className="sticky top-16 grid h-[calc(100dvh-4rem)] content-start gap-6 overflow-y-auto border-r border-line bg-stub p-6">
        <Field label="Search">
          <input type="search" value={filters.name} onChange={set('name')} placeholder="Event name" className={input} />
        </Field>
        <div className="grid gap-1.5">
          <span className="text-sm font-medium text-muted">Category</span>
          {categoryChips}
        </div>
        {detailFilters}
        <button onClick={() => setFilters(emptyFilters)} disabled={!searching} className={`${quietButton} disabled:opacity-40`}>
          Clear filters
        </button>
      </aside>
      <main className="p-8">
        <h1 className="mb-6 font-display text-5xl font-extrabold">{heading}</h1>
        {results}
      </main>
      {bookingSheet}
    </div>
  );
}

function BookingSheet({ event, onClose, onBooked }: { event: TicketEvent; onClose: () => void; onBooked: () => void }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const blocked = bookingBlock(event);
  const d = when(event.dateTime);
  const cat = CATEGORY[event.category];

  async function book() {
    setBusy(true);
    setError('');
    try {
      await api(`/events/${event.id}/book`, 'POST', { tickets });
      toast(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}`);
      onBooked();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const step = 'grid size-14 place-items-center rounded-full border-2 border-ink text-3xl font-semibold disabled:border-line disabled:text-line';

  return (
    <Sheet title={event.name} onClose={onClose}>
      <div className={`${cat.bg} rounded-2xl p-5 text-white`}>
        <p className="font-semibold">{cat.label}</p>
        <p className="mt-1 text-lg">{d.full}</p>
        <p className="text-white/85">{event.venue}</p>
      </div>

      <div className="mt-6 text-center">
        <p className="text-sm font-medium text-muted">How many tickets?</p>
        <div className="mt-2 flex items-center justify-center gap-6">
          <button className={step} disabled={!!blocked || tickets <= 1} onClick={() => setTickets(tickets - 1)} aria-label="One fewer ticket">
            −
          </button>
          <output aria-live="polite" className={`w-28 font-display text-[7rem] font-extrabold leading-none ${blocked ? 'text-line' : ''}`}>
            {blocked ? 0 : tickets}
          </output>
          <button
            className={step}
            disabled={!!blocked || tickets >= event.seatsAvailable}
            onClick={() => setTickets(tickets + 1)}
            aria-label="One more ticket"
          >
            +
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">
          {blocked ?? `${event.seatsAvailable} seats left, ${money(event.ticketPrice)} each`}
        </p>
      </div>

      <div className="mt-6 flex items-baseline justify-between border-t-2 border-dashed border-line pt-4">
        <span className="font-medium text-muted">Total</span>
        <span className="font-display text-4xl font-extrabold">{blocked ? '—' : money(Number(event.ticketPrice) * tickets)}</span>
      </div>
      <div className="mt-4 grid gap-3">
        <ErrorText>{error}</ErrorText>
        <button disabled={!!blocked || busy} onClick={book} className={`${primaryButton} w-full py-4 text-lg`}>
          {blocked ?? (busy ? 'Booking…' : `Book ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`)}
        </button>
      </div>
    </Sheet>
  );
}
