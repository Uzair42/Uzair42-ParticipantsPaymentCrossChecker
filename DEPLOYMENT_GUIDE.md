# Event Payment Verification System - Deployment & Setup Guide

This comprehensive guide covers setting up and deploying the event payment verification system to production.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [MongoDB Configuration](#mongodb-configuration)
4. [Cloudinary Setup](#cloudinary-setup)
5. [Email Service Configuration](#email-service-configuration)
6. [Local Development](#local-development)
7. [Deployment Options](#deployment-options)
8. [Production Checklist](#production-checklist)

---

## Prerequisites

Before starting, ensure you have:

- Node.js 18+ and pnpm installed
- MongoDB Atlas account (or self-hosted MongoDB)
- Cloudinary account (free tier available)
- Email service account (SendGrid, Mailgun, or SMTP credentials)
- Git installed

---

## Environment Setup

### 1. Clone and Install Dependencies

```bash
cd /home/ubuntu/event_payment_verification
pnpm install
```

### 2. Create Environment Variables

Create a `.env.local` file in the project root with the following variables:

```env
# Database
DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/event_payment_verification

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email Service (SendGrid example)
SENDGRID_API_KEY=your_sendgrid_key
ADMIN_EMAIL=admin@yourevent.com

# Frontend
FRONTEND_URL=http://localhost:3000
VITE_APP_TITLE=Event Payment Verification
VITE_APP_LOGO=https://your-logo-url.com/logo.png

# Auth (Manus OAuth - auto-configured)
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://manus.im/oauth

# JWT
JWT_SECRET=your-secure-random-string-here
```

---

## MongoDB Configuration

### Option 1: MongoDB Atlas (Recommended for Production)

1. **Create MongoDB Atlas Account**
   - Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Sign up for a free account
   - Create a new project

2. **Create a Cluster**
   - Click "Create a Database"
   - Select "Shared" (free tier)
   - Choose your region (preferably close to your deployment region)
   - Click "Create Cluster"

3. **Configure Network Access**
   - Go to "Network Access" in the left sidebar
   - Click "Add IP Address"
   - Select "Allow Access from Anywhere" (or specify your IP)
   - Click "Confirm"

4. **Create Database User**
   - Go to "Database Access"
   - Click "Add New Database User"
   - Set username and password
   - Click "Create Database User"

5. **Get Connection String**
   - Click "Connect" on your cluster
   - Select "Connect your application"
   - Copy the connection string
   - Replace `<username>`, `<password>`, and `<database_name>` with your values
   - Use this as your `DATABASE_URL`

### Option 2: Self-Hosted MongoDB

```bash
# Install MongoDB (Ubuntu/Debian)
sudo apt-get install -y mongodb

# Start MongoDB service
sudo systemctl start mongodb

# Connection string for local MongoDB
DATABASE_URL=mongodb://localhost:27017/event_payment_verification
```

### Verify MongoDB Connection

```bash
# Test connection
pnpm run db:push
```

---

## Cloudinary Setup

### 1. Create Cloudinary Account

1. Go to [Cloudinary](https://cloudinary.com/)
2. Sign up for a free account
3. Verify your email

### 2. Get API Credentials

1. Go to your Cloudinary Dashboard
2. Copy your **Cloud Name**, **API Key**, and **API Secret**
3. Add these to your `.env.local`:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 3. Configure Upload Settings (Optional)

In Cloudinary Dashboard:

1. Go to Settings → Upload
2. Set "Unsigned Requests" to enabled (for frontend uploads)
3. Configure "Allowed file types" to include JPEG, PNG, WebP
4. Set "Max file size" to 5MB

### Test Cloudinary Integration

```bash
# The app will automatically test Cloudinary on startup
# Check the server logs for confirmation
```

---

## Email Service Configuration

### Option 1: SendGrid (Recommended)

1. **Create SendGrid Account**
   - Go to [SendGrid](https://sendgrid.com/)
   - Sign up for free account
   - Verify your email

2. **Create API Key**
   - Go to Settings → API Keys
   - Click "Create API Key"
   - Select "Full Access"
   - Copy the key and add to `.env.local`:

```env
SENDGRID_API_KEY=SG.your_api_key_here
ADMIN_EMAIL=admin@yourevent.com
```

3. **Verify Sender Email**
   - Go to Settings → Sender Authentication
   - Verify your sender email address
   - Use this email in the app

### Option 2: Gmail SMTP

```env
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password
ADMIN_EMAIL=admin@yourevent.com
```

**Note:** Use [App Passwords](https://support.google.com/accounts/answer/185833) instead of your regular password.

### Option 3: Custom SMTP

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASSWORD=your-password
ADMIN_EMAIL=admin@yourevent.com
```

### Test Email Service

The system will automatically test email sending when an admin approves/rejects a payment. Check server logs for confirmation.

---

## Local Development

### 1. Start Development Server

```bash
# Terminal 1: Start backend
pnpm dev

# Terminal 2: In another terminal, the frontend is served via Vite
# The dev server runs on http://localhost:3000
```

### 2. Access the Application

- **Landing Page:** http://localhost:3000
- **Registration:** http://localhost:3000/register
- **Participant Dashboard:** http://localhost:3000/dashboard (after login)
- **Admin Dashboard:** http://localhost:3000/admin (admin users only)

### 3. Create Test Admin User

```bash
# Connect to MongoDB
mongosh "mongodb+srv://username:password@cluster.mongodb.net/event_payment_verification"

# Create an admin user
db.users.insertOne({
  openId: "test-admin-id",
  name: "Admin User",
  email: "admin@test.com",
  role: "admin",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date()
})
```

---

## Deployment Options

### Option 1: Vercel (Recommended for Simplicity)

**Advantages:** Free tier, automatic deployments, built-in analytics

**Limitations:** Serverless functions have 10-second timeout, file system is ephemeral

**Steps:**

1. **Push Code to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/event-payment-verification.git
   git push -u origin main
   ```

2. **Connect to Vercel**
   - Go to [Vercel](https://vercel.com/)
   - Click "New Project"
   - Import your GitHub repository
   - Select the project

3. **Configure Environment Variables**
   - Go to Settings → Environment Variables
   - Add all variables from `.env.local`
   - **Important:** Do NOT commit `.env.local` to Git

4. **Deploy**
   - Click "Deploy"
   - Wait for deployment to complete
   - Your app is now live!

**Note on File Storage:** Vercel's file system is ephemeral. All files must be stored in Cloudinary (which we do). Screenshots are automatically uploaded to Cloudinary, so this is not an issue.

### Option 2: Railway

**Advantages:** Better for full-stack apps, persistent storage, generous free tier

**Steps:**

1. **Connect GitHub**
   - Go to [Railway](https://railway.app/)
   - Click "New Project"
   - Select "Deploy from GitHub"
   - Authorize and select your repository

2. **Add MongoDB Plugin**
   - Click "Add Service"
   - Select "MongoDB"
   - Railway will automatically set `DATABASE_URL`

3. **Configure Environment Variables**
   - Go to Variables
   - Add remaining environment variables (Cloudinary, SendGrid, etc.)

4. **Deploy**
   - Railway automatically deploys on push to main
   - Your app is live!

### Option 3: Self-Hosted (DigitalOcean, AWS, etc.)

**Steps:**

1. **Create Server**
   - Create a Linux server (Ubuntu 22.04 recommended)
   - SSH into your server

2. **Install Dependencies**
   ```bash
   sudo apt-get update
   sudo apt-get install -y nodejs npm git mongodb
   sudo npm install -g pnpm
   ```

3. **Clone and Setup**
   ```bash
   git clone https://github.com/yourusername/event-payment-verification.git
   cd event-payment-verification
   pnpm install
   ```

4. **Create `.env` File**
   ```bash
   nano .env
   # Paste all environment variables
   ```

5. **Build and Start**
   ```bash
   pnpm build
   pnpm start
   ```

6. **Setup Reverse Proxy (Nginx)**
   ```bash
   sudo apt-get install -y nginx
   sudo nano /etc/nginx/sites-available/default
   ```

   Add:
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

   Then:
   ```bash
   sudo systemctl restart nginx
   ```

7. **Setup SSL (Let's Encrypt)**
   ```bash
   sudo apt-get install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d yourdomain.com
   ```

---

## Production Checklist

Before going live, ensure:

- [ ] All environment variables are set in production
- [ ] MongoDB backup is configured
- [ ] Cloudinary account is verified and configured
- [ ] Email service is tested and working
- [ ] SSL certificate is installed
- [ ] Admin users are created
- [ ] Payment methods are configured in the system
- [ ] Semester and shift options are verified
- [ ] Landing page is customized with your event details
- [ ] Terms and conditions are added
- [ ] Privacy policy is available
- [ ] Contact information is displayed
- [ ] Error logging is configured
- [ ] Monitoring and alerts are set up
- [ ] Database backups are automated
- [ ] Rate limiting is enabled
- [ ] CORS is properly configured

---

## Troubleshooting

### MongoDB Connection Issues

```bash
# Test connection
mongosh "your_connection_string"

# Check connection string format
# Should be: mongodb+srv://username:password@cluster.mongodb.net/database_name
```

### Cloudinary Upload Fails

- Verify API credentials
- Check file size (max 5MB)
- Ensure file format is JPEG, PNG, or WebP
- Check Cloudinary upload settings

### Email Not Sending

- Verify SendGrid API key
- Check sender email is verified
- Ensure recipient email is valid
- Check email service logs

### Deployment Fails

- Check Node.js version (18+)
- Verify all environment variables are set
- Check build logs for errors
- Ensure database is accessible from deployment region

---

## Support & Documentation

For more information:

- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- [Cloudinary API Documentation](https://cloudinary.com/documentation)
- [SendGrid Email API](https://docs.sendgrid.com/)
- [Vercel Deployment Guide](https://vercel.com/docs)
- [Railway Documentation](https://docs.railway.app/)

---

## Security Best Practices

1. **Never commit `.env` files** to Git
2. **Use strong passwords** for all services
3. **Enable 2FA** on all accounts
4. **Rotate API keys** regularly
5. **Use HTTPS** in production
6. **Validate all inputs** on both frontend and backend
7. **Implement rate limiting** on payment endpoints
8. **Monitor logs** for suspicious activity
9. **Backup database** regularly
10. **Keep dependencies** updated

---

## Performance Optimization

1. **Enable Cloudinary CDN** for image delivery
2. **Use database indexes** on frequently queried fields
3. **Implement caching** for payment status
4. **Optimize images** before upload
5. **Use compression** for API responses
6. **Monitor query performance** in MongoDB

---

## Next Steps

1. Set up all services (MongoDB, Cloudinary, Email)
2. Test locally with sample data
3. Deploy to staging environment
4. Run end-to-end tests
5. Deploy to production
6. Monitor and optimize

Good luck with your event!
