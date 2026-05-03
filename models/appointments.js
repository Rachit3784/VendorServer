import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  street:  { type: String, default: '' },
  city:    { type: String, default: '' },
  state:   { type: String, default: '' },
  country: { type: String, default: '' },
  pinCode: { type: String, default: '' },
}, { _id: false });

const appointmentSchema = new mongoose.Schema({
  customerId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User',   required: true },
  vendorId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User',   required: true },
  appointmentDate:  { type: String, required: true },   // "YYYY-MM-DD"
  appointmentTime:  { type: String, required: true },   // "HH:MM"
  reason:           { type: String, default: '' },
  userLocation:     { type: locationSchema, default: () => ({}) },
  status: {
    type:    String,
    enum:    ['pending', 'confirmed', 'cancelled', 'rescheduled'],
    default: 'pending',
  },
  vendorNote:       { type: String, default: '' },      // vendor's rejection/acceptance note
  rescheduledAt:    { type: Date, default: null },
}, { timestamps: true });

export const Appointment = mongoose.model('Appointment', appointmentSchema);