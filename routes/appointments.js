import express from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import {
  bookAppointment,
  getUserAppointments,
  getVendorAppointments,
  updateAppointmentStatus,
  rescheduleAppointment,
  cancelAppointmentByUser,
} from '../controller/AppointmentController.js';

export const appointmentRouter = express.Router();

// Customer
appointmentRouter.post('/',           protect, restrictTo('customer'), bookAppointment);
appointmentRouter.get('/user',        protect, restrictTo('customer'), getUserAppointments);
appointmentRouter.patch('/:id/reschedule', protect, restrictTo('customer'), rescheduleAppointment);
appointmentRouter.patch('/:id/cancel-by-user', protect, restrictTo('customer'), cancelAppointmentByUser);

// Vendor
appointmentRouter.get('/vendor',      protect, restrictTo('vendor'),   getVendorAppointments);
appointmentRouter.patch('/:id/status',protect, restrictTo('vendor'),   updateAppointmentStatus);
