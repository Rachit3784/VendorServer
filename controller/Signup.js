import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User }   from '../models/UserSchema.js';
import { Vendor } from '../models/VendorSchema.js';
import { JWT_SECRET, JWT_EXPIRES_IN } from '../config/Env_Variable.js';

// ─── Helper: sign JWT ────────────────────────────────────────────────────────
const signToken = (id) => jwt.sign({ id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

const sendToken = (res, user, statusCode, message) => {
  const token = signToken(user._id);
  const cookieOptions = {
    expires:  new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
  };
  res.cookie('token', token, cookieOptions);

  // Remove password from output
  const userData = user.toObject();
  delete userData.password;

  return res.status(statusCode).json({ success: true, message, token, user: userData });
};

// ─── POST /auth/signup ───────────────────────────────────────────────────────
export const Signup = async (req, res) => {
  try {
    const { mobileNumber, fullname, userName, role, password } = req.body;

    if (!mobileNumber || !fullname || !userName || !role || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    // Normalise role to lowercase
    const normRole = role.toLowerCase();
    if (!['vendor', 'customer'].includes(normRole)) {
      return res.status(400).json({ success: false, message: "Role must be 'vendor' or 'customer'." });
    }

    const existing = await User.findOne({ $or: [{ mobileNumber }, { userName }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Mobile number or username already exists.' });
    }

    // ✅ FIX: hash before save
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({ mobileNumber, fullname, userName, role: normRole, password: hashedPassword });

    // If vendor, auto-create empty Vendor profile
    if (normRole === 'vendor') {
      await Vendor.create({ vendorId: newUser._id });
    }

    return sendToken(res, newUser, 201, 'Account created successfully.');
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── POST /auth/login ────────────────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { mobileNumber, password } = req.body;

    if (!mobileNumber || !password) {
      return res.status(400).json({ success: false, message: 'Mobile number and password are required.' });
    }

    const user = await User.findOne({ mobileNumber });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this mobile number.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect password.' });
    }

    return sendToken(res, user, 200, 'Login successful.');
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── GET /auth/me ─────────────────────────────────────────────────────────────
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// ─── POST /auth/logout ────────────────────────────────────────────────────────
export const logout = (req, res) => {
  res.cookie('token', '', { expires: new Date(0), httpOnly: true });
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
};