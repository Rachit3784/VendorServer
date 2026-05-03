# Vintage Vendors API - Professional Backend 🛡️

This is the core API server for the **Vintage Vendors** ecosystem. It manages authentication, complex appointment lifecycles, professional profiles, and real-time data synchronization.

## ⚙️ Core Capabilities
- **Role-Based Auth**: Secure JWT-based authentication with separate 'Customer' and 'Vendor' roles.
- **Appointment Lifecycle**: Sophisticated status management (Pending → Confirmed/Cancelled/Rescheduled).
- **Vendor Optimization**: 
  - Dynamic slot generation (30-min intervals).
  - Multi-image gallery management via Cloudinary.
  - Automatic average rating recalculation.
- **Search Optimization**: Regex-based search across titles and professional names.
- **Real-time Stats**: Dashboard aggregation for vendor performance tracking.

## 🛠️ Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Media Hosting**: Cloudinary
- **Security**: JWT, Bcrypt, CORS
- **Environment**: Dotenv

## 🚀 Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Setup Environment Variables**
   Create a `.env` file with the following:
   ```env
   PORT=9089
   MONGO_URI=your_mongodb_uri
   JWT_SECRET=your_secret_key
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   ```
3. **Run the server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## 📍 API Endpoints

### Auth
- `POST /auth/register` - Create user
- `POST /auth/login` - Authenticate

### Vendors
- `GET /vendors` - Search/List vendors
- `GET /vendors/:id` - Detailed profile
- `PUT /vendors/me/profile` - Update business details
- `POST /vendors/:id/rate` - Submit customer feedback

### Appointments
- `POST /appointments` - Create booking
- `PATCH /appointments/:id/status` - Update status (Vendor)
- `GET /appointments/me` - Fetch role-based history

---
Deployed on Render: [Live API](https://vendorserver-q4pn.onrender.com)
