import nodemailer from "nodemailer";

// Email service configuration
let transporter: nodemailer.Transporter | null = null;

/**
 * Initialize email transporter
 * Uses environment variables for SMTP configuration
 */
function getTransporter(): nodemailer.Transporter {
  if (transporter) {
    return transporter;
  }

  // Use SendGrid or Gmail SMTP
  const emailService = process.env.EMAIL_SERVICE || "gmail";

  if (emailService === "sendgrid") {
    transporter = nodemailer.createTransport({
      host: "smtp.sendgrid.net",
      port: 587,
      auth: {
        user: "apikey",
        pass: process.env.SENDGRID_API_KEY || "",
      },
    });
  } else {
    // Default to Gmail or custom SMTP
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER || "",
        pass: process.env.SMTP_PASSWORD || "",
      },
    });
  }

  return transporter;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send an email
 */
export async function sendEmail(options: EmailOptions): Promise<void> {
  try {
    const transporter = getTransporter();
    const senderEmail = process.env.SENDER_EMAIL || "noreply@eventpayment.com";

    await transporter.sendMail({
      from: senderEmail,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    console.log(`[Email] Sent to ${options.to}: ${options.subject}`);
  } catch (error) {
    console.error(`[Email] Failed to send email: ${error}`);
    throw error;
  }
}

/**
 * Send payment approval email to participant
 */
export async function sendPaymentApprovalEmail(
  participantEmail: string,
  participantName: string,
  downloadLink: string
): Promise<void> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          line-height: 1.6;
          color: #333;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          background: linear-gradient(135deg, #1F2937 0%, #374151 100%);
          color: white;
          padding: 30px;
          border-radius: 8px 8px 0 0;
          text-align: center;
        }
        .content {
          background: #f9fafb;
          padding: 30px;
          border-radius: 0 0 8px 8px;
        }
        .button {
          display: inline-block;
          background: #8B5CF6;
          color: white;
          padding: 12px 30px;
          border-radius: 6px;
          text-decoration: none;
          font-weight: 600;
          margin: 20px 0;
        }
        .footer {
          text-align: center;
          font-size: 12px;
          color: #6B7280;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Payment Approved! 🎉</h1>
        </div>
        <div class="content">
          <p>Dear ${escapeHtml(participantName)},</p>
          
          <p>Congratulations! Your payment has been verified and approved by our admin team.</p>
          
          <p>Your invitation card is now ready for download. Click the button below to get your card:</p>
          
          <center>
            <a href="${downloadLink}" class="button">Download Invitation Card</a>
          </center>
          
          <p>You can download your card as PDF or image format. Please keep it safe and present it at the event entrance.</p>
          
          <p>If you have any questions, please contact our support team.</p>
          
          <p>Best regards,<br>Event Management Team</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply to this message.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({
    to: participantEmail,
    subject: "Payment Approved - Download Your Invitation Card",
    html,
  });
}

/**
 * Send payment rejection email to participant
 */
export async function sendPaymentRejectionEmail(
  participantEmail: string,
  participantName: string,
  reason: string
): Promise<void> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          line-height: 1.6;
          color: #333;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%);
          color: white;
          padding: 30px;
          border-radius: 8px 8px 0 0;
          text-align: center;
        }
        .content {
          background: #f9fafb;
          padding: 30px;
          border-radius: 0 0 8px 8px;
        }
        .reason-box {
          background: white;
          border-left: 4px solid #EF4444;
          padding: 15px;
          margin: 20px 0;
          border-radius: 4px;
        }
        .button {
          display: inline-block;
          background: #8B5CF6;
          color: white;
          padding: 12px 30px;
          border-radius: 6px;
          text-decoration: none;
          font-weight: 600;
          margin: 20px 0;
        }
        .footer {
          text-align: center;
          font-size: 12px;
          color: #6B7280;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Payment Verification Status</h1>
        </div>
        <div class="content">
          <p>Dear ${escapeHtml(participantName)},</p>
          
          <p>We have reviewed your payment submission, but unfortunately it could not be verified at this time.</p>
          
          <div class="reason-box">
            <strong>Reason:</strong><br>
            ${escapeHtml(reason)}
          </div>
          
          <p>Please review the reason above and resubmit your payment with the correct information.</p>
          
          <center>
            <a href="${process.env.FRONTEND_URL || "https://event.example.com"}/submit-payment" class="button">Resubmit Payment</a>
          </center>
          
          <p>If you believe this is an error or have questions, please contact our support team.</p>
          
          <p>Best regards,<br>Event Management Team</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply to this message.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({
    to: participantEmail,
    subject: "Payment Verification Status - Action Required",
    html,
  });
}

/**
 * Send admin notification about new payment submission
 */
export async function sendAdminNotificationEmail(
  adminEmail: string,
  participantName: string,
  participantEmail: string,
  paymentMethod: string,
  dashboardLink: string
): Promise<void> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          line-height: 1.6;
          color: #333;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          background: linear-gradient(135deg, #1F2937 0%, #374151 100%);
          color: white;
          padding: 30px;
          border-radius: 8px 8px 0 0;
          text-align: center;
        }
        .content {
          background: #f9fafb;
          padding: 30px;
          border-radius: 0 0 8px 8px;
        }
        .info-box {
          background: white;
          border: 1px solid #e5e7eb;
          padding: 15px;
          margin: 15px 0;
          border-radius: 6px;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin: 8px 0;
        }
        .info-label {
          font-weight: 600;
          color: #6B7280;
        }
        .button {
          display: inline-block;
          background: #8B5CF6;
          color: white;
          padding: 12px 30px;
          border-radius: 6px;
          text-decoration: none;
          font-weight: 600;
          margin: 20px 0;
        }
        .footer {
          text-align: center;
          font-size: 12px;
          color: #6B7280;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>New Payment Submission 📋</h1>
        </div>
        <div class="content">
          <p>A new payment submission requires your verification.</p>
          
          <div class="info-box">
            <div class="info-row">
              <span class="info-label">Participant Name:</span>
              <span>${escapeHtml(participantName)}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Email:</span>
              <span>${escapeHtml(participantEmail)}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Payment Method:</span>
              <span>${escapeHtml(paymentMethod)}</span>
            </div>
          </div>
          
          <p>Please review the payment details and verify against your bank records.</p>
          
          <center>
            <a href="${dashboardLink}" class="button">Review in Dashboard</a>
          </center>
          
          <p>Thank you for your attention to this matter.</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply to this message.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({
    to: adminEmail,
    subject: `New Payment Submission from ${participantName}`,
    html,
  });
}

/**
 * Send a personalized message from admin to a participant
 */
export async function sendPersonalizedEmail(
  participantEmail: string,
  participantName: string,
  subject: string,
  message: string
): Promise<void> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          line-height: 1.6;
          color: #333;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          background: linear-gradient(135deg, #0f3b2e 0%, #1d5c45 60%, #d97706 100%);
          color: white;
          padding: 30px;
          border-radius: 8px 8px 0 0;
          text-align: center;
        }
        .content {
          background: #f9fafb;
          padding: 30px;
          border-radius: 0 0 8px 8px;
        }
        .message-box {
          background: white;
          border-left: 4px solid #0f3b2e;
          padding: 20px;
          margin: 20px 0;
          border-radius: 4px;
          white-space: pre-wrap;
        }
        .footer {
          text-align: center;
          font-size: 12px;
          color: #6B7280;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Message from Event Admin</h1>
        </div>
        <div class="content">
          <p>Dear ${escapeHtml(participantName)},</p>
          
          <div class="message-box">
            ${escapeHtml(message)}
          </div>
          
          <p>If you have any questions, please contact the event support team.</p>
          
          <p>Best regards,<br>Event Management Team</p>
        </div>
        <div class="footer">
          <p>Murray College Pass Desk • Bicho Gang 7.0</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({
    to: participantEmail,
    subject: subject,
    html,
  });
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (char) => map[char]);
}

