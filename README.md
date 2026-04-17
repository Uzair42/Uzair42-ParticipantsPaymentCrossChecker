# Event Payment Verification System

A premium, full-stack web application for secure event registration, payment verification, and digital invitation card generation. Built with modern technologies and designed for elegance and reliability.

## 🎯 Features

### Participant Features
- **Elegant Registration**: Collect participant details including name, email, phone, roll number, semester (2, 4, 6, 8, ADP), and shift (morning/evening)
- **Secure Authentication**: OAuth-based login with Manus authentication
- **Payment Submission**: Upload transaction screenshots from Pakistani banks (JazzCash, EasyPaisa, Allied Bank, and others)
- **Real-time Status Tracking**: Monitor payment verification status on personal dashboard
- **Digital Invitation Cards**: Download invitation cards as PDF or image with unique QR codes
- **Email Notifications**: Receive instant notifications when payment is approved or rejected

### Admin Features
- **Payment Verification Dashboard**: View all payment submissions with participant details
- **Manual Verification**: Review transaction screenshots and verify payments against bank records
- **Approve/Reject Workflow**: Accept or reject payments with optional rejection reasons
- **Admin Notifications**: Receive alerts when new payments are submitted
- **Multi-Admin Support**: Support for 3+ admins with role-based access control
- **Real-time Updates**: Participants see status changes instantly

### Technical Features
- **MongoDB Database**: Comprehensive data storage for all records
- **Cloudinary Integration**: Secure file storage for transaction screenshots
- **QR Code Generation**: Unique QR codes for each invitation card
- **Email Service**: Automated notifications via SendGrid or SMTP
- **Mobile Responsive**: Fully responsive design across all devices
- **Role-Based Access Control**: Separate dashboards for participants and admins
- **Secure File Handling**: 5MB file size limit, JPEG/PNG/WebP support

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and pnpm
- MongoDB Atlas account or self-hosted MongoDB
- Cloudinary account
- Email service credentials (SendGrid, Gmail, or SMTP)

### Installation

1. **Clone the repository**
   ```bash
   cd /home/ubuntu/event_payment_verification
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Configure environment variables**
   Create a `.env.local` file:
   ```env
   # Database
   DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/event_payment_verification

   # Cloudinary
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret

   # Email Service
   SENDGRID_API_KEY=your_sendgrid_key
   ADMIN_EMAIL=admin@yourevent.com

   # Frontend
   FRONTEND_URL=http://localhost:3000
   VITE_APP_TITLE=Event Payment Verification
   ```

4. **Start development server**
   ```bash
   pnpm dev
   ```

5. **Access the application**
   - Landing Page: http://localhost:3000
   - Registration: http://localhost:3000/register
   - Participant Dashboard: http://localhost:3000/dashboard
   - Admin Dashboard: http://localhost:3000/admin

## 📋 Project Structure

```
event_payment_verification/
├── client/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Home.tsx              # Landing page
│   │   │   ├── Register.tsx          # Participant registration
│   │   │   ├── SubmitPayment.tsx     # Payment submission form
│   │   │   ├── ParticipantDashboard.tsx  # Participant dashboard
│   │   │   └── AdminDashboard.tsx    # Admin verification dashboard
│   │   ├── components/               # Reusable UI components
│   │   ├── lib/trpc.ts              # tRPC client configuration
│   │   └── App.tsx                  # Route configuration
│   └── public/                       # Static assets
├── server/
│   ├── mongodb.ts                   # MongoDB models and queries
│   ├── cloudinary.ts                # Cloudinary file upload utilities
│   ├── qrcode.ts                    # QR code generation
│   ├── email.ts                     # Email notification service
│   ├── routers/
│   │   ├── participant.ts           # Participant API endpoints
│   │   └── admin.ts                 # Admin API endpoints
│   ├── routers.ts                   # Main tRPC router
│   └── db.ts                        # Database helpers
├── drizzle/
│   └── schema.ts                    # Database schema (legacy)
├── DEPLOYMENT_GUIDE.md              # Detailed deployment instructions
├── ARCHITECTURE.md                  # System architecture documentation
└── README.md                        # This file
```

## 🔧 Configuration Guide

### MongoDB Setup

**Option 1: MongoDB Atlas (Recommended)**
1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster and database user
3. Get connection string and add to `.env.local`

**Option 2: Self-Hosted MongoDB**
```bash
# Ubuntu/Debian
sudo apt-get install -y mongodb
sudo systemctl start mongodb
# Connection: mongodb://localhost:27017/event_payment_verification
```

### Cloudinary Setup

1. Sign up at [Cloudinary](https://cloudinary.com/)
2. Go to Dashboard → Settings
3. Copy Cloud Name, API Key, and API Secret
4. Add to `.env.local`:
   ```env
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```

### Email Service Setup

**SendGrid (Recommended)**
1. Create account at [SendGrid](https://sendgrid.com/)
2. Create API Key with Full Access
3. Add to `.env.local`:
   ```env
   SENDGRID_API_KEY=SG.your_key_here
   ADMIN_EMAIL=admin@yourevent.com
   ```

**Gmail SMTP**
```env
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password
ADMIN_EMAIL=admin@yourevent.com
```

## 📱 User Workflows

### Participant Workflow

1. **Registration**
   - Visit landing page and click "Get Started"
   - Fill in personal details (name, email, phone)
   - Enter academic information (roll number, semester, shift)
   - Submit registration

2. **Payment Submission**
   - Transfer payment to event's Allied Bank account
   - Go to "Submit Payment" page
   - Upload transaction screenshot
   - Enter account details and payment method
   - Submit for verification

3. **Status Tracking**
   - View payment status on dashboard
   - Receive email notification when approved/rejected
   - Download invitation card upon approval

### Admin Workflow

1. **Login**
   - Admin users automatically see admin dashboard
   - View all pending payment submissions

2. **Verification**
   - Click on payment to view details
   - Review transaction screenshot
   - Verify against bank records
   - Approve or reject with optional reason

3. **Notifications**
   - Receive alert when new payment submitted
   - Participant receives email on approval/rejection

## 🛠️ API Endpoints

### Participant Endpoints

**POST** `/api/trpc/participant.register`
- Register new participant
- Input: name, email, phone, rollNumber, semester, shift

**GET** `/api/trpc/participant.getProfile`
- Get participant profile
- Returns: participant details

**POST** `/api/trpc/participant.submitPayment`
- Submit payment with screenshot
- Input: accountName, accountNumber, paymentMethod, screenshotBase64

**GET** `/api/trpc/participant.getPaymentStatus`
- Get payment verification status
- Returns: payment submission details

**GET** `/api/trpc/participant.getInvitationCard`
- Get invitation card details
- Returns: card with QR code

**GET** `/api/trpc/participant.downloadCard`
- Download invitation card
- Input: format (pdf or image)

### Admin Endpoints

**GET** `/api/trpc/admin.getPayments`
- Get all payment submissions
- Optional: filter by status

**GET** `/api/trpc/admin.getStats`
- Get verification statistics
- Returns: pending, approved, rejected counts

**POST** `/api/trpc/admin.approvePayment`
- Approve payment submission
- Input: paymentId

**POST** `/api/trpc/admin.rejectPayment`
- Reject payment submission
- Input: paymentId, reason

## 📊 Database Schema

### Participants Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  name: String,
  email: String,
  phone: String,
  rollNumber: String,
  semester: "2" | "4" | "6" | "8" | "ADP",
  shift: "morning" | "evening",
  createdAt: Date,
  updatedAt: Date
}
```

### PaymentSubmissions Collection
```javascript
{
  _id: ObjectId,
  participantId: ObjectId,
  screenshotUrl: String,
  screenshotCloudinaryKey: String,
  accountName: String,
  accountNumber: String,
  paymentMethod: "JazzCash" | "EasyPaisa" | "Allied Bank" | "Other",
  status: "pending" | "approved" | "rejected",
  rejectionReason: String,
  verifiedBy: ObjectId,
  verifiedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### InvitationCards Collection
```javascript
{
  _id: ObjectId,
  participantId: ObjectId,
  paymentSubmissionId: ObjectId,
  qrCode: String,
  cardData: {
    name: String,
    email: String,
    rollNumber: String,
    semester: String,
    shift: String,
    eventDate: Date
  },
  createdAt: Date,
  updatedAt: Date
}
```

## 🧪 Testing

### Run Tests
```bash
pnpm test
```

### Test Coverage
- Authentication and authorization
- Participant registration
- Payment submission and validation
- Admin verification workflow
- Email notifications
- QR code generation

## 📦 Deployment

### Deploy to Vercel

1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

**Note:** All files are stored in Cloudinary, so Vercel's ephemeral file system is not an issue.

### Deploy to Railway

1. Connect GitHub repository
2. Add MongoDB plugin
3. Configure environment variables
4. Deploy

### Deploy to Self-Hosted Server

See `DEPLOYMENT_GUIDE.md` for detailed instructions.

## 🔐 Security Features

- **Encrypted Passwords**: All passwords hashed with bcrypt
- **Secure File Upload**: File type and size validation
- **HTTPS Only**: Enforced in production
- **CORS Protection**: Configured for your domain
- **Rate Limiting**: Prevent brute force attacks
- **Input Validation**: Zod schema validation
- **SQL Injection Prevention**: Using MongoDB with parameterized queries
- **XSS Protection**: React's built-in escaping

## 📧 Email Templates

### Payment Approved
- Participant name and details
- Invitation card download link
- QR code preview
- Event details

### Payment Rejected
- Rejection reason
- Instructions for resubmission
- Support contact information

### Admin Alert
- New payment submission notification
- Participant details
- Quick verification link

## 🎨 Design System

- **Color Palette**: Purple gradients with slate accents
- **Typography**: Modern sans-serif fonts
- **Spacing**: Consistent 4px grid
- **Shadows**: Subtle elevation system
- **Responsive**: Mobile-first design approach
- **Accessibility**: WCAG 2.1 AA compliant

## 🐛 Troubleshooting

### MongoDB Connection Issues
```bash
# Test connection
mongosh "your_connection_string"
```

### Cloudinary Upload Fails
- Verify API credentials
- Check file size (max 5MB)
- Ensure file format is JPEG, PNG, or WebP

### Email Not Sending
- Verify SendGrid API key
- Check sender email is verified
- Ensure recipient email is valid

### Build Errors
```bash
# Clear cache and reinstall
rm -rf node_modules pnpm-lock.yaml
pnpm install
pnpm build
```

## 📚 Documentation

- **DEPLOYMENT_GUIDE.md**: Comprehensive deployment instructions
- **ARCHITECTURE.md**: System architecture and design decisions
- **API Documentation**: See API Endpoints section above

## 🤝 Support

For issues and questions:
- Check the troubleshooting section
- Review deployment guide
- Contact: support@eventpass.com

## 📄 License

MIT License - feel free to use this project for your event

## 🎉 Getting Help

If you encounter any issues during setup or deployment:

1. Check the DEPLOYMENT_GUIDE.md for detailed instructions
2. Review the troubleshooting section
3. Ensure all environment variables are correctly set
4. Verify database and service connections

---

**Built with ❤️ for seamless event management**

Last Updated: April 2024
