import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Download, Image as ImageIcon } from "lucide-react";
// @ts-ignore
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { QRCodeSVG } from "qrcode.react";
const QRCode = QRCodeSVG;

interface InvitationCardProps {
  participantName: string;
  participantEmail: string;
  rollNumber: string;
  semester: string;
  shift: string;
  qrCodeValue: string;
  eventDate?: string;
}

export function InvitationCard({
  participantName,
  participantEmail,
  rollNumber,
  semester,
  shift,
  qrCodeValue,
  eventDate = new Date().toLocaleDateString(),
}: InvitationCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const downloadPDF = async () => {
    if (!cardRef.current) return;

    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 297; // A4 landscape width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
      pdf.save(`invitation-${rollNumber}.pdf`);
    } catch (error) {
      console.error("PDF download failed:", error);
    }
  };

  const downloadImage = async () => {
    if (!cardRef.current) return;

    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
      });

      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `invitation-${rollNumber}.png`;
      link.click();
    } catch (error) {
      console.error("Image download failed:", error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Card Preview */}
      <div className="flex justify-center">
        <div
          ref={cardRef}
          className="w-full max-w-2xl bg-gradient-to-br from-purple-600 to-purple-800 rounded-2xl p-8 shadow-2xl text-white"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-block bg-white/20 px-4 py-2 rounded-full mb-4">
              <p className="text-sm font-semibold text-white">Event Invitation</p>
            </div>
            <h1 className="text-4xl font-bold mb-2">EventPass</h1>
            <p className="text-purple-100">Digital Invitation Card</p>
          </div>

          {/* Content Grid */}
          <div className="grid grid-cols-3 gap-8 mb-8">
            {/* Participant Info */}
            <div className="col-span-2 space-y-6">
              <div>
                <p className="text-purple-200 text-sm font-semibold mb-1">PARTICIPANT NAME</p>
                <p className="text-2xl font-bold">{participantName}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-purple-200 text-sm font-semibold mb-1">ROLL NUMBER</p>
                  <p className="text-lg font-semibold">{rollNumber}</p>
                </div>
                <div>
                  <p className="text-purple-200 text-sm font-semibold mb-1">EMAIL</p>
                  <p className="text-sm break-all">{participantEmail}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-purple-200 text-sm font-semibold mb-1">SEMESTER</p>
                  <p className="text-lg font-semibold">{semester}</p>
                </div>
                <div>
                  <p className="text-purple-200 text-sm font-semibold mb-1">SHIFT</p>
                  <p className="text-lg font-semibold capitalize">{shift}</p>
                </div>
              </div>
            </div>

            {/* QR Code */}
            <div className="flex flex-col items-center justify-center bg-white rounded-lg p-4">
              <QRCode
                value={qrCodeValue}
                size={150}
                level="H"
                includeMargin={true}
                fgColor="#000000"
                bgColor="#ffffff"
              />
              <p className="text-xs text-gray-600 mt-2 text-center">Scan for verification</p>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-purple-400 pt-4 flex justify-between items-center text-sm">
            <div>
              <p className="text-purple-200">Event Date</p>
              <p className="font-semibold">{eventDate}</p>
            </div>
            <div className="text-center">
              <p className="text-purple-200 text-xs">Verified & Approved</p>
              <p className="font-semibold">✓ Valid</p>
            </div>
            <div className="text-right">
              <p className="text-purple-200">Ticket ID</p>
              <p className="font-mono text-xs">{rollNumber}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Download Buttons */}
      <div className="flex gap-4 justify-center">
        <Button
          onClick={downloadPDF}
          className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-2"
        >
          <Download className="w-4 h-4 mr-2" />
          Download as PDF
        </Button>
        <Button
          onClick={downloadImage}
          variant="outline"
          className="px-6 py-2"
        >
          <ImageIcon className="w-4 h-4 mr-2" />
          Download as Image
        </Button>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900">
        <p>
          <strong>Important:</strong> Keep your invitation card safe. You will need to present it at the event entrance with your QR code for verification.
        </p>
      </div>
    </div>
  );
}
