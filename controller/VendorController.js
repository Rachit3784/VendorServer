import { Vendor }  from '../models/VendorSchema.js';
import { User }    from '../models/UserSchema.js';
import { Appointment } from '../models/appointments.js';
import { cloudinary }  from '../config/cloudinary.js';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const SLOT_INTERVAL = 30; // minutes

/** Generate all 30-min slots between startHH:MM and endHH:MM */
export const generateSlots = (start = '09:00', end = '18:00') => {
  const slots = [];
  let [h, m] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const endTotal = eh * 60 + em;
  while (h * 60 + m < endTotal) {
    slots.push(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`);
    m += SLOT_INTERVAL;
    if (m >= 60) { m -= 60; h++; }
  }
  return slots;
};

// ─── GET /vendors?page=1&limit=10&search= ────────────────────────────────────
export const getAllVendors = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    // Build DB filter
    let dbFilter = {};
    if (search) {
      // Find User IDs that match the search term
      const matchingUsers = await User.find({
        fullname: { $regex: search, $options: 'i' }
      }).select('_id');
      const userIds = matchingUsers.map(u => u._id);

      dbFilter = {
        $or: [
          { vendorId: { $in: userIds } },
          { workTitle: { $regex: search, $options: 'i' } }
        ]
      };
    }

    const vendorDocs = await Vendor.find(dbFilter)
      .populate('vendorId', 'fullname profileImage role')
      .skip(skip)
      .limit(Number(limit))
      .lean();

    const total = await Vendor.countDocuments(dbFilter);
    return res.status(200).json({ success: true, total, vendors: vendorDocs });
  } catch (err) {
    console.error('getAllVendors:', err);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── GET /vendors/:id ────────────────────────────────────────────────────────
export const getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id)
      .populate('vendorId', 'fullname profileImage mobileNumber')
      .populate('ratings.userId', 'fullname profileImage')
      .lean();

    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found.' });
    return res.status(200).json({ success: true, vendor });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── GET /vendors/by-user/:userId ────────────────────────────────────────────
export const getVendorByUserId = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ vendorId: req.params.userId })
      .populate('vendorId', 'fullname profileImage mobileNumber')
      .lean();
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor profile not found.' });
    return res.status(200).json({ success: true, vendor });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── GET /vendors/:id/available-slots?date=YYYY-MM-DD ────────────────────────
export const getAvailableSlots = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ success: false, message: 'date query param required.' });

    // Try finding by Vendor Document ID first, then by Vendor's User ID
    let vendor = await Vendor.findById(req.params.id).lean();
    if (!vendor) {
      vendor = await Vendor.findOne({ vendorId: req.params.id }).lean();
    }
    
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found.' });

    // Get the day name from date
    const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
    const timing  = vendor.timings.find(t => t.day === dayName && t.open);
    if (!timing) return res.status(200).json({ success: true, slots: [], message: 'Vendor is closed on this day.' });

    // Find already-confirmed appointments for this vendor on this date
    const confirmed = await Appointment.find({
      vendorId: vendor.vendorId,
      appointmentDate: date,
      status: 'confirmed',
    }).select('appointmentTime').lean();

    const bookedSlots = confirmed.map(a => a.appointmentTime);
    const freeSlots   = timing.slots.filter(s => !bookedSlots.includes(s));

    return res.status(200).json({ success: true, slots: freeSlots, bookedSlots });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── PUT /vendors/profile ────────────────────────────────────────────────────
export const updateVendorProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    let vendor = await Vendor.findOne({ vendorId: userId });
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor profile not found.' });

    const { workTitle, vendorDescription, vendorLocation, vendorContact, timings } = req.body;

    if (workTitle !== undefined)        vendor.workTitle           = workTitle;
    if (vendorDescription !== undefined) vendor.vendorDescription  = vendorDescription;
    if (vendorLocation !== undefined)   vendor.vendorLocation      = vendorLocation;
    if (vendorContact !== undefined)    vendor.vendorContact       = vendorContact;
    if (timings !== undefined)          vendor.timings             = timings;

    await vendor.save();

    // Also update User profileImage if included
    if (req.body.profileImageUpdate && req.user.role === 'vendor') {
      // handled separately by uploadProfile route
    }

    return res.status(200).json({ success: true, message: 'Vendor profile updated.', vendor });
  } catch (err) {
    console.error('updateVendorProfile:', err);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── POST /vendors/images ─────────────────────────────────────────────────────
export const addVendorImages = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ vendorId: req.user._id });
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor profile not found.' });

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No images uploaded.' });
    }

    const urls = req.files.map(f => f.path);
    vendor.images.push(...urls);
    if (vendor.images.length > 4) vendor.images = vendor.images.slice(-4); // keep latest 4
    await vendor.save();

    return res.status(200).json({ success: true, message: 'Images added.', images: vendor.images });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── DELETE /vendors/images ───────────────────────────────────────────────────
export const removeVendorImage = async (req, res) => {
  try {
    const { imageUrl } = req.body;
    const vendor = await Vendor.findOne({ vendorId: req.user._id });
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found.' });

    vendor.images = vendor.images.filter(img => img !== imageUrl);
    await vendor.save();

    // Delete from Cloudinary
    const publicId = imageUrl.split('/').slice(-2).join('/').split('.')[0];
    await cloudinary.uploader.destroy(publicId).catch(() => {});

    return res.status(200).json({ success: true, message: 'Image removed.', images: vendor.images });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── GET /vendors/dashboard ───────────────────────────────────────────────────
export const getVendorDashboard = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ vendorId: req.user._id }).lean();
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor profile not found.' });

    const [total, pending, confirmed, cancelled] = await Promise.all([
      Appointment.countDocuments({ vendorId: req.user._id }),
      Appointment.countDocuments({ vendorId: req.user._id, status: 'pending' }),
      Appointment.countDocuments({ vendorId: req.user._id, status: 'confirmed' }),
      Appointment.countDocuments({ vendorId: req.user._id, status: 'cancelled' }),
    ]);

    return res.status(200).json({
      success: true,
      stats: { total, pending, confirmed, cancelled },
      vendor,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── POST /vendors/rate/:vendorId ─────────────────────────────────────────────
export const rateVendor = async (req, res) => {
  try {
    const { stars, review } = req.body;
    const vendor = await Vendor.findById(req.params.vendorId);
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found.' });

    // Remove old rating by this user if exists
    vendor.ratings = vendor.ratings.filter(r => r.userId.toString() !== req.user._id.toString());
    vendor.ratings.push({ userId: req.user._id, stars: Number(stars), review: review || '' });
    vendor.recalcRating();
    await vendor.save();

    return res.status(200).json({ success: true, message: 'Rating submitted.', avgRating: vendor.avgRating });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};
