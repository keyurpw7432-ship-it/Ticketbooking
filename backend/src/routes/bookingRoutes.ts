import { NextFunction, Request, Response, Router } from 'express';
import { BookingService } from '../services/bookingService';
import { parsePositiveIntId } from '../services/eventService';

export interface BookingRouterDeps {
  bookingService: BookingService;
  authenticate: (req: Request, res: Response, next: NextFunction) => void;
}

export function createBookingRouter({
  bookingService,
  authenticate
}: BookingRouterDeps): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', (req: Request, res: Response, next: NextFunction) => {
    try {
      const bookings = bookingService.getUserBookings(req.user!.userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/cancel', (req: Request, res: Response, next: NextFunction) => {
    try {
      const bookingId = parsePositiveIntId(String(req.params.id), 'booking ID');
      const result = bookingService.cancelBooking({
        bookingId,
        userId: req.user!.userId
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
