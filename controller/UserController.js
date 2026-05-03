import { User }   from '../models/UserSchema.js';
import { Vendor } from '../models/VendorSchema.js';
import { cloudinary } from '../config/cloudinary.js';

// ─── GET /users/profile ──────────────────────────────────────────────────────
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    return res.status(200).json({ success: true, user });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── PUT /users/profile ──────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const { fullname, bio, location } = req.body;
    const update = {};

    if (fullname)  update.fullname = fullname;
    if (bio !== undefined) update.bio = bio;
    if (location) {
      const { street, city, state, country, pinCode } = location;
      update.location = { street, city, state, country, pinCode };
    }

    // Profile image via Cloudinary (file already uploaded by multer middleware)
    if (req.file) {
      // Delete old image if exists
      const currentUser = await User.findById(req.user._id);
      if (currentUser.profileImage) {
        const publicId = currentUser.profileImage.split('/').pop().split('.')[0];
        await cloudinary.uploader.destroy(`vendor_app/profiles/${publicId}`).catch(() => {});
      }
      update.profileImage = req.file.path; // Cloudinary URL
    }

    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true, runValidators: true }).select('-password');
    return res.status(200).json({ success: true, message: 'Profile updated.', user });
  } catch (err) {
    console.error('updateProfile error:', err);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};
