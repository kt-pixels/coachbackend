import multer from "multer";
import path from "path";
import fs from "fs";

// Create uploads directory if it doesn't exist
const uploadDir = "uploads/profiles/";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "profile-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  // Accept only images
  const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG and WebP images are allowed"), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1, // Only 1 file per request
  },
  fileFilter: fileFilter,
});

// Simple middleware without multer for base64
export const handleBase64Upload = async (req, res, next) => {
  try {
    const { image } = req.body; // Base64 string expect karo

    if (!image) {
      return res.status(400).json({
        status: "error",
        message: "No image provided",
      });
    }

    // Base64 validation
    if (!image.startsWith("data:image")) {
      return res.status(400).json({
        status: "error",
        message: "Invalid image format",
      });
    }

    req.body.image = image; // Base64 as-is bhejo
    next();
  } catch (error) {
    next(error);
  }
};

// Error handling middleware for multer
export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        status: "error",
        message: "File size too large. Max 5MB allowed.",
      });
    }
    return res.status(400).json({
      status: "error",
      message: err.message,
    });
  }
  if (err) {
    return res.status(400).json({
      status: "error",
      message: err.message,
    });
  }
  next();
};

export default upload;
