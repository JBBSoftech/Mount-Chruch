const fs = require("fs");
const path = require("path");

const uploadDir = path.resolve(__dirname, "../../uploads");

const ensureDirectory = (directory) => {
  fs.mkdirSync(directory, { recursive: true });
};

// Save uploaded files locally.
const uploadToS3 = async (file, folder = "images") => {
  try {
    if (!file || !file.buffer) {
      throw new Error("Invalid upload file");
    }

    // Prevent folder traversal outside the uploads directory.
    const safeFolder = path.basename(folder);
    const targetDir = path.join(uploadDir, safeFolder);

    ensureDirectory(targetDir);

    const extByMime = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/gif": ".gif",
      "image/webp": ".webp",
    };
    const extension = extByMime[file.mimetype];
    if (!extension) throw new Error("Unsupported image type");
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${extension}`;

    const filePath = path.join(targetDir, filename);

    fs.writeFileSync(filePath, file.buffer);

    return `/uploads/${safeFolder}/${filename}`;
  } catch (error) {
    console.error("Local upload failed:", error.message);
    throw new Error("Failed to save file locally");
  }
};

// Delete only files stored in local uploads.
// Never attempt to delete production S3 objects.
const deleteFromS3 = async (fileUrl) => {
  try {
    if (
      !fileUrl ||
      fileUrl.includes("amazonaws.com") ||
      fileUrl.includes(".s3.")
    ) {
      console.warn("Skipping deletion of non-local file");
      return false;
    }

    const filename = path.basename(fileUrl.split("?")[0]);
    const folder = path.basename(path.dirname(fileUrl.split("?")[0]));

    if (!filename || filename === "." || filename === "..") {
      return false;
    }

    const filePath = path.resolve(uploadDir, folder, filename);

    if (!filePath.startsWith(uploadDir + path.sep)) {
      return false;
    }

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return true;
  } catch (error) {
    console.error("Local file deletion failed:", error.message);
    throw new Error("Failed to delete local file");
  }
};

// Local files do not require presigned URLs.
// Reject production S3 URLs instead of accessing AWS.
const getPresignedUrl = async (fileUrl) => {
  if (!fileUrl) {
    throw new Error("File URL is required");
  }

  if (fileUrl.includes("amazonaws.com") || fileUrl.includes(".s3.")) {
    throw new Error("S3 access is disabled in local development");
  }

  return fileUrl;
};

module.exports = {
  uploadToS3,
  deleteFromS3,
  getPresignedUrl,
};
