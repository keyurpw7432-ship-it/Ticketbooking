import { NextFunction, Request, Response, Router } from 'express';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import { parsePositiveIntId } from '../utils/validators';

export interface EventRouterDeps {
  eventService: EventService;
  bookingService: BookingService;
  authenticate: (req: Request, res: Response, next: NextFunction) => void;
  requireAdmin: (req: Request, res: Response, next: NextFunction) => void;
}

export function createEventRouter({
  eventService,
  bookingService,
  authenticate,
  requireAdmin
}: EventRouterDeps): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', (req: Request, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true';
      const events = eventService.listEvents({
        includePast,
        role: req.user?.role
      });
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  // Register /search before /:id so Express does not treat 'search' as an event ID.
  router.get('/search', (req: Request, res: Response, next: NextFunction) => {
    try {
      const events = eventService.searchEvents(req.query, req.user?.role);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const event = eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'event ID');
      const event = eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'event ID');
      eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/book', (req: Request, res: Response, next: NextFunction) => {
    try {
      const eventId = parsePositiveIntId(String(req.params.id), 'event ID');
      const result = bookingService.bookTickets({
        userId: req.user!.userId,
        eventId,
        rawTickets: req.body?.tickets
      });
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/add-seats', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const eventId = parsePositiveIntId(String(req.params.id), 'event ID');
      const event = bookingService.addSeats({
        eventId,
        rawSeats: req.body?.seats
      });
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
