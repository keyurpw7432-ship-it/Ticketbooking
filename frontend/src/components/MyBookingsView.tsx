import { useState } from 'react';
import { Ban, Calendar, MapPin, Ticket } from 'lucide-react';
import { BookingItem } from '../types';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: number) => Promise<void>;
}

export function MyBookingsView({
  bookings,
  loading,
  onCancelBooking
}: MyBookingsViewProps) {
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  async function handleCancel(bookingId: number) {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-slate-400">Loading your bookings...</div>;
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 py-14 text-center">
        <Ticket className="mx-auto h-10 w-10 text-slate-600" />
        <p className="mt-3 text-lg font-medium text-slate-300">No bookings yet</p>
        <p className="mt-1 text-sm text-slate-500">
          Browse upcoming events to reserve your seats.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-white">My Bookings</h2>
      <div className="grid gap-4">
        {bookings.map((booking) => {
          const eventStarted = new Date(booking.eventDateTime).getTime() <= Date.now();
          const canCancel = booking.status === 'confirmed' && !eventStarted;

          return (
            <article
              key={booking.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs text-slate-400">{booking.eventCode}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      booking.status === 'confirmed'
                        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white">{booking.eventName}</h3>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {booking.venue}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    {new Date(booking.eventDateTime).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short'
                    })}
                  </span>
                </div>

                <p className="text-xs text-slate-400">
                  Booked on {new Date(booking.bookedAt).toLocaleString()} · {booking.tickets}{' '}
                  ticket{booking.tickets > 1 ? 's' : ''} · Total Paid:{' '}
                  <span className="font-semibold text-white">
                    ${booking.totalPrice.toFixed(2)}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-3">
                {canCancel ? (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    <Ban className="h-4 w-4" />
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                  </button>
                ) : (
                  <span className="text-xs font-medium text-slate-500">
                    {booking.status === 'cancelled' ? 'Cancelled' : 'Event already started'}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
