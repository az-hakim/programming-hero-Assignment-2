import { RequestHandler } from 'express';
import { parseId } from '../../utils/id';
import { sendSuccess } from '../../utils/sendResponse';
import * as eventService from './event.service';
import { CreateEventInput, UpdateEventInput } from './event.validation';

export const createEvent: RequestHandler = async (req, res) => {
  const event = await eventService.createEvent(req.body as CreateEventInput, req.user!.id);
  sendSuccess(res, 201, 'Event created successfully', event);
};

export const listEvents: RequestHandler = async (_req, res) => {
  const events = await eventService.listEvents(res.locals.validatedQuery?.search);
  sendSuccess(res, 200, 'Events retrieved successfully', events);
};

export const getEventById: RequestHandler = async (req, res) => {
  const event = await eventService.getEventById(parseId(req.params.id));
  sendSuccess(res, 200, 'Event retrieved successfully', event);
};

export const updateEvent: RequestHandler = async (req, res) => {
  const event = await eventService.updateEvent(parseId(req.params.id), req.body as UpdateEventInput, req.user!);
  sendSuccess(res, 200, 'Event updated successfully', event);
};

export const deleteEvent: RequestHandler = async (req, res) => {
  const data = await eventService.deleteEvent(parseId(req.params.id), req.user!);
  sendSuccess(res, 200, 'Event deleted successfully', data);
};
