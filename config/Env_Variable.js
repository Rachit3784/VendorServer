import dotenv from 'dotenv';
dotenv.config();

export const PORT                  = process.env.PORT || 9089;
export const DB_URL                = process.env.DB_URL;
export const JWT_SECRET            = process.env.JWT_SECRET || 'vendorapp_jwt_secret_2024';
export const JWT_EXPIRES_IN        = process.env.JWT_EXPIRES_IN || '30d';
export const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
export const CLOUDINARY_API_KEY    = process.env.CLOUDINARY_API_KEY;
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;
