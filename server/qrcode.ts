import { nanoid } from "nanoid";

function getVerificationBaseUrl() {
  return process.env.VERIFICATION_BASE_URL || "https://eventpaymentverification-production.up.railway.app/";
}

/**
 * Generate a unique QR code identifier
 * @returns A unique string suitable for QR code encoding
 */
export function generateQRCodeData(): string {
  return nanoid(32);
}

/**
 * Create QR code payload for invitation card
 * @param participantId - MongoDB participant ID
 * @param qrCodeData - Unique QR code identifier
 * @param eventCode - Event code or identifier
 */
export function createQRCodePayload(
  participantId: string,
  qrToken: string,
  eventCode: string = "EVENT2026",
  participantName?: string,
  rollNumber?: string
): string {
  const verificationUrl = new URL("/verify-pass", getVerificationBaseUrl());
  verificationUrl.searchParams.set("token", qrToken);
  verificationUrl.searchParams.set("participantId", participantId);
  verificationUrl.searchParams.set("eventCode", eventCode);

  if (participantName) {
    verificationUrl.searchParams.set("name", participantName);
  }

  if (rollNumber) {
    verificationUrl.searchParams.set("rollNumber", rollNumber);
  }

  return verificationUrl.toString();
}

/**
 * Parse QR code payload
 * @param payload - The QR code payload string
 */
export function parseQRCodePayload(payload: string): {
  participantId: string;
  qrCodeData: string;
  eventCode: string;
  participantName?: string;
  rollNumber?: string;
  verifiedAt: string;
} {
  try {
    const parsedUrl = new URL(payload);

    if (parsedUrl.searchParams.has("token")) {
      return {
        participantId: parsedUrl.searchParams.get("participantId") || "",
        qrCodeData: parsedUrl.searchParams.get("token") || "",
        eventCode: parsedUrl.searchParams.get("eventCode") || "",
        participantName: parsedUrl.searchParams.get("name") || undefined,
        rollNumber: parsedUrl.searchParams.get("rollNumber") || undefined,
        verifiedAt: "",
      };
    }
  } catch {
    // Fall through to JSON parsing for legacy QR payloads.
  }

  try {
    return JSON.parse(payload);
  } catch (error) {
    throw new Error("Invalid QR code payload");
  }
}

/**
 * Generate invitation card HTML template
 * @param participantName - Name of the participant
 * @param rollNumber - Roll number of the participant
 * @param semester - Semester of the participant
 * @param shift - Shift (morning/evening)
 * @param qrCodeDataUrl - Data URL of the QR code image
 */
export function generateInvitationCardHTML(
  participantName: string,
  rollNumber: string,
  semester: string,
  shift: string,
  qrCodeDataUrl: string
): string {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Event Invitation Card</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 20px;
        }
        
        .card {
          width: 100%;
          max-width: 500px;
          background: white;
          border-radius: 16px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          overflow: hidden;
        }
        
        .card-header {
          background: linear-gradient(135deg, #1F2937 0%, #374151 100%);
          color: white;
          padding: 40px 30px;
          text-align: center;
        }
        
        .card-header h1 {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 8px;
          letter-spacing: -0.5px;
        }
        
        .card-header p {
          font-size: 14px;
          opacity: 0.9;
          font-weight: 500;
        }
        
        .card-body {
          padding: 40px 30px;
        }
        
        .info-section {
          margin-bottom: 30px;
        }
        
        .info-label {
          font-size: 12px;
          font-weight: 600;
          color: #6B7280;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 6px;
        }
        
        .info-value {
          font-size: 18px;
          font-weight: 600;
          color: #1F2937;
          margin-bottom: 16px;
        }
        
        .info-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 20px;
        }
        
        .info-row .info-section {
          margin-bottom: 0;
        }
        
        .qr-section {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 30px;
          background: #F9FAFB;
          border-radius: 12px;
          margin-top: 30px;
        }
        
        .qr-section p {
          font-size: 12px;
          color: #6B7280;
          margin-bottom: 15px;
          font-weight: 500;
        }
        
        .qr-code {
          width: 200px;
          height: 200px;
          background: white;
          padding: 10px;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
        
        .qr-code img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
        
        .card-footer {
          background: #F9FAFB;
          padding: 20px 30px;
          text-align: center;
          border-top: 1px solid #E5E7EB;
        }
        
        .card-footer p {
          font-size: 12px;
          color: #6B7280;
          font-weight: 500;
        }
        
        .badge {
          display: inline-block;
          background: #DBEAFE;
          color: #1E40AF;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          margin-right: 8px;
        }
        
        .badge.morning {
          background: #FEF3C7;
          color: #92400E;
        }
        
        .badge.evening {
          background: #DDD6FE;
          color: #3730A3;
        }
        
        @media (max-width: 600px) {
          .card {
            border-radius: 12px;
          }
          
          .card-header {
            padding: 30px 20px;
          }
          
          .card-header h1 {
            font-size: 24px;
          }
          
          .card-body {
            padding: 25px 20px;
          }
          
          .info-row {
            grid-template-columns: 1fr;
            gap: 15px;
          }
          
          .qr-code {
            width: 160px;
            height: 160px;
          }
        }
        
        @media print {
          body {
            background: white;
            padding: 0;
          }
          
          .card {
            box-shadow: none;
            max-width: 100%;
          }
        }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="card-header">
          <h1>Event Invitation</h1>
          <p>Your presence is verified</p>
        </div>
        
        <div class="card-body">
          <div class="info-section">
            <div class="info-label">Participant Name</div>
            <div class="info-value">${escapeHtml(participantName)}</div>
          </div>
          
          <div class="info-row">
            <div class="info-section">
              <div class="info-label">Roll Number</div>
              <div class="info-value">${escapeHtml(rollNumber)}</div>
            </div>
            <div class="info-section">
              <div class="info-label">Semester</div>
              <div class="info-value">${escapeHtml(semester)}</div>
            </div>
          </div>
          
          <div class="info-section">
            <div class="info-label">Shift</div>
            <div>
              <span class="badge ${shift.toLowerCase()}">${escapeHtml(shift)}</span>
            </div>
          </div>
          
          <div class="qr-section">
            <p>Scan to verify attendance</p>
            <div class="qr-code">
              <img src="${qrCodeDataUrl}" alt="QR Code" />
            </div>
          </div>
        </div>
        
        <div class="card-footer">
          <p>Please present this card at the event entrance</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Escape HTML special characters to prevent XSS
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
