import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BookingModal } from '../BookingModal';
import { EventCard } from '../EventCard';
import { MyBookingsView } from '../MyBookingsView';
import { Navbar } from '../Navbar';
import { BookingItem, EventItem, User } from '../../types';

const futureIso = new Date(Date.now() + 7 * 86400000).toISOString();
const pastIso = new Date(Date.now() - 86400000).toISOString();

const baseEvent: EventItem = {
  id: 1,
  eventCode: 'CON-101',
  name: 'Neon Symphony',
  venue: 'Grand Hall',
  category: 'concert',
  dateTime: futureIso,
  ticketPrice: 50,
  seatsAvailable: 12,
  createdAt: pastIso,
  updatedAt: pastIso
};

describe('Frontend UI Components', () => {
  it('disables Book button when event is sold out or already started', () => {
    const onBook = vi.fn();

    const { rerender } = render(<EventCard event={baseEvent} onBookClick={onBook} />);
    const availableBtn = screen.getByRole('button', { name: /book/i });
    expect(availableBtn).toBeEnabled();
    fireEvent.click(availableBtn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);

    rerender(
      <EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBookClick={onBook} />
    );
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();

    rerender(
      <EventCard event={{ ...baseEvent, dateTime: pastIso }} onBookClick={onBook} />
    );
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('updates total price live in BookingModal and confirms ticket count', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(<BookingModal event={baseEvent} onClose={onClose} onConfirm={onConfirm} />);

    const input = screen.getByLabelText(/number of tickets/i);
    fireEvent.change(input, { target: { value: '3' } });

    expect(screen.getByText('$150.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(1, 3));
  });

  it('shows Cancel button only for confirmed upcoming bookings in MyBookingsView', async () => {
    const onCancel = vi.fn().mockResolvedValue(undefined);
    const bookings: BookingItem[] = [
      {
        id: 10,
        userId: 1,
        eventId: 1,
        tickets: 2,
        totalPrice: 100,
        bookedAt: pastIso,
        status: 'confirmed',
        eventCode: 'CON-101',
        eventName: 'Future Concert',
        venue: 'Grand Hall',
        category: 'concert',
        eventDateTime: futureIso,
        ticketPrice: 50
      },
      {
        id: 11,
        userId: 1,
        eventId: 2,
        tickets: 1,
        totalPrice: 40,
        bookedAt: pastIso,
        status: 'cancelled',
        eventCode: 'CON-102',
        eventName: 'Cancelled Concert',
        venue: 'Small Hall',
        category: 'concert',
        eventDateTime: futureIso,
        ticketPrice: 40
      },
      {
        id: 12,
        userId: 1,
        eventId: 3,
        tickets: 1,
        totalPrice: 30,
        bookedAt: pastIso,
        status: 'confirmed',
        eventCode: 'OLD-103',
        eventName: 'Started Concert',
        venue: 'Retro Hall',
        category: 'concert',
        eventDateTime: pastIso,
        ticketPrice: 30
      }
    ];

    render(
      <MyBookingsView bookings={bookings} loading={false} onCancelBooking={onCancel} />
    );

    const cancelButtons = screen.getAllByRole('button', { name: /cancel/i });
    expect(cancelButtons).toHaveLength(1);

    fireEvent.click(cancelButtons[0]);
    await waitFor(() => expect(onCancel).toHaveBeenCalledWith(10));
  });

  it('shows Admin Panel tab only for admin users', () => {
    const regularUser: User = {
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
      createdAt: pastIso
    };
    const adminUser: User = { ...regularUser, role: 'admin' };

    const { rerender } = render(
      <Navbar
        user={regularUser}
        activeTab="events"
        onSelectTab={vi.fn()}
        onLogout={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: /admin panel/i })).not.toBeInTheDocument();

    rerender(
      <Navbar
        user={adminUser}
        activeTab="events"
        onSelectTab={vi.fn()}
        onLogout={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /admin panel/i })).toBeInTheDocument();
  });
});
