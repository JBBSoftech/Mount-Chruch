const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { protect } = require("../middleware/auth.middleware");

const uploadDir = path.join(__dirname, "../../uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Local disk storage only — no AWS or S3 access.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
    cb(null, filename);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },

  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    const allowedExt = /\.(jpeg|jpg|png|gif|webp|heic|heif|pdf|doc|docx)$/i;
    const isAllowedByExt = allowedExt.test(ext);

    const isAllowedByMime =
      (typeof file.mimetype === "string" &&
        file.mimetype.startsWith("image/") &&
        file.mimetype !== "image/svg+xml") ||
      [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ].includes(file.mimetype);

    if (isAllowedByExt && isAllowedByMime) {
      return cb(null, true);
    }

    const err = new Error("File type not allowed");
    err.statusCode = 400;
    return cb(err);
  },
});

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

const isImageFile = (file) => {
  return (
    (typeof file.mimetype === "string" && file.mimetype.startsWith("image/")) ||
    /\.(jpeg|jpg|png|gif|webp|svg|heic|heif)$/i.test(file.originalname)
  );
};

const enforceImageSizeLimit = (req, res, next) => {
  const files = [...(req.file ? [req.file] : []), ...(req.files || [])];

  const oversizedImages = files.filter(
    (file) => isImageFile(file) && file.size > MAX_IMAGE_SIZE,
  );

  if (oversizedImages.length > 0) {
    files.forEach((file) => {
      if (file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    });

    return res.status(413).json({
      message:
        "Image size must not exceed 5 MB. Please choose a smaller image.",
    });
  }

  next();
};
// Missionary report upload — local storage only.

router.post(
  "/missionary-report",
  protect,
  (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        if (
          err instanceof multer.MulterError &&
          err.code === "LIMIT_FILE_SIZE"
        ) {
          return res.status(413).json({
            message:
              "File exceeds the allowed upload size. Images: 5 MB maximum; documents: 10 MB maximum.",
          });
        }

        return res.status(err.statusCode || 500).json({
          message: err.message || "File upload failed.",
        });
      }

      enforceImageSizeLimit(req, res, next);
    });
  },
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    res.json({
      url: `/uploads/${req.file.filename}`,
      filename: req.file.originalname,
    });
  },
);

// Single file upload — local storage only.
router.post(
  "/single",
  protect,
  upload.single("file"),
  enforceImageSizeLimit,
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    res.json({
      url: `/uploads/${req.file.filename}`,
      filename: req.file.originalname,
    });
  },
);

// Multiple file upload — local storage only.
router.post(
  "/multiple",
  protect,
  upload.array("files", 10),
  enforceImageSizeLimit,
  (req, res) => {
    if (!req.files?.length) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    res.json(
      req.files.map((file) => ({
        url: `/uploads/${file.filename}`,
        filename: file.originalname,
      })),
    );
  },
);

// Local files do not need S3 presigned URLs.
router.get("/presigned-url", protect, (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ message: "URL is required" });
  }

  if (url.includes(".s3.") || url.includes("amazonaws.com")) {
    return res.status(403).json({
      message: "S3 access is disabled in local development",
    });
  }

  return res.json({ url });
});

// Read local image files as base64.
// Production S3 URLs are deliberately not accessed.
router.get("/image-base64", protect, (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ message: "URL is required" });
  }

  if (url.includes(".s3.") || url.includes("amazonaws.com")) {
    return res.status(403).json({
      message: "S3 access is disabled in local development",
    });
  }

  try {
    const filename = path.basename(url.split("?")[0]);

    if (!filename || filename === "." || filename === "..") {
      return res.status(400).json({ message: "Invalid file URL" });
    }

    const filePath = path.join(uploadDir, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Image file not found" });
    }

    const imageBuffer = fs.readFileSync(filePath);
    const ext = path.extname(filename).toLowerCase();

    const mimeTypes = {
      ".png": "image/png",
      ".gif": "image/gif",
      ".webp": "image/webp",
      ".svg": "image/svg+xml",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
    };

    const mimeType = mimeTypes[ext] || "application/octet-stream";

    return res.json({
      base64: `data:${mimeType};base64,${imageBuffer.toString("base64")}`,
      mimeType,
    });
  } catch (error) {
    console.error("Local image conversion failed:", error.message);
    return res.status(500).json({
      message: "Failed to read local image",
    });
  }
});

// Handle Multer errors.
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        message:
          "File exceeds the allowed upload size. Images: 5 MB maximum; documents: 10 MB maximum.",
      });
    }

    return res.status(400).json({
      message: err.message || "Upload failed",
    });
  }

  if (err && err.statusCode === 400) {
    return res.status(400).json({
      message: err.message || "Upload failed",
    });
  }

  return next(err);
});

module.exports = router;
