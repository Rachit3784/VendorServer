import { Appointment }  from '../models/appointments.js';
import { Vendor }       from '../models/VendorSchema.js';
import { Notification } from '../models/NotificationSchema.js';

// ─── Helper: create notification ─────────────────────────────────────────────
const notify = async (userId, title, body, type, appointmentId) => {
  await Notification.create({ userId, title, body, type, appointmentId }).catch(() => {});
};

// ─── POST /appointments ───────────────────────────────────────────────────────
export const bookAppointment = async (req, res) => {
  try {
    const { vendorId, appointmentDate, appointmentTime, reason, userLocation } = req.body;

    if (!vendorId || !appointmentDate || !appointmentTime) {
      return res.status(400).json({ success: false, message: 'vendorId, date and time are required.' });
    }

    // Prevent same user booking same slot twice
    const dupCheck = await Appointment.findOne({
      customerId:      req.user._id,
      vendorId,
      appointmentDate,
      appointmentTime,
      status:          { $in: ['pending', 'confirmed'] },
    });
    if (dupCheck) {
      return res.status(409).json({ success: false, message: 'You already have an appointment for this slot.' });
    }

    const appointment = await Appointment.create({
      customerId:      req.user._id,
      vendorId,
      appointmentDate,
      appointmentTime,
      reason:          reason || '',
      userLocation:    userLocation || {},
      status:          'pending',
    });

    // Notify vendor of new booking request
    const vendorUser = await Vendor.findOne({ vendorId }).populate('vendorId', '_id');
    if (vendorUser?.vendorId?._id) {
      await notify(
        vendorUser.vendorId._id,
        'New Appointment Request',
        `You have a new appointment request for ${appointmentDate} at ${appointmentTime}.`,
        'new_booking_request',
        appointment._id,
      );
    }

    // Notify user – booking created
    await notify(
      req.user._id,
      'Appointment Booked',
      `Your appointment on ${appointmentDate} at ${appointmentTime} is pending vendor approval.`,
      'booking_created',
      appointment._id,
    );

    return res.status(201).json({ success: true, message: 'Appointment booked. Pending vendor approval.', appointment });
  } catch (err) {
    console.error('bookAppointment:', err);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── GET /appointments/user ────────────────────────────────────────────────────
export const getUserAppointments = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { customerId: req.user._id };
    if (status) filter.status = status;

    const appointments = await Appointment.find(filter)
      .populate('vendorId', 'fullname profileImage')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, appointments });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── GET /appointments/vendor ──────────────────────────────────────────────────
export const getVendorAppointments = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { vendorId: req.user._id };
    if (status) filter.status = status;

    const appointments = await Appointment.find(filter)
      .populate('customerId', 'fullname profileImage mobileNumber')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, appointments });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── PATCH /appointments/:id/status ───────────────────────────────────────────
// Vendor accepts or cancels an appointment.
// When vendor CONFIRMS one slot → auto-cancel all other PENDING for same date+time.
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { status, vendorNote } = req.body; // status: 'confirmed' | 'cancelled'
    const { id } = req.params;

    if (!['confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be 'confirmed' or 'cancelled'." });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });

    // Ensure vendor owns this appointment
    if (appointment.vendorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    appointment.status     = status;
    appointment.vendorNote = vendorNote || '';
    await appointment.save();

    // Notify the customer
    const notifType = status === 'confirmed' ? 'booking_confirmed' : 'booking_cancelled';
    const notifMsg  = status === 'confirmed'
      ? `Your appointment on ${appointment.appointmentDate} at ${appointment.appointmentTime} has been confirmed! 🎉`
      : `Your appointment on ${appointment.appointmentDate} at ${appointment.appointmentTime} was cancelled by the vendor.`;

    await notify(appointment.customerId, status === 'confirmed' ? '✅ Appointment Confirmed' : '❌ Appointment Cancelled', notifMsg, notifType, appointment._id);

    // ── If CONFIRMED: auto-cancel all other PENDING appointments for same slot
    if (status === 'confirmed') {
      const others = await Appointment.find({
        vendorId:        appointment.vendorId,
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        status:          'pending',
        _id:             { $ne: appointment._id },
      });

      for (const other of others) {
        other.status     = 'cancelled';
        other.vendorNote = 'Another appointment was confirmed for this slot.';
        await other.save();

        await notify(
          other.customerId,
          '❌ Appointment Cancelled',
          `Your appointment on ${other.appointmentDate} at ${other.appointmentTime} was automatically cancelled as another user was confirmed for this slot.`,
          'booking_cancelled',
          other._id,
        );
      }

      // Update vendor stats
      await Vendor.findOneAndUpdate(
        { vendorId: req.user._id },
        { $inc: { totalAcceptedAppointments: 1, pendingAppointments: -1 - others.length } },
      );
    } else {
      // Cancelled by vendor
      await Vendor.findOneAndUpdate(
        { vendorId: req.user._id },
        { $inc: { totalRejectedAppointments: 1, pendingAppointments: -1 } },
      );
    }

    return res.status(200).json({ success: true, message: `Appointment ${status}.`, appointment });
  } catch (err) {
    console.error('updateAppointmentStatus:', err);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── PATCH /appointments/:id/cancel-by-user ──────────────────────────────────
export const cancelAppointmentByUser = async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = await Appointment.findById(id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });

    // Only the customer who booked it can cancel it
    if (appointment.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Appointment is already cancelled.' });
    }

    appointment.status = 'cancelled';
    appointment.vendorNote = 'Cancelled by customer';
    await appointment.save();

    // Notify vendor
    const vendorUser = await Vendor.findOne({ vendorId: appointment.vendorId }).populate('vendorId', '_id');
    if (vendorUser?.vendorId?._id) {
      await notify(
        vendorUser.vendorId._id,
        '❌ Appointment Cancelled',
        `A customer has cancelled their appointment for ${appointment.appointmentDate} at ${appointment.appointmentTime}.`,
        'booking_cancelled',
        appointment._id,
      );
    }

    return res.status(200).json({ success: true, message: 'Appointment cancelled successfully.', appointment });
  } catch (err) {
    console.error('cancelAppointmentByUser:', err);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── PATCH /appointments/:id/reschedule ───────────────────────────────────────
export const rescheduleAppointment = async (req, res) => {
  try {
    const { appointmentDate, appointmentTime } = req.body;
    const { id } = req.params;

    if (!appointmentDate || !appointmentTime) {
      return res.status(400).json({ success: false, message: 'New date and time required.' });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });

    // Only the customer can reschedule their own appointment
    if (appointment.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    if (!['pending', 'confirmed'].includes(appointment.status)) {
      return res.status(400).json({ success: false, message: 'Cannot reschedule a cancelled appointment.' });
    }

    appointment.rescheduledAt    = new Date();
    appointment.appointmentDate  = appointmentDate;
    appointment.appointmentTime  = appointmentTime;
    appointment.status           = 'pending'; // needs re-approval
    await appointment.save();

    // Notify vendor
    const vendorUser = await Vendor.findOne({ vendorId: appointment.vendorId }).populate('vendorId', '_id');
    if (vendorUser?.vendorId?._id) {
      await notify(
        vendorUser.vendorId._id,
        '🔄 Appointment Rescheduled',
        `A customer rescheduled their appointment to ${appointmentDate} at ${appointmentTime}.`,
        'booking_rescheduled',
        appointment._id,
      );
    }

    await notify(
      req.user._id,
      '🔄 Appointment Rescheduled',
      `Your appointment has been rescheduled to ${appointmentDate} at ${appointmentTime}. Pending vendor approval.`,
      'booking_rescheduled',
      appointment._id,
    );

    return res.status(200).json({ success: true, message: 'Appointment rescheduled.', appointment });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};
