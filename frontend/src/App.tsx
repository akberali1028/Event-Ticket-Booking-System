import { useEffect, useState } from 'react';
import { clearSession, loadSession, type Session } from './api';
import { useIsMobile } from './hooks';
import { quietButton } from './ui';
import { Auth } from './pages/Auth';
import { Events } from './pages/Events';
import { Bookings } from './pages/Bookings';
import { Admin } from './pages/Admin';

type Page = 'events' | 'bookings' | 'admin' | 'account';

const ICONS: Record<Page, string> = {
  events: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM15 5v12',
  bookings: 'M7 4h10a1 1 0 0 1 1 1v15l-6-3-6 3V5a1 1 0 0 1 1-1z',
  admin: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0',
};

export default function App() {
  const [session, setSession] = useState(loadSession);
  const [page, setPage] = useState<Page>('events');
  const mobile = useIsMobile();

  useEffect(() => {
    const expired = () => setSession(null);
    window.addEventListener('session-expired', expired);
    return () => window.removeEventListener('session-expired', expired);
  }, []);

  const signOut = () => {
    clearSession();
    setSession(null);
    setPage('events');
  };

  if (!session) return <><Auth onSignedIn={() => setSession(loadSession())} /><Toaster /></>;

  const tabs: [Page, string][] = [
    ['events', 'Events'],
    ['bookings', mobile ? 'Bookings' : 'My bookings'],
    ...(session.role === 'ADMIN' ? [['admin', mobile ? 'Manage' : 'Manage events'] as [Page, string]] : []),
    ...(mobile ? [['account', 'Account'] as [Page, string]] : []),
  ];
  const current = page === 'account' && !mobile ? 'events' : page;

  const content = (
    <>
      {current === 'events' && <Events />}
      {current === 'bookings' && <Bookings />}
      {current === 'admin' && session.role === 'ADMIN' && <Admin />}
      {current === 'account' && <Account session={session} onSignOut={signOut} />}
    </>
  );

  if (mobile) {
    return (
      <div className="min-h-dvh pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        {content}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-stub pb-[env(safe-area-inset-bottom)]">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              aria-current={current === id ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 text-xs font-semibold ${current === id ? 'text-ink' : 'text-muted'}`}
            >
              <span className={`rounded-full px-4 py-1 ${current === id ? 'bg-paper' : ''}`}>
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={ICONS[id]} />
                </svg>
              </span>
              {label}
            </button>
          ))}
        </nav>
        <Toaster />
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-10 bg-ink px-8 text-white">
        <span className="font-display text-3xl font-extrabold">Box office</span>
        <nav className="flex h-full gap-1">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              aria-current={current === id ? 'page' : undefined}
              className={`border-b-4 px-4 pt-1 font-semibold ${current === id ? 'border-white' : 'border-transparent text-white/65 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4 text-sm">
          <span className="text-white/75">
            {session.email}
            {session.role === 'ADMIN' && ', admin'}
          </span>
          <button onClick={signOut} className="rounded-full border border-white/30 px-4 py-1.5 font-semibold hover:border-white">
            Sign out
          </button>
        </div>
      </header>
      {content}
      <Toaster />
    </div>
  );
}

function Account({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  return (
    <section className="px-5 pt-[max(2rem,env(safe-area-inset-top))]">
      <h1 className="font-display text-5xl font-extrabold">Account</h1>
      <div className="mt-6 rounded-2xl border border-line bg-stub p-5">
        <p className="text-sm text-muted">Signed in as</p>
        <p className="mt-1 break-all text-lg font-semibold">{session.email}</p>
        <p className="mt-3 text-sm text-muted">{session.role === 'ADMIN' ? 'Admin: you can manage events and seats.' : 'You can browse and book events.'}</p>
      </div>
      <button onClick={onSignOut} className={`${quietButton} mt-6 w-full py-3`}>
        Sign out
      </button>
    </section>
  );
}

function Toaster() {
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([]);
  useEffect(() => {
    const onToast = (e: Event) => {
      const t = { id: Date.now() + Math.random(), message: (e as CustomEvent<string>).detail };
      setToasts((all) => [...all, t]);
      setTimeout(() => setToasts((all) => all.filter((x) => x.id !== t.id)), 4000);
    };
    window.addEventListener('toast', onToast);
    return () => window.removeEventListener('toast', onToast);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 md:inset-x-auto md:bottom-6 md:right-6 md:items-end">
      {toasts.map((t) => (
        <p key={t.id} className="animate-toast-in rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white">
          {t.message}
        </p>
      ))}
    </div>
  );
}
