import express from 'express';
import { protect } from '../middleware/auth.js';
import { getProfile, updateProfile } from '../controller/UserController.js';
import { uploadProfile } from '../config/cloudinary.js';

export const userRouter = express.Router();

userRouter.get('/profile',                     protect, getProfile);
userRouter.put('/profile', protect, uploadProfile.single('profileImage'), updateProfile);
