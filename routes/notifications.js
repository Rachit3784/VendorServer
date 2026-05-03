import express from 'express';
import { protect } from '../middleware/auth.js';
import { getNotifications, markAllRead, markOneRead } from '../controller/NotificationController.js';

export const notificationRouter = express.Router();

notificationRouter.get('/',             protect, getNotifications);
notificationRouter.patch('/read-all',   protect, markAllRead);
notificationRouter.patch('/:id/read',   protect, markOneRead);
