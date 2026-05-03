import express from 'express';
import { Signup, login, getMe, logout } from '../controller/Signup.js';
import { protect } from '../middleware/auth.js';

export const authRouter = express.Router();

authRouter.post('/signup', Signup);
authRouter.post('/login',  login);
authRouter.get('/me',      protect, getMe);
authRouter.post('/logout', protect, logout);
