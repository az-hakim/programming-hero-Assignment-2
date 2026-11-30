import { Router } from 'express';
import { authenticate, requireOrganizer } from '../../middleware/auth.middleware';
import { validateBody, validateQuery } from '../../middleware/validate.middleware';
import * as eventController from './event.controller';
import { createEventSchema, eventSearchSchema, updateEventSchema } from './event.validation';

const router = Router();

router.post('/', authenticate, requireOrganizer, validateBody(createEventSchema), eventController.createEvent);
router.get('/', validateQuery(eventSearchSchema), eventController.listEvents);
router.get('/:id', eventController.getEventById);

router.patch('/:id', authenticate, validateBody(updateEventSchema), eventController.updateEvent);
router.delete('/:id', authenticate, eventController.deleteEvent);

export default router;
