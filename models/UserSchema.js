import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  street:  { type: String, default: '' },
  city:    { type: String, default: '' },
  state:   { type: String, default: '' },
  country: { type: String, default: '' },
  pinCode: { type: String, default: '' },
}, { _id: false });

const userSchema = new mongoose.Schema({
  fullname:     { type: String, required: true },
  userName:     { type: String, unique: true, required: true },
  mobileNumber: { type: String, unique: true, required: true },
  role:         { type: String, enum: ['vendor', 'customer'], required: true },
  password:     { type: String, required: true },
  profileImage: { type: String, default: '' },   // Cloudinary URL
  bio:          { type: String, default: '' },
  location:     { type: locationSchema, default: () => ({}) },
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
