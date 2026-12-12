import { FormEvent, useState } from 'react';
import { Edit2, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { EventFormPayload, EventItem } from '../types';

interface AdminPanelProps {
  events: EventItem[];
  onCreateEvent: (payload: EventFormPayload) => Promise<void>;
  onUpdateEvent: (id: number, payload: Partial<EventFormPayload>) => Promise<void>;
  onDeleteEvent: (id: number) => Promise<void>;
  onAddSeats: (id: number, seats: number) => Promise<void>;
}

const INITIAL_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '50',
  seatsAvailable: '100'
};

function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function AdminPanel({
  events,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats
}: AdminPanelProps) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function startEdit(event: EventItem) {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalDateTimeInput(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable)
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: EventFormPayload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category.trim(),
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable)
      };

      if (editingId !== null) {
        await onUpdateEvent(editingId, payload);
      } else {
        await onCreateEvent(payload);
      }
      cancelEdit();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSeats(eventId: number) {
    const seats = Number(seatInputs[eventId] ?? 10);
    if (!Number.isInteger(seats) || seats < 1) {
      return;
    }
    await onAddSeats(eventId, seats);
    setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
  }

  return (
    <section className="space-y-8">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">
              {editingId !== null ? 'Edit Event' : 'Create New Event'}
            </h2>
            <p className="text-sm text-slate-400">
              Manage upcoming events, pricing, and seat inventory.
            </p>
          </div>
          {editingId !== null && (
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Event Code</label>
            <input
              type="text"
              required
              placeholder="CON-2026-09"
              value={form.eventCode}
              onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Event Name</label>
            <input
              type="text"
              required
              placeholder="Indie Music Fest"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Venue</label>
            <input
              type="text"
              required
              placeholder="Skyline Arena"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Date & Time</label>
            <input
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Price ($)</label>
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={form.ticketPrice}
                onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Seats</label>
              <input
                type="number"
                required
                min={0}
                step={1}
                value={form.seatsAvailable}
                onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" />
              {submitting
                ? 'Saving...'
                : editingId !== null
                  ? 'Update Event'
                  : 'Add Event'}
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <h3 className="mb-4 text-lg font-bold text-white">Manage Events ({events.length})</h3>
        <div className="space-y-3">
          {events.map((event) => (
            <div
              key={event.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4 lg:flex-row lg:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-indigo-300">{event.eventCode}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-xs capitalize text-slate-300">
                    {event.category}
                  </span>
                </div>
                <p className="mt-1 font-semibold text-white">{event.name}</p>
                <p className="text-xs text-slate-400">
                  {event.venue} · {new Date(event.dateTime).toLocaleString()} · $
                  {event.ticketPrice.toFixed(2)} · {event.seatsAvailable} seats left
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 p-1">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    placeholder="+seats"
                    aria-label={`Add seats for ${event.name}`}
                    value={seatInputs[event.id] ?? ''}
                    onChange={(e) =>
                      setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                    }
                    className="w-20 rounded bg-slate-950 px-2 py-1 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSeats(event.id)}
                    className="inline-flex items-center gap-1 rounded bg-emerald-600/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Seats
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => startEdit(event)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteEvent(event.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
