# Quick Start Guide - Event Payment Verification System

Get your event payment verification system up and running in 15 minutes!

## Step 1: Prerequisites (5 minutes)

Before starting, ensure you have:

- **Node.js 18+** - [Download](https://nodejs.org/)
- **pnpm** - Install with `npm install -g pnpm`
- **MongoDB Account** - [Create free account](https://www.mongodb.com/cloud/atlas)
- **Cloudinary Account** - [Create free account](https://cloudinary.com/)
- **Email Service** - SendGrid (free tier available) or Gmail SMTP

## Step 2: Get Your Credentials (5 minutes)

### MongoDB Connection String

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster (free tier)
3. Create a database user
4. Click "Connect" → "Connect your application"
5. Copy the connection string
6. Replace `<username>`, `<password>`, and `<database_name>`

Example: `mongodb+srv://user:pass@cluster.mongodb.net/event_payment_verification`

### Cloudinary Credentials

1. Go to [Cloudinary Dashboard](https://cloudinary.com/console)
2. Copy your **Cloud Name**
3. Go to Settings → API Keys
4. Copy **API Key** and **API Secret**

### SendGrid API Key (Recommended)

1. Go to [SendGrid](https://sendgrid.com/)
2. Create free account
3. Go to Settings → API Keys
4. Create new API Key with Full Access
5. Copy the key

## Step 3: Setup Environment (2 minutes)

1. Navigate to project directory:
   ```bash
   cd /home/ubuntu/event_payment_verification
   ```

2. Create `.env.local` file:
   ```bash
   nano .env.local
   ```

3. Paste this template and fill in your credentials:
   ```env
   # MongoDB
   DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/event_payment_verification

   # Cloudinary
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret

   # Email Service
   SENDGRID_API_KEY=SG.your_key_here
   ADMIN_EMAIL=admin@yourevent.com

   # Frontend
   FRONTEND_URL=http://localhost:3000
   VITE_APP_TITLE=Event Payment Verification
   ```

4. Save file (Ctrl+O, Enter, Ctrl+X if using nano)

## Step 4: Install & Run (3 minutes)

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Start development server:
   ```bash
   pnpm dev
   ```

3. Wait for message: "Server running on http://localhost:3000/"

## Step 5: Access Your Application

Open your browser and visit:

- **Landing Page**: http://localhost:3000
- **Register**: http://localhost:3000/register
- **Admin Dashboard**: http://localhost:3000/admin (admin users only)

## Testing the System

### Create a Test Participant

1. Click "Get Started" on landing page
2. Fill in registration form:
   - Name: Test User
   - Email: test@example.com
   - Phone: 03001234567
   - Roll Number: 2024-001
   - Semester: 2
   - Shift: Morning
3. Click "Complete Registration"

### Submit a Test Payment

1. Go to "Submit Payment"
2. Upload a test screenshot (any image file)
3. Enter:
   - Account Name: Test Account
   - Account Number: 1234567890
   - Payment Method: JazzCash
4. Click "Submit Payment"

### Verify as Admin

1. Go to Admin Dashboard (/admin)
2. View the payment submission
3. Click "View" to see details
4. Click "Approve" or "Reject"

## Common Issues & Solutions

### "Cannot connect to MongoDB"
- Verify connection string is correct
- Check MongoDB Atlas IP whitelist (allow all IPs for development)
- Ensure database user password is correct

### "Cloudinary upload fails"
- Verify API credentials are correct
- Check file size (max 5MB)
- Ensure file is JPEG, PNG, or WebP

### "Port 3000 already in use"
- Kill existing process: `lsof -ti:3000 | xargs kill -9`
- Or use different port: `PORT=3001 pnpm dev`

### "Email not sending"
- Verify SendGrid API key
- Check sender email is verified in SendGrid
- Ensure ADMIN_EMAIL is set

## Next Steps

1. **Customize for Your Event**
   - Edit `client/src/pages/Home.tsx` to add your event details
   - Update `VITE_APP_TITLE` in `.env.local`
   - Add your logo URL

2. **Create Admin Users**
   - Contact support to promote users to admin role
   - Or manually update MongoDB:
     ```javascript
     db.users.updateOne(
       { email: "admin@yourevent.com" },
       { $set: { role: "admin" } }
     )
     ```

3. **Deploy to Production**
   - See `DEPLOYMENT_GUIDE.md` for detailed instructions
   - Recommended: Vercel (easiest) or Railway

4. **Configure Payment Account**
   - Add your Allied Bank account details to system
   - Update payment instructions on registration page

## File Storage

All transaction screenshots are automatically stored in Cloudinary. No local file system is used, so deployment to Vercel or other serverless platforms is safe.

## Database Backup

For production, enable MongoDB Atlas automatic backups:

1. Go to MongoDB Atlas → Your Cluster
2. Click "Backup" tab
3. Enable "Continuous Backups"

## Support & Documentation

- **Full Setup Guide**: See `DEPLOYMENT_GUIDE.md`
- **Architecture Details**: See `ARCHITECTURE.md`
- **API Documentation**: See `README.md` → API Endpoints section

## Production Deployment

When ready to deploy:

1. Follow `DEPLOYMENT_GUIDE.md` for detailed instructions
2. Choose platform: Vercel (easiest), Railway, or self-hosted
3. Set environment variables in production
4. Test all workflows before going live

---

**Congratulations! Your event payment verification system is ready! 🎉**

For more help, refer to the full documentation in README.md and DEPLOYMENT_GUIDE.md
