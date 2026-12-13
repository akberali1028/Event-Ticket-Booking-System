import { useState, type FormEvent } from 'react';
import { api, CATEGORIES, hasStarted, type EventInput, type TicketEvent } from '../api';
import { toast, useIsMobile, useLoad } from '../hooks';
import { CATEGORY, ErrorText, Field, input, money, primaryButton, quietButton, SeatsLeft, Sheet, when } from '../ui';

// datetime-local wants "YYYY-MM-DDTHH:mm" in local time.
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function Admin() {
  const mobile = useIsMobile();
  // Search with no filters returns every event, past ones included.
  const { data: events, error, reload } = useLoad(() => api<TicketEvent[]>('/events/search'), 'all');
  const [selectedId, setSelectedId] = useState<string | 'new' | null>(mobile ? null : 'new');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const shown = events?.filter((e) => !q || `${e.code} ${e.name} ${e.venue}`.toLowerCase().includes(q));
  // Look the event up in fresh data so the panel shows seats changed by add-seats or bookings.
  const selected = selectedId === 'new' ? undefined : events?.find((e) => e.id === selectedId);
  const panelOpen = selectedId === 'new' || !!selected;

  const panel = panelOpen && (
    <EventPanel
      key={selectedId}
      event={selected}
      onSaved={(id) => { setSelectedId(mobile ? null : id); reload(); }}
      onDeleted={() => { setSelectedId(mobile ? null : 'new'); reload(); }}
      onChanged={reload}
    />
  );

  const search = (
    <input
      type="search"
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="Filter by code, name or venue"
      aria-label="Filter events"
      className={input}
    />
  );

  if (mobile) {
    return (
      <section className="px-5 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <h1 className="font-display text-5xl font-extrabold">Manage events</h1>
        <div className="sticky top-0 z-20 -mx-5 mt-3 bg-paper px-5 py-3">{search}</div>
        <ErrorText>{error}</ErrorText>
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-stub">
          {shown?.map((e) => (
            <li key={e.id}>
              <button onClick={() => setSelectedId(e.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span aria-hidden className={`${CATEGORY[e.category].bg} h-10 w-1.5 shrink-0 rounded-full`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{e.name}</span>
                  <span className="block truncate text-sm text-muted">
                    {e.code}, {when(e.dateTime).day} {when(e.dateTime).month}
                  </span>
                </span>
                <span className="shrink-0 text-sm"><SeatsLeft event={e} /></span>
              </button>
            </li>
          ))}
        </ul>
        <button
          onClick={() => setSelectedId('new')}
          className={`${primaryButton} fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-5 z-20 py-4`}
        >
          New event
        </button>
        {panelOpen && (
          <Sheet title={selected ? selected.name : 'New event'} onClose={() => setSelectedId(null)}>
            {panel}
          </Sheet>
        )}
      </section>
    );
  }

  return (
    <div className="grid grid-cols-[1fr_440px]">
      <main className="min-w-0 p-8">
        <div className="mb-6 flex items-end justify-between gap-6">
          <h1 className="font-display text-6xl font-extrabold">Manage events</h1>
          <button onClick={() => setSelectedId('new')} className={primaryButton}>New event</button>
        </div>
        <div className="mb-4 max-w-md">{search}</div>
        <ErrorText>{error}</ErrorText>
        <div className="overflow-hidden rounded-2xl border border-line bg-stub">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="py-3 pl-5 font-medium">Event</th>
                <th className="font-medium">Code</th>
                <th className="font-medium">When</th>
                <th className="text-right font-medium">Price</th>
                <th className="pr-5 text-right font-medium">Seats</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown?.map((e) => {
                const d = when(e.dateTime);
                const active = e.id === selectedId;
                return (
                  <tr
                    key={e.id}
                    onClick={() => setSelectedId(e.id)}
                    className={`cursor-pointer ${active ? 'bg-paper' : 'hover:bg-paper/60'} ${hasStarted(e) ? 'text-muted' : ''}`}
                  >
                    <td className="py-3 pl-5">
                      <button className="flex items-center gap-3 text-left font-semibold" onClick={() => setSelectedId(e.id)}>
                        <span aria-hidden className={`${CATEGORY[e.category].bg} h-8 w-1.5 shrink-0 rounded-full`} />
                        <span>
                          {e.name}
                          <span className="block font-normal text-muted">{e.venue}</span>
                        </span>
                      </button>
                    </td>
                    <td className="font-medium">{e.code}</td>
                    <td>{d.day} {d.month}, {d.time}</td>
                    <td className="text-right">{money(e.ticketPrice)}</td>
                    <td className="pr-5 text-right"><SeatsLeft event={e} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {shown?.length === 0 && <p className="p-6 text-muted">No events match “{query}”.</p>}
        </div>
      </main>
      <aside className="sticky top-16 h-[calc(100dvh-4rem)] overflow-y-auto border-l border-line bg-stub p-8">
        {selected && <h2 className="mb-5 font-display text-4xl font-extrabold leading-none">{selected.name}</h2>}
        {selectedId === 'new' && <h2 className="mb-5 font-display text-4xl font-extrabold leading-none">New event</h2>}
        {panel || <p className="text-muted">Pick an event to edit it, or create a new one.</p>}
      </aside>
    </div>
  );
}

function EventPanel({
  event,
  onSaved,
  onDeleted,
  onChanged,
}: {
  event?: TicketEvent;
  onSaved: (id: string) => void;
  onDeleted: () => void;
  onChanged: () => void;
}) {
  return (
    <div className="grid gap-8">
      {event && <AddSeats event={event} onDone={onChanged} />}
      {/* Remount when seats change (add-seats, bookings) so a save can't write back a stale count. */}
      <EventForm key={event?.seatsAvailable} event={event} onSaved={onSaved} />
      {event && <DeleteEvent event={event} onDone={onDeleted} />}
    </div>
  );
}

function EventForm({ event, onSaved }: { event?: TicketEvent; onSaved: (id: string) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body: EventInput = {
      code: f.code.trim(),
      name: f.name.trim(),
      venue: f.venue.trim(),
      category: f.category as EventInput['category'],
      dateTime: new Date(f.dateTime).toISOString(),
      ticketPrice: Number(f.ticketPrice),
      seatsAvailable: Number(f.seatsAvailable),
    };
    setBusy(true);
    setError('');
    try {
      const saved = await (event
        ? api<TicketEvent>(`/events/${event.id}`, 'PUT', body)
        : api<TicketEvent>('/events', 'POST', body));
      toast(event ? `Saved ${body.name}` : `Created ${body.name}`);
      onSaved(saved.id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      {event && <h3 className="font-display text-2xl font-extrabold">Details</h3>}
      <div className="grid grid-cols-[1fr_1.4fr] gap-3">
        <Field label="Code">
          <input name="code" required defaultValue={event?.code} placeholder="JAZZ-0412" className={input} />
        </Field>
        <Field label="Category">
          <select name="category" defaultValue={event?.category ?? 'CONCERT'} className={input}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY[c].label}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Name">
        <input name="name" required defaultValue={event?.name} className={input} />
      </Field>
      <Field label="Venue">
        <input name="venue" required defaultValue={event?.venue} className={input} />
      </Field>
      <Field label="Date and time">
        <input name="dateTime" type="datetime-local" required defaultValue={event && toLocalInput(event.dateTime)} className={input} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Ticket price (₹)">
          <input name="ticketPrice" type="number" inputMode="decimal" min={0} step="0.01" required defaultValue={event?.ticketPrice} className={input} />
        </Field>
        <Field label="Seats available">
          <input name="seatsAvailable" type="number" inputMode="numeric" min={0} step={1} required defaultValue={event?.seatsAvailable} className={input} />
        </Field>
      </div>
      <ErrorText>{error}</ErrorText>
      <button disabled={busy} className={primaryButton}>
        {busy ? 'Saving…' : event ? 'Save changes' : 'Create event'}
      </button>
    </form>
  );
}

function AddSeats({ event, onDone }: { event: TicketEvent; onDone: () => void }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState('');

  async function add(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api(`/events/${event.id}/add-seats`, 'POST', { seats: Number(seats) });
      toast(`Added ${seats} seats to ${event.name}`);
      setSeats('');
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={add} className={`${CATEGORY[event.category].bg} grid gap-3 rounded-2xl p-5 text-white`}>
      <div className="flex items-end justify-between">
        <span className="font-medium">Seats available</span>
        <span className="font-display text-6xl font-extrabold leading-none">{event.seatsAvailable}</span>
      </div>
      <div className="flex gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          required
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          placeholder="Seats to add"
          aria-label={`Seats to add to ${event.name}`}
          className={`${input} border-transparent`}
        />
        <button className="shrink-0 rounded-full bg-white px-5 font-semibold text-ink hover:bg-white/90">Add seats</button>
      </div>
      {error && <p role="alert" className="text-sm font-semibold">{error}</p>}
    </form>
  );
}

function DeleteEvent({ event, onDone }: { event: TicketEvent; onDone: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    try {
      await api(`/events/${event.id}`, 'DELETE');
      toast(`Deleted ${event.name}`);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setConfirming(false);
    }
  }

  return (
    <div className="grid gap-3 border-t border-line pt-6">
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-full text-sm text-muted">Delete {event.name} for good?</span>
          <button onClick={remove} className="rounded-full bg-danger px-5 py-2.5 font-semibold text-white">Yes, delete</button>
          <button onClick={() => setConfirming(false)} className={quietButton}>Keep it</button>
        </div>
      ) : (
        <button onClick={() => setConfirming(true)} className="justify-self-start font-semibold text-danger underline-offset-4 hover:underline">
          Delete event
        </button>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
