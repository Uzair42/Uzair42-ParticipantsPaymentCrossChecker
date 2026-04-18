import { v2 as cloudinary } from "cloudinary";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export interface UploadResult {
  url: string;
  publicId: string;
  secureUrl: string;
  format: string;
  width?: number;
  height?: number;
}

/**
 * Upload a file to Cloudinary
 * @param fileBuffer - The file buffer to upload
 * @param fileName - The name of the file
 * @param folder - The folder in Cloudinary to store the file
 * @returns Upload result with URL and public ID
 */
export async function uploadFile(
  fileBuffer: Buffer,
  fileName: string,
  folder: string = "event-payments"
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
        public_id: `${Date.now()}-${fileName}`,
        quality: "auto",
        fetch_format: "auto",
      },
      (error, result) => {
        if (error) {
          reject(new Error(`Cloudinary upload failed: ${error.message}`));
        } else if (result) {
          resolve({
            url: result.url,
            publicId: result.public_id,
            secureUrl: result.secure_url,
            format: result.format,
            width: result.width,
            height: result.height,
          });
        } else {
          reject(new Error("Cloudinary upload failed: No result returned"));
        }
      }
    );

    uploadStream.end(fileBuffer);
  });
}

/**
 * Delete a file from Cloudinary
 * @param publicId - The public ID of the file to delete
 */
export async function deleteFile(publicId: string): Promise<void> {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    if (result.result !== "ok") {
      console.warn(`Cloudinary deletion warning: ${result.result}`);
    }
  } catch (error) {
    console.error(`Failed to delete file from Cloudinary: ${error}`);
    throw error;
  }
}

/**
 * Get a signed URL for a file (with optional expiration)
 * @param publicId - The public ID of the file
 * @param expiresIn - Expiration time in seconds (optional)
 */
export function getSignedUrl(publicId: string, expiresIn?: number): string {
  const options: Record<string, unknown> = {
    secure: true,
  };

  if (expiresIn) {
    options.sign_url = true;
    options.expires_at = Math.floor(Date.now() / 1000) + expiresIn;
  }

  return cloudinary.url(publicId, options);
}

/**
 * Validate file before upload
 * @param file - The file object from form data
 * @param maxSizeMB - Maximum file size in MB
 * @param allowedTypes - Allowed MIME types
 */
export function validateFile(
  file: File,
  maxSizeMB: number = 5,
  allowedTypes: string[] = ["image/jpeg", "image/png", "image/webp"]
): { valid: boolean; error?: string } {
  // Check file size
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `File size must be less than ${maxSizeMB}MB`,
    };
  }

  // Check file type
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type must be one of: ${allowedTypes.join(", ")}`,
    };
  }

  return { valid: true };
}

/**
 * Get file info from Cloudinary
 * @param publicId - The public ID of the file
 */
export async function getFileInfo(publicId: string) {
  try {
    const result = await cloudinary.api.resource(publicId);
    return {
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
      createdAt: result.created_at,
    };
  } catch (error) {
    console.error(`Failed to get file info from Cloudinary: ${error}`);
    throw error;
  }
}
