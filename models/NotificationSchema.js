import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:    { type: String, required: true },
  body:     { type: String, required: true },
  type: {
    type:  String,
    enum:  ['booking_created', 'booking_confirmed', 'booking_cancelled', 'booking_rescheduled', 'new_booking_request'],
    required: true,
  },
  // reference to the appointment
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

export const Notification = mongoose.model('Notification', notificationSchema);
