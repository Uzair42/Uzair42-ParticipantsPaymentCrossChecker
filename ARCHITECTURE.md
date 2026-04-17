# Event Payment Verification System - Architecture & Design

## Project Overview

The Event Payment Verification System is a full-stack web application designed to streamline event registration and payment verification. Participants register with academic details, submit payment screenshots from Pakistani banking channels, and receive QR-coded invitation cards upon admin verification. The system features role-based access control, real-time notifications, and elegant, mobile-responsive design.

## Technology Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Frontend** | React 19 + Tailwind CSS 4 | User interface and styling |
| **Backend** | Express.js + tRPC 11 | API and business logic |
| **Database** | MongoDB | Data persistence |
| **File Storage** | Cloudinary | Screenshot and media hosting |
| **Authentication** | Manus OAuth + JWT | Secure user authentication |
| **QR Codes** | qrcode.react | Invitation card QR generation |
| **Email** | SendGrid or Nodemailer | Notifications |
| **PDF Export** | html2pdf or similar | Invitation card downloads |

## Database Schema

### Users Collection
```
{
  _id: ObjectId,
  openId: String (unique),
  email: String (unique),
  name: String,
  phone: String,
  role: Enum ['admin', 'participant'],
  createdAt: Date,
  updatedAt: Date,
  lastSignedIn: Date
}
```

### Participants Collection
```
{
  _id: ObjectId,
  userId: ObjectId (reference to Users),
  rollNumber: String,
  semester: Enum ['2', '4', '6', '8', 'ADP'],
  shift: Enum ['morning', 'evening'],
  createdAt: Date,
  updatedAt: Date
}
```

### PaymentSubmissions Collection
```
{
  _id: ObjectId,
  participantId: ObjectId (reference to Participants),
  screenshotUrl: String (Cloudinary URL),
  screenshotCloudinaryKey: String,
  accountName: String,
  accountNumber: String,
  paymentMethod: Enum ['JazzCash', 'EasyPaisa', 'Allied Bank', 'Other'],
  status: Enum ['pending', 'approved', 'rejected'],
  adminNotes: String,
  verifiedBy: ObjectId (reference to Users - admin),
  verifiedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### InvitationCards Collection
```
{
  _id: ObjectId,
  participantId: ObjectId (reference to Participants),
  paymentSubmissionId: ObjectId (reference to PaymentSubmissions),
  qrCodeData: String (unique identifier),
  cardGeneratedAt: Date,
  downloadedAt: Date (nullable),
  createdAt: Date
}
```

## API Endpoints

### Authentication
- `POST /api/trpc/auth.register` - Participant registration
- `POST /api/trpc/auth.login` - User login
- `POST /api/trpc/auth.logout` - User logout
- `GET /api/trpc/auth.me` - Get current user

### Participant Features
- `POST /api/trpc/participant.submitPayment` - Submit payment with screenshot
- `GET /api/trpc/participant.getPaymentStatus` - Get payment verification status
- `GET /api/trpc/participant.getInvitationCard` - Get invitation card details
- `POST /api/trpc/participant.downloadCard` - Generate downloadable card

### Admin Features
- `GET /api/trpc/admin.listPayments` - List all payment submissions
- `GET /api/trpc/admin.getPaymentDetails` - Get single payment details
- `POST /api/trpc/admin.approvePayment` - Approve payment submission
- `POST /api/trpc/admin.rejectPayment` - Reject payment submission
- `GET /api/trpc/admin.listAdmins` - List all admins
- `POST /api/trpc/admin.promoteToAdmin` - Promote user to admin (super-admin only)

### Notifications
- `POST /api/trpc/notifications.sendApprovalEmail` - Send approval email
- `POST /api/trpc/notifications.sendRejectionEmail` - Send rejection email
- `POST /api/trpc/notifications.notifyAdminsNewSubmission` - Alert admins

## Frontend Routes

| Route | Component | Access | Purpose |
|-------|-----------|--------|---------|
| `/` | Home | Public | Landing page |
| `/register` | Register | Public | Participant registration |
| `/login` | Login | Public | User login |
| `/dashboard` | ParticipantDashboard | Participant | Payment status and card download |
| `/submit-payment` | PaymentForm | Participant | Payment submission |
| `/admin` | AdminDashboard | Admin | Payment verification list |
| `/admin/payment/:id` | PaymentDetails | Admin | Payment detail view |
| `/admin/users` | AdminUsers | Admin | Admin management |

## Design System

### Color Palette (Elegant & Professional)
- **Primary**: #1F2937 (Deep Gray-Blue)
- **Accent**: #8B5CF6 (Refined Purple)
- **Success**: #10B981 (Emerald)
- **Warning**: #F59E0B (Amber)
- **Error**: #EF4444 (Red)
- **Background**: #FFFFFF (White)
- **Surface**: #F9FAFB (Light Gray)
- **Border**: #E5E7EB (Subtle Gray)

### Typography
- **Font Family**: Inter (system font fallback)
- **Headings**: Bold, 1.25rem - 2.25rem
- **Body**: Regular, 1rem
- **Small**: 0.875rem

### Component Standards
- **Border Radius**: 0.5rem (subtle)
- **Shadows**: Soft, layered (elevation system)
- **Spacing**: 0.25rem increments (4px base)
- **Transitions**: 200ms ease-in-out

## File Upload Flow (Cloudinary)

1. **Frontend**: User selects screenshot file
2. **Frontend**: Validate file (type, size < 5MB)
3. **Frontend**: Upload to Cloudinary via signed request
4. **Frontend**: Receive Cloudinary URL and public_id
5. **Backend**: Store URL and public_id in PaymentSubmissions
6. **Admin**: View screenshot in verification dashboard
7. **On Rejection**: Delete file from Cloudinary

## QR Code & Invitation Card Flow

1. **Admin Approves**: Payment marked as approved
2. **Backend**: Generate unique QR code identifier
3. **Backend**: Create InvitationCard record
4. **Frontend**: Display card download option
5. **Participant**: Download as PDF or image
6. **QR Contains**: Participant ID, event code, verification timestamp

## Notification Flow

### New Payment Submission
1. Participant submits payment
2. Backend triggers admin notification
3. Email sent to all admins with submission details
4. Admin dashboard updates in real-time

### Payment Approval
1. Admin approves payment
2. Backend generates invitation card
3. Email sent to participant with download link
4. Participant dashboard updates immediately

### Payment Rejection
1. Admin rejects payment
2. Email sent to participant with rejection reason
3. Participant can resubmit payment
4. Participant dashboard shows rejection status

## Security Considerations

- **Authentication**: Manus OAuth + JWT session tokens
- **Authorization**: Role-based access control (admin/participant)
- **File Upload**: Validate file types and sizes, scan for malware
- **Data Validation**: Input sanitization and schema validation
- **API Security**: HTTPS only, CORS configured, rate limiting
- **Database**: Connection pooling, encrypted credentials
- **Secrets**: Environment variables for all sensitive data

## Deployment Architecture

```
┌─────────────────────────────────────┐
│   Vercel / Railway (Frontend + API) │
├─────────────────────────────────────┤
│  React App (Vite) + Express Server  │
├─────────────────────────────────────┤
│  MongoDB Atlas (Database)           │
│  Cloudinary (File Storage)          │
│  SendGrid (Email Service)           │
└─────────────────────────────────────┘
```

## Performance Optimization

- **Image Optimization**: Cloudinary automatic compression
- **Lazy Loading**: React code splitting and route-based loading
- **Caching**: Browser caching for static assets
- **Database Indexing**: Indexes on frequently queried fields
- **API Optimization**: Pagination for list endpoints

## Scalability Considerations

- **Database**: MongoDB Atlas auto-scaling
- **File Storage**: Cloudinary handles unlimited files
- **API**: Serverless functions scale automatically
- **Email**: SendGrid handles high volume
- **Real-time**: WebSocket support for live updates (future)

## Testing Strategy

- **Unit Tests**: Backend API logic and utilities
- **Integration Tests**: Payment flow and notifications
- **E2E Tests**: User workflows (registration, payment, download)
- **Performance Tests**: Load testing for peak usage
- **Security Tests**: Penetration testing and vulnerability scanning
