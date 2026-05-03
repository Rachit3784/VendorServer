import express    from 'express';
import cors       from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB }          from './config/DbConfig.js';
import { authRouter }         from './routes/auth.js';
import { userRouter }         from './routes/users.js';
import { vendorRouter }       from './routes/vendors.js';
import { appointmentRouter }  from './routes/appointments.js';
import { notificationRouter } from './routes/notifications.js';

export const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: true,      // Allow all origins (React Native / Expo)
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ─── DB ───────────────────────────────────────────────────────────────────────
connectDB();

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/auth',          authRouter);
app.use('/users',         userRouter);
app.use('/vendors',       vendorRouter);
app.use('/appointments',  appointmentRouter);
app.use('/notifications', notificationRouter);

// Health check
app.get('/', (_req, res) => res.json({ status: 'Vendor App API running ✅' }));

// 404
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found.' }));