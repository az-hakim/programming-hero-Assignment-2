import { RequestHandler } from 'express';
import { parseId } from '../../utils/id';
import { sendSuccess } from '../../utils/sendResponse';
import * as bookingService from './booking.service';
import { CreateBookingInput } from './booking.validation';


export const bookTickets: RequestHandler = async (req, res) => {
  const booking = await bookingService.bookTickets(req.body as CreateBookingInput, req.user!);
  sendSuccess(res, 201, 'Tickets booked successfully', booking);
};


export const getUserBookings: RequestHandler = async (req, res) => {
  const bookings = await bookingService.getUserBookings(req.user!.id);
  sendSuccess(res, 200, 'Bookings retrieved successfully', bookings);
};


export const cancelBooking: RequestHandler = async (req, res) => {
  const booking = await bookingService.cancelBooking(parseId(req.params.id), req.user!);
  sendSuccess(res, 200, 'Booking cancelled successfully', booking);
};
