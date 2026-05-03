import mongoose from 'mongoose';

// Individual rating sub-doc
const ratingSchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  stars:   { type: Number, min: 1, max: 5, required: true },
  review:  { type: String, default: '' },
}, { timestamps: true });

// Timing sub-doc: one day's slots
const timingSchema = new mongoose.Schema({
  day:   {
    type: String,
    enum: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
    required: true,
  },
  // Fixed 30-min slots vendor offers e.g. ["09:00","09:30","10:00"]
  slots: { type: [String], default: [] },
  open:  { type: Boolean, default: true },
}, { _id: false });

const locationSchema = new mongoose.Schema({
  street:  { type: String, default: '' },
  city:    { type: String, default: '' },
  state:   { type: String, default: '' },
  country: { type: String, default: '' },
  pinCode: { type: String, default: '' },
}, { _id: false });

const vendorSchema = new mongoose.Schema({
  vendorId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  workTitle:   { type: String, default: '' },        // e.g. "Hair Stylist", "Plumber"
  vendorDescription: { type: String, default: '' },
  vendorLocation:    { type: locationSchema, default: () => ({}) },
  vendorContact:     { type: [String], default: [] },
  // Cloudinary URLs (up to 4 office images)
  images:            { type: [String], default: [] },
  timings:           { type: [timingSchema], default: [] },
  ratings:           { type: [ratingSchema], default: [] },
  avgRating:         { type: Number, default: 0 },
  totalAcceptedAppointments: { type: Number, default: 0 },
  totalRejectedAppointments: { type: Number, default: 0 },
  pendingAppointments:       { type: Number, default: 0 },
}, { timestamps: true });

// Recalculate avg rating on save
vendorSchema.methods.recalcRating = function () {
  if (!this.ratings.length) { this.avgRating = 0; return; }
  const sum = this.ratings.reduce((acc, r) => acc + r.stars, 0);
  this.avgRating = parseFloat((sum / this.ratings.length).toFixed(1));
};

export const Vendor = mongoose.model('Vendor', vendorSchema);
