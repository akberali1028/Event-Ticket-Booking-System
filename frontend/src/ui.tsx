import { useEffect, useRef, type ReactNode } from 'react';
import { bookingBlock, hasStarted, type Category, type TicketEvent } from './api';
import { useIsMobile } from './hooks';

// Literal class names so Tailwind can see them.
export const CATEGORY: Record<Category, { label: string; bg: string; text: string }> = {
  CONCERT: { label: 'Concert', bg: 'bg-concert', text: 'text-concert' },
  CONFERENCE: { label: 'Conference', bg: 'bg-conference', text: 'text-conference' },
  SPORTS: { label: 'Sports', bg: 'bg-sports', text: 'text-sports' },
  THEATRE: { label: 'Theatre', bg: 'bg-theatre', text: 'text-theatre' },
};

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, trailingZeroDisplay: 'stripIfInteger' });
export const money = (value: string | number) => inr.format(Number(value));

export const when = (iso: string) => {
  const d = new Date(iso);
  return {
    day: d.getDate(),
    month: d.toLocaleString(undefined, { month: 'short' }),
    weekday: d.toLocaleString(undefined, { weekday: 'short' }),
    time: d.toLocaleString(undefined, { hour: 'numeric', minute: '2-digit' }),
    full: d.toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }),
  };
};

export const input =
  'w-full rounded-lg border border-line bg-stub px-3 py-2.5 text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none';
export const primaryButton =
  'inline-flex items-center justify-center rounded-full bg-ink px-5 py-3 font-semibold text-white transition-colors hover:bg-ink/85 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted';
export const quietButton =
  'inline-flex items-center justify-center rounded-full border border-line px-4 py-2 font-medium text-ink hover:border-ink';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-muted">
      {label}
      {children}
    </label>
  );
}

export function SeatsLeft({ event }: { event: TicketEvent }) {
  if (hasStarted(event)) return <span className="text-muted">Started</span>;
  if (event.seatsAvailable === 0) return <span className="font-semibold text-danger">Sold out</span>;
  if (event.seatsAvailable <= 10)
    return <span className={`font-semibold ${CATEGORY[event.category].text}`}>Only {event.seatsAvailable} left</span>;
  return <span className="text-muted">{event.seatsAvailable} seats left</span>;
}

/** A notch cut into the ticket edge; it takes the page colour, so it reads as a hole. */
const Notch = ({ className }: { className: string }) => (
  <span aria-hidden className={`absolute size-5 rounded-full bg-paper ${className}`} />
);

/** Desktop: a tall ticket with the date stub on top. */
export function TicketCard({ event, onOpen }: { event: TicketEvent; onOpen: () => void }) {
  const d = when(event.dateTime);
  const dim = bookingBlock(event) !== null;
  return (
    <button
      onClick={onOpen}
      className={`group flex w-full flex-col rounded-2xl border border-line bg-stub text-left transition-transform hover:-translate-y-0.5 ${dim ? 'opacity-70' : ''}`}
    >
      <div className={`${CATEGORY[event.category].bg} rounded-t-2xl px-5 pb-4 pt-4 text-white`}>
        <div className="flex justify-between gap-3 text-sm font-medium">
          <span>{CATEGORY[event.category].label}</span>
          <span>{d.weekday}, {d.time}</span>
        </div>
        <div className="mt-2 flex items-end gap-2">
          <span className="font-display text-7xl font-extrabold leading-[0.8]">{d.day}</span>
          <span className="font-display text-2xl font-semibold leading-none">{d.month}</span>
        </div>
      </div>
      <div className="relative border-t-2 border-dashed border-line">
        <Notch className="-left-2.5 -top-2.5" />
        <Notch className="-right-2.5 -top-2.5" />
      </div>
      <div className="flex flex-1 flex-col gap-1 px-5 pb-5 pt-4">
        <h3 className="font-display text-2xl font-extrabold leading-tight group-hover:underline">{event.name}</h3>
        <p className="text-sm text-muted">{event.venue}</p>
        <div className="mt-auto flex items-baseline justify-between gap-3 pt-4 text-sm">
          <span className="text-lg font-bold">{money(event.ticketPrice)}</span>
          <SeatsLeft event={event} />
        </div>
      </div>
    </button>
  );
}

/** Mobile and lists: a wide ticket with the date stub on the left. */
export function TicketRow({ event, onOpen, children }: { event: TicketEvent; onOpen?: () => void; children?: ReactNode }) {
  const d = when(event.dateTime);
  const Body = onOpen ? 'button' : 'div';
  return (
    <div className="flex rounded-2xl border border-line bg-stub">
      <div className={`${CATEGORY[event.category].bg} flex w-20 shrink-0 flex-col items-center justify-center rounded-l-2xl py-4 text-white`}>
        <span className="font-display text-5xl font-extrabold leading-[0.85]">{d.day}</span>
        <span className="font-display text-xl font-semibold">{d.month}</span>
      </div>
      <div className="relative border-l-2 border-dashed border-line">
        <Notch className="-left-2.5 -top-2.5" />
        <Notch className="-bottom-2.5 -left-2.5" />
      </div>
      <Body onClick={onOpen} className="flex min-w-0 flex-1 flex-col gap-0.5 px-4 py-3 text-left">
        <span className="text-xs font-medium text-muted">
          {CATEGORY[event.category].label}, {d.weekday} {d.time}
        </span>
        <span className="font-display text-xl font-extrabold leading-tight">{event.name}</span>
        <span className="truncate text-sm text-muted">{event.venue}</span>
        {children ?? (
          <span className="mt-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="font-bold">{money(event.ticketPrice)}</span>
            <SeatsLeft event={event} />
          </span>
        )}
      </Body>
    </div>
  );
}

/** A side drawer on desktop, a bottom sheet on phones. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const mobile = useIsMobile();
  const ref = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  // Runs once per open: re-running on each render would pull focus out of the form inside.
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <div className={`fixed inset-0 z-40 flex ${mobile ? 'items-end' : 'justify-end'}`}>
      <div className="absolute inset-0 bg-ink/45" onClick={onClose} />
      <section
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal
        aria-label={title}
        className={
          mobile
            ? 'relative max-h-[92dvh] w-full animate-sheet-up overflow-y-auto rounded-t-3xl bg-stub px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 outline-none'
            : 'relative h-full w-[min(460px,100%)] animate-drawer-in overflow-y-auto bg-stub p-8 outline-none'
        }
      >
        {mobile && <div aria-hidden className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />}
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="font-display text-3xl font-extrabold leading-none">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 rounded-full p-2 text-muted hover:bg-paper hover:text-ink">
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export const ErrorText = ({ children }: { children: ReactNode }) =>
  children ? (
    <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
      {children}
    </p>
  ) : null;
