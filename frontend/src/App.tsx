import { useCallback, useEffect, useState } from 'react';
import { bookingsApi, eventsApi } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { BookingModal } from './components/BookingModal';
import { EventsDashboard } from './components/EventsDashboard';
import { MyBookingsView } from './components/MyBookingsView';
import { ActiveTab, Navbar } from './components/Navbar';
import { BookingItem, EventFormPayload, EventItem, SearchFilters, User } from './types';

const TOKEN_STORAGE_KEY = 'eventpulse_token';
const USER_STORAGE_KEY = 'eventpulse_user';

export function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const showBanner = (type: 'success' | 'error', message: string) => {
    setBanner({ type, message });
  };

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setAdminEvents([]);
    setBookings([]);
    setActiveTab('events');
  }, []);

  const fetchUpcomingEvents = useCallback(async () => {
    if (!token) return;
    setLoadingEvents(true);
    try {
      const res = await eventsApi.list(token, false);
      setEvents(res.events);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoadingEvents(false);
    }
  }, [token]);

  const fetchAdminEvents = useCallback(async () => {
    if (!token || user?.role !== 'admin') return;
    try {
      const res = await eventsApi.list(token, true);
      setAdminEvents(res.events);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to load admin events');
    }
  }, [token, user?.role]);

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoadingBookings(true);
    try {
      const res = await bookingsApi.myBookings(token);
      setBookings(res.bookings);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoadingBookings(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token || !user) return;
    fetchUpcomingEvents();
    fetchBookings();
    if (user.role === 'admin') {
      fetchAdminEvents();
    }
  }, [token, user, fetchUpcomingEvents, fetchBookings, fetchAdminEvents]);

  function handleAuthenticated(nextUser: User, nextToken: string) {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    setToken(nextToken);
    setBanner(null);
  }

  async function handleSearch(filters: SearchFilters) {
    if (!token) return;
    setLoadingEvents(true);
    try {
      const normalized = {
        ...filters,
        startDate: filters.startDate ? new Date(filters.startDate).toISOString() : '',
        endDate: filters.endDate ? new Date(filters.endDate).toISOString() : ''
      };
      const res = await eventsApi.search(token, normalized);
      setEvents(res.events);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoadingEvents(false);
    }
  }

  async function handleBookConfirm(eventId: number, tickets: number) {
    if (!token) return;
    const res = await eventsApi.book(token, eventId, tickets);
    showBanner(
      'success',
      `Booked ${res.booking.tickets} ticket(s) for ${res.event.name}!`
    );
    await Promise.all([fetchUpcomingEvents(), fetchBookings(), fetchAdminEvents()]);
  }

  async function handleCancelBooking(bookingId: number) {
    if (!token) return;
    try {
      await bookingsApi.cancel(token, bookingId);
      showBanner('success', 'Booking cancelled and seats returned.');
      await Promise.all([fetchUpcomingEvents(), fetchBookings(), fetchAdminEvents()]);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Cancellation failed');
    }
  }

  async function handleCreateEvent(payload: EventFormPayload) {
    if (!token) return;
    try {
      await eventsApi.create(token, payload);
      showBanner('success', `Event "${payload.name}" created.`);
      await Promise.all([fetchUpcomingEvents(), fetchAdminEvents()]);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to create event');
      throw err;
    }
  }

  async function handleUpdateEvent(id: number, payload: Partial<EventFormPayload>) {
    if (!token) return;
    try {
      await eventsApi.update(token, id, payload);
      showBanner('success', 'Event updated successfully.');
      await Promise.all([fetchUpcomingEvents(), fetchAdminEvents()]);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to update event');
      throw err;
    }
  }

  async function handleDeleteEvent(id: number) {
    if (!token) return;
    try {
      await eventsApi.remove(token, id);
      showBanner('success', 'Event deleted.');
      await Promise.all([fetchUpcomingEvents(), fetchAdminEvents(), fetchBookings()]);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to delete event');
    }
  }

  async function handleAddSeats(id: number, seats: number) {
    if (!token) return;
    try {
      const res = await eventsApi.addSeats(token, id, seats);
      showBanner('success', `Added ${seats} seats to ${res.event.name}.`);
      await Promise.all([fetchUpcomingEvents(), fetchAdminEvents()]);
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to add seats');
    }
  }

  if (!token || !user) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setBanner(null);
        }}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {banner && (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
              banner.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            <span>{banner.message}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="ml-4 text-xs font-semibold underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'events' && (
          <EventsDashboard
            events={events}
            loading={loadingEvents}
            onSearch={handleSearch}
            onResetSearch={fetchUpcomingEvents}
            onSelectBookEvent={setSelectedEvent}
          />
        )}

        {activeTab === 'bookings' && (
          <MyBookingsView
            bookings={bookings}
            loading={loadingBookings}
            onCancelBooking={handleCancelBooking}
          />
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <AdminPanel
            events={adminEvents}
            onCreateEvent={handleCreateEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onAddSeats={handleAddSeats}
          />
        )}
      </main>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}

export default App;
